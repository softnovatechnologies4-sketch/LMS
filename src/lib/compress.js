// Makes a course video small enough for Cloudinary before it is uploaded.
//
// Cloudinary's free plan takes videos of up to 100 MB, so a bigger file (up to 6 GB) is
// re-encoded here, in the admin's browser, to an MP4 that fits: up to 720p, with the bitrate
// worked out from the video's length. The big file is read piece by piece, never all at once.
// Needs WebCodecs (Chrome, Edge, and recent Safari and Firefox). Uses the mediabunny library,
// loaded only when a video is compressed.

import { MAX_VIDEO_MB, UploadError } from './cloudinary.js';

const MB = 1024 * 1024;
const UPLOAD_LIMIT = MAX_VIDEO_MB * MB; // what Cloudinary accepts
const TARGET = 90 * MB; // what we aim for, leaving room for the MP4 headers
const KEEP_RATE = 2_000_000; // files at or under this bitrate that already fit are left as they are
const MAX_RATE = 1_500_000; // never more than this for the picture (720p lessons look good at 1.5 Mbps)
const MIN_RATE = 150_000; // below this the picture is too poor to be worth it

// The tallest picture for a video bitrate: low bitrates look better at a smaller size.
const heightFor = (rate) => (rate >= 600_000 ? 720 : rate >= 300_000 ? 480 : 360);

/**
 * Returns a file of at most 100 MB to upload: `file` itself if it already fits and is not
 * wastefully heavy, otherwise a compressed MP4. onProgress gets 0-100.
 * Throws UploadError (with an English message) if the video cannot be made to fit.
 */
