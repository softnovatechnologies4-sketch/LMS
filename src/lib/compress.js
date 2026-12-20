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
    if (!picture) throw new UploadError('This file could not be read as a video. Try an MP4 file.');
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

    // H.264 + AAC plays everywhere; the others are fallbacks for browsers that cannot encode them.
    const videoCodec = await mb.getFirstEncodableVideoCodec(['avc', 'vp9', 'av1', 'hevc']);
    const audioCodec = sound ? await mb.getFirstEncodableAudioCodec(['aac', 'opus']) : null;
    if (!videoCodec || (sound && !audioCodec)) {
      throw new UploadError('This browser cannot compress this video. Use Chrome or Edge, or convert it to MP4 first.');
    }

    const run = async (rate) => {
      const output = new mb.Output({
        format: new mb.Mp4OutputFormat({ fastStart: 'in-memory' }), // plays before it has fully loaded
        target: new mb.BufferTarget(),
      });
      const conversion = await mb.Conversion.init({
        input,
        output,
        tracks: 'primary',
        video: { ...size, frameRate, codec: videoCodec, quality: new mb.Quality({ bitrate: rate, bitrateMode: 'constant' }), forceTranscode: true },
        audio: sound ? { codec: audioCodec, quality: new mb.Quality({ bitrate: soundRate }), forceTranscode: true } : { discard: true },
        showWarnings: false,
      });
      if (!conversion.isValid) {
        throw new UploadError('This browser cannot compress this video. Use Chrome or Edge, or convert it to MP4 first.');
      }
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
  } catch (error) {
    if (error instanceof UploadError) throw error;
    console.error(error);
    throw new UploadError('This browser cannot compress this video. Use Chrome or Edge, or convert it to MP4 first.');
  } finally {
    input.dispose?.();
  }
}