export async function compressVideo(file, { onProgress } = {}) {
  if (typeof VideoEncoder === 'undefined' || typeof VideoDecoder === 'undefined') {
    if (file.size <= UPLOAD_LIMIT) return file;
    throw new UploadError('This browser cannot make videos smaller. Use Chrome or Edge on a computer.');
  }
  const mb = await import('mediabunny');
  const input = new mb.Input({ source: new mb.BlobSource(file), formats: mb.ALL_FORMATS });
  try {
    const picture = await input.getPrimaryVideoTrack().catch(() => null);
    if (!picture) {
      if (file.size <= UPLOAD_LIMIT) return file; // Cloudinary can still read it
      throw new UploadError('This file could not be read as a video. Try an MP4 file.');
    }
    // Phone videos (HEVC/H.265, .mov) cannot be opened by every computer's browser.
    if (!(await picture.canDecode().catch(() => false))) {
      if (file.size <= UPLOAD_LIMIT) return file;
      console.error('Cannot decode video codec', picture.codec);
      throw new UploadError('This video format cannot be opened in this browser (often phone videos in HEVC). Convert it to MP4 (H.264) first, for example with HandBrake.');
    }
    const sound = await input.getPrimaryAudioTrack();
    const seconds = await input.computeDuration();
    if (!(seconds > 0)) throw new UploadError('This file could not be read as a video. Try an MP4 file.');

    if (file.size <= UPLOAD_LIMIT && (file.size * 8) / seconds <= KEEP_RATE) return file;

    // Share the size budget between sound and picture.
    const budget = (TARGET * 8) / seconds;
    const soundRate = sound ? (budget < 600_000 ? 64_000 : 96_000) : 0;
    const pictureRate = Math.min(MAX_RATE, budget - soundRate);
    if (pictureRate < MIN_RATE) {
      throw new UploadError('This video is too long to fit in 100 MB. Split it into parts of up to 1 hour each.');
    }

    // Shrink the shorter side to 720/480/360 (never enlarge); portrait videos keep their shape.
    const short = Math.min(picture.displayWidth, picture.displayHeight);
    const side = Math.min(short, heightFor(pictureRate));
    const even = (n) => Math.max(2, Math.round(n / 2) * 2);
    const size = picture.displayWidth >= picture.displayHeight ? { height: even(side) } : { width: even(side) };

    // Fast frame rates (60 fps screen recordings) are halved to 30 to spend the bits on detail.
    const stats = await picture.computePacketStats(120).catch(() => null);
    const frameRate = stats?.averagePacketRate > 31 ? 30 : undefined;

    // H.264 + AAC plays everywhere; the others are fallbacks for computers that cannot encode them.
    // Each choice is tried in turn, first with the graphics card and then without it, because
    // some computers say they can encode and then fail part-way.
    const videoCodecs = await mb.getEncodableVideoCodecs(['avc', 'vp9', 'av1'], { width: 1280, height: 720, bitrate: pictureRate }).catch(() => []);
    const audioCodecs = sound ? await mb.getEncodableAudioCodecs(['aac', 'opus']).catch(() => []) : [null];
    const soundOk = sound ? await sound.canDecode().catch(() => false) : false;
    if (sound && !soundOk) {
      if (file.size <= UPLOAD_LIMIT) return file;
      throw new UploadError('This video format cannot be opened in this browser (often phone videos in HEVC). Convert it to MP4 (H.264) first, for example with HandBrake.');
    }
    const plans = [];
    for (const accel of ['no-preference', 'prefer-software'])
      for (const videoCodec of videoCodecs)
        for (const audioCodec of audioCodecs) plans.push({ accel, videoCodec, audioCodec });
    if (!plans.length) {
      if (file.size <= UPLOAD_LIMIT) return file;
      throw new UploadError('This video could not be made smaller on this computer. Convert it to an MP4 under 100 MB (for example with HandBrake), then upload it.');
    }

    let lastError = null;
    for (const plan of plans) {
      try {
        return await attempt(plan);
      } catch (error) {
        if (error instanceof UploadError) throw error;
        console.error('Compression try failed', plan, error);
        lastError = error;
        onProgress?.(0);
      }
    }
    if (file.size <= UPLOAD_LIMIT) return file;
    throw lastError ?? new UploadError('This video could not be made smaller on this computer. Convert it to an MP4 under 100 MB (for example with HandBrake), then upload it.');

    async function attempt({ accel, videoCodec, audioCodec }) {
    const run = async (rate) => {
      const output = new mb.Output({
        format: new mb.Mp4OutputFormat({ fastStart: 'in-memory' }), // plays before it has fully loaded
        target: new mb.BufferTarget(),
      });
      const conversion = await mb.Conversion.init({
        input,
        output,
        tracks: 'primary',
        video: { ...size, frameRate, codec: videoCodec, quality: new mb.Quality({ bitrate: rate, bitrateMode: 'constant' }), hardwareAcceleration: accel, forceTranscode: true },
        audio: audioCodec ? { codec: audioCodec, quality: new mb.Quality({ bitrate: soundRate }), forceTranscode: true } : { discard: true },
        showWarnings: false,
      });
      if (!conversion.isValid) throw new Error('Conversion not valid: ' + JSON.stringify(conversion.discardedTracks.map((d) => d.reason)));
      conversion.onProgress = (p) => onProgress?.(Math.min(99, Math.round(p * 100)));
      await conversion.execute();
      return output.target.buffer;
    };

    let buffer = await run(pictureRate);
    // Encoders sometimes overshoot a little; one more, smaller try if it still does not fit.
    if (buffer.byteLength > UPLOAD_LIMIT && pictureRate * 0.7 >= MIN_RATE) {
      onProgress?.(0);
      buffer = await run(pictureRate * 0.7);
    }
    if (buffer.byteLength > UPLOAD_LIMIT) {
      throw new UploadError('This video is too long to fit in 100 MB. Split it into parts of up to 1 hour each.');
    }
    onProgress?.(100);
    const name = file.name.replace(/\.[^.]+$/, '') + '.mp4';
    return new File([buffer], name, { type: 'video/mp4' });
    }
  } catch (error) {
    if (error instanceof UploadError) throw error;
    console.error(error);
    if (file.size <= UPLOAD_LIMIT) return file;
    throw new UploadError('This video could not be made smaller on this computer. Convert it to an MP4 under 100 MB (for example with HandBrake), then upload it.');
  } finally {
    input.dispose?.();
  }
}
