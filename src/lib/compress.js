// Gets a course video ready for Cloudinary, which takes files of up to 100 MB (free plan).
//
// videoPieces (used for every upload): a file that fits goes up as it is. A bigger one (up to
// 6 GB, any length) is cut into pieces of about 80 MB without re-encoding it, which takes
// seconds and keeps the picture as it was. Pieces start at whole multiples of 90 seconds, so
// the Worker can cut each 90-second part from one piece. Only a video so heavy that 90 seconds
// alone are over the limit (4K and the like) has its pieces re-encoded, to 720p.
//
// compressVideo (the fallback, for a file the cutter cannot read) re-encodes the whole video to
// one MP4 under 100 MB: up to 720p, with the bitrate worked out from the video's length.
// The big file is read piece by piece, never all at once.
//
// Two ways to re-encode, tried in order:
// 1. WebCodecs through the mediabunny library: fast, uses the graphics card.
// 2. ffmpeg (WebAssembly): slower, but works on any computer, also where (1) fails.
// Both libraries are loaded only when a video is compressed.

import { MAX_VIDEO_MB, UploadError } from './cloudinary.js';

const MB = 1024 * 1024;
const UPLOAD_LIMIT = MAX_VIDEO_MB * MB; // what Cloudinary accepts
const TARGET = 90 * MB; // what we aim for, leaving room for the MP4 headers
const MAX_RATE = 1_500_000; // never more than this for the picture (720p lessons look good at 1.5 Mbps)
const MIN_RATE = 150_000; // below this the picture is too poor to be worth it
const FFMPEG_CORE = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/esm';

const TOO_LONG = 'This video is too long to fit in 100 MB. Split it into parts of up to 1 hour each.';
const NOT_VIDEO = 'This file could not be read as a video. Try an MP4 file.';
const FAILED = 'This video could not be made smaller on this computer. Convert it to an MP4 under 100 MB (for example with HandBrake), then upload it.';

// The tallest picture for a video bitrate: low bitrates look better at a smaller size.
const heightFor = (rate) => (rate >= 600_000 ? 720 : rate >= 300_000 ? 480 : 360);
const even = (n) => Math.max(2, Math.round(n / 2) * 2);

const PART = 90; // seconds; the same as PART in worker/index.js
const PIECE = 80 * MB; // aim for pieces of this size, leaving room for uneven bitrates

/**
 * The video to upload, as pieces of at most 100 MB, made one at a time (so a 6 GB file never
 * sits in memory). Yields { file, start, end, seconds }: the piece and where it sits in the
 * whole video, in seconds. onProgress gets 0-100.
 */
export async function* videoPieces(file, { onProgress } = {}) {
  if (file.size <= UPLOAD_LIMIT) {
    onProgress?.(100);
    yield { file, start: 0, end: 0, seconds: 0 };
    return;
  }
  const mb = await import('mediabunny');
  const input = new mb.Input({ source: new mb.BlobSource(file), formats: mb.ALL_FORMATS });
  try {
    const seconds = await input.computeDuration().catch(() => 0);
    const picture = seconds > 0 ? await input.getPrimaryVideoTrack().catch(() => null) : null;
    if (!picture) {
      // Not a file the cutter reads: make the whole video fit instead.
      yield { file: await compressVideo(file, { onProgress }), start: 0, end: 0, seconds: 0 };
      return;
    }
    const perPart = (file.size / seconds) * PART; // bytes in 90 seconds, on average
    let encode = perPart > 0.9 * UPLOAD_LIMIT;
    // Re-encoded pieces are 6 minutes: about 72 MB at 720p.
    let length = encode ? PART * 4 : PART * Math.max(1, Math.floor(PIECE / perPart));
    const name = file.name.replace(/\.[^.]+$/, '');
    let start = 0;
    for (let i = 0; start < seconds - 0.5; ) {
      // No piece shorter than half a second at the end: the last one takes it.
      const end = seconds - (start + length) < 0.5 ? seconds : start + length;
      const step = (p) => onProgress?.(Math.min(99, Math.round(((start + (end - start) * p) / seconds) * 100)));
      let buffer = encode ? null : await copyPiece(mb, input, start, end).catch(() => null);
      if (buffer && buffer.byteLength > UPLOAD_LIMIT) {
        // A heavier stretch of video than average: halve the pieces from here on.
        if (length > PART) {
          length = Math.max(PART, Math.floor(length / 2 / PART) * PART);
          continue;
        }
        buffer = null;
      }
      if (!buffer) buffer = await encodePiece(mb, input, picture, start, end, step);
      step(1);
      yield { file: new File([buffer], `${name}-${i}.mp4`, { type: 'video/mp4' }), start, end, seconds };
      start = end;
      i += 1;
    }
    onProgress?.(100);
  } finally {
    input.dispose?.();
  }
}

// One stretch of the video, copied as it is (no re-encoding). The copy may begin a little
// before `start` (at a key frame), but that part is hidden: time 0 of the piece is `start`.
async function copyPiece(mb, input, start, end) {
  const output = new mb.Output({ format: new mb.Mp4OutputFormat({ fastStart: 'in-memory' }), target: new mb.BufferTarget() });
  const conversion = await mb.Conversion.init({ input, output, tracks: 'primary', trim: { start, end }, showWarnings: false });
  if (!conversion.isValid) return null;
  await conversion.execute();
  return output.target.buffer;
}

// One stretch of the video, re-encoded to at most 720p at 1.5 Mbps.
async function encodePiece(mb, input, picture, start, end, onProgress) {
  const sound = await input.getPrimaryAudioTrack().catch(() => null);
  const short = Math.min(picture.displayWidth, picture.displayHeight) || 720;
  const plan = {
    pictureRate: MAX_RATE,
    soundRate: sound ? 96_000 : 0,
    side: even(Math.min(short, 720)),
    landscape: picture.displayWidth >= picture.displayHeight,
    fast: false,
    trim: { start, end },
  };
  const fit = async (make) => {
    const buffer = await make(plan.pictureRate);
    if (buffer.byteLength > UPLOAD_LIMIT) throw new UploadError(FAILED);
    return buffer;
  };
  const reasons = [];
  const progress = (p) => onProgress?.(p / 100);
  const buffer = await encodeWithWebCodecs(mb, input, !!sound, plan, fit, progress, reasons);
  if (!buffer) {
    console.error('Video piece could not be re-encoded', reasons);
    throw new UploadError(FAILED);
  }
  return buffer;
}

/**
 * Returns a file of at most 100 MB to upload: `file` itself if it already fits, otherwise a
 * compressed MP4. onProgress gets 0-100.
 * Throws UploadError (with an English message) if the video cannot be made to fit.
 */
export async function compressVideo(file, { onProgress } = {}) {
  // A file Cloudinary takes goes up as it is: making it smaller in the browser is the slowest
  // step, and the parts cut from it on Cloudinary are made at most 720p anyway (worker/index.js).
  if (file.size <= UPLOAD_LIMIT) {
    onProgress?.(100);
    return file;
  }
  const info = (await readWithMediabunny(file).catch(() => null)) ?? (await readWithFfmpeg(file).catch(() => null));
  if (!info || !(info.seconds > 0)) {
    throw new UploadError(NOT_VIDEO);
  }

  // Share the size budget between sound and picture.
  const budget = (TARGET * 8) / info.seconds;
  const soundRate = info.hasSound ? (budget < 600_000 ? 64_000 : 96_000) : 0;
  const pictureRate = Math.min(MAX_RATE, budget - soundRate);
  if (pictureRate < MIN_RATE) {
    info.dispose?.();
    throw new UploadError(TOO_LONG);
  }
  // Shrink the shorter side to 720/480/360 (never enlarge); portrait videos keep their shape.
  const side = even(Math.min(info.short || 720, heightFor(pictureRate)));
  const plan = { pictureRate, soundRate, side, landscape: info.landscape, fast: info.fast };
  const name = file.name.replace(/\.[^.]+$/, '') + '.mp4';
  const reasons = [];

  // Encoders sometimes overshoot a little; one more, smaller try if it still does not fit.
  const fit = async (encode) => {
    let buffer = await encode(pictureRate);
    if (buffer.byteLength > UPLOAD_LIMIT && pictureRate * 0.7 >= MIN_RATE) {
      onProgress?.(0);
      buffer = await encode(pictureRate * 0.7);
    }
    if (buffer.byteLength > UPLOAD_LIMIT) throw new UploadError(TOO_LONG);
    onProgress?.(100);
    return new File([buffer], name, { type: 'video/mp4' });
  };

  // 1. WebCodecs
  if (info.webcodecs) {
    try {
      const done = await info.webcodecs(plan, fit, onProgress, reasons);
      if (done) return done;
    } catch (error) {
      if (error instanceof UploadError) throw error;
      reasons.push(`webcodecs: ${error?.message ?? error}`);
    } finally {
      info.dispose?.();
    }
  } else {
    info.dispose?.();
  }

  // 2. ffmpeg
  onProgress?.(0);
  try {
    return await fit((rate) => encodeWithFfmpeg(file, { ...plan, pictureRate: rate }, onProgress));
  } catch (error) {
    if (error instanceof UploadError) throw error;
    reasons.push(`ffmpeg: ${error?.message ?? error}`);
  }
  console.error('Video compression failed', reasons);
  if (file.size <= UPLOAD_LIMIT) return file;
  throw new UploadError(FAILED);
}

// ---------- 1. WebCodecs (mediabunny) ----------

async function readWithMediabunny(file) {
  const mb = await import('mediabunny');
  const input = new mb.Input({ source: new mb.BlobSource(file), formats: mb.ALL_FORMATS });
  const dispose = () => input.dispose?.();
  try {
    const picture = await input.getPrimaryVideoTrack();
    if (!picture) throw new Error('no video track');
    const sound = await input.getPrimaryAudioTrack();
    const seconds = await input.computeDuration();
    // Fast frame rates (60 fps screen recordings) are halved to 30 to spend the bits on detail.
    const stats = await picture.computePacketStats(120).catch(() => null);
    const hasCodecs = typeof VideoEncoder !== 'undefined' && typeof VideoDecoder !== 'undefined';
    const pictureOk = hasCodecs && (await picture.canDecode().catch(() => false));
    const soundOk = !sound || (hasCodecs && (await sound.canDecode().catch(() => false)));
    return {
      seconds,
      hasSound: !!sound,
      short: Math.min(picture.displayWidth, picture.displayHeight),
      landscape: picture.displayWidth >= picture.displayHeight,
      fast: stats?.averagePacketRate > 31,
      dispose,
      webcodecs: pictureOk && soundOk ? (plan, fit, onProgress, reasons) => encodeWithWebCodecs(mb, input, !!sound, plan, fit, onProgress, reasons) : null,
    };
  } catch (error) {
    dispose();
    throw error;
  }
}

// Tries H.264, VP9 and AV1, first with the graphics card and then without it, because some
// computers say they can encode and then fail part-way. Returns null if none works.
async function encodeWithWebCodecs(mb, input, hasSound, plan, fit, onProgress, reasons) {
  const videoCodecs = await mb.getEncodableVideoCodecs(['avc', 'vp9', 'av1'], { width: 1280, height: 720, bitrate: plan.pictureRate }).catch(() => []);
  const audioCodecs = hasSound ? await mb.getEncodableAudioCodecs(['aac', 'opus']).catch(() => []) : [null];
  const size = plan.landscape ? { height: plan.side } : { width: plan.side };
  for (const hardwareAcceleration of ['no-preference', 'prefer-software']) {
    for (const codec of videoCodecs) {
      for (const audioCodec of audioCodecs) {
        try {
          return await fit(async (rate) => {
            const output = new mb.Output({
              format: new mb.Mp4OutputFormat({ fastStart: 'in-memory' }), // plays before it has fully loaded
              target: new mb.BufferTarget(),
            });
            const conversion = await mb.Conversion.init({
              input,
              output,
              tracks: 'primary',
              trim: plan.trim,
              video: { ...size, frameRate: plan.fast ? 30 : undefined, codec, quality: new mb.Quality({ bitrate: rate, bitrateMode: 'constant' }), hardwareAcceleration, forceTranscode: true },
              audio: audioCodec ? { codec: audioCodec, quality: new mb.Quality({ bitrate: plan.soundRate }), forceTranscode: true } : { discard: true },
              showWarnings: false,
            });
            if (!conversion.isValid) throw new Error('not valid: ' + conversion.discardedTracks.map((d) => d.reason).join(', '));
            conversion.onProgress = (p) => onProgress?.(Math.min(99, Math.round(p * 100)));
            await conversion.execute();
            return output.target.buffer;
          });
        } catch (error) {
          if (error instanceof UploadError) throw error;
          reasons.push(`webcodecs ${codec}/${audioCodec}/${hardwareAcceleration}: ${error?.message ?? error}`);
          onProgress?.(0);
        }
      }
    }
  }
  if (!videoCodecs.length) reasons.push('webcodecs: no encoder');
  return null;
}

// ---------- 2. ffmpeg (WebAssembly) ----------

let ffmpegPromise = null;
let downloadProgress = null; // set while the ffmpeg tool is downloading

// Downloads a file to a blob: URL. Gives up if no data arrives for a minute.
async function download(url, type, onBytes) {
  const stop = new AbortController();
  let timer;
  const wait = () => {
    clearTimeout(timer);
    timer = setTimeout(() => stop.abort(), 60_000);
  };
  wait();
  try {
    const response = await fetch(url, { signal: stop.signal });
    if (!response.ok) throw new Error(`download ${response.status}`);
    const reader = response.body.getReader();
    const parts = [];
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      parts.push(value);
      onBytes?.(value.byteLength);
      wait();
    }
    return URL.createObjectURL(new Blob(parts, { type }));
  } finally {
    clearTimeout(timer);
  }
}

// The ffmpeg tool (about 32 MB) comes from a CDN the first time; the browser keeps a copy.
async function loadFfmpeg(onProgress) {
  downloadProgress = onProgress;
  ffmpegPromise ??= (async () => {
    const { FFmpeg } = await import('@ffmpeg/ffmpeg');
    const ffmpeg = new FFmpeg();
    const total = 32_200_000;
    let got = 0;
    const count = (n) => {
      got += n;
      downloadProgress?.(Math.min(99, Math.round((got / total) * 100)));
    };
    const [coreURL, wasmURL] = await Promise.all([
      download(`${FFMPEG_CORE}/ffmpeg-core.js`, 'text/javascript', count),
      download(`${FFMPEG_CORE}/ffmpeg-core.wasm`, 'application/wasm', count),
    ]);
    await ffmpeg.load({ coreURL, wasmURL });
    return ffmpeg;
  })();
  try {
    return await ffmpegPromise;
  } catch (error) {
    ffmpegPromise = null;
    throw error;
  } finally {
    downloadProgress = null;
  }
}

// Runs ffmpeg with the file mounted read-only (it is read in pieces, not copied into memory).
async function withMounted(file, work, onProgress) {
  const ffmpeg = await loadFfmpeg(onProgress);
  const dir = `/in${Date.now()}`;
  const ext = (file.name.match(/\.[a-z0-9]{1,5}$/i)?.[0] ?? '.mp4').toLowerCase();
  const source = new File([file], `source${ext}`, { type: file.type });
  await ffmpeg.createDir(dir);
  await ffmpeg.mount('WORKERFS', { files: [source] }, dir);
  try {
    return await work(ffmpeg, `${dir}/${source.name}`);
  } finally {
    await ffmpeg.unmount(dir).catch(() => {});
    await ffmpeg.deleteDir(dir).catch(() => {});
  }
}

// Length, size and sound of the video, read from ffmpeg's own report.
async function readWithFfmpeg(file) {
  return withMounted(file, async (ffmpeg, path) => {
    let log = '';
    const listen = ({ message }) => (log += message + '\n');
    ffmpeg.on('log', listen);
    await ffmpeg.exec(['-hide_banner', '-i', path]).catch(() => {});
    ffmpeg.off('log', listen);
    const d = log.match(/Duration: (\d+):(\d+):(\d+(?:\.\d+)?)/);
    const v = log.match(/Stream #.*Video:.*?(\d{2,5})x(\d{2,5})/);
    const fps = Number(log.match(/Video:.*?([\d.]+) fps/)?.[1] ?? 0);
    if (!d || !v) throw new Error('ffmpeg could not read the video');
    const [w, h] = [Number(v[1]), Number(v[2])];
    const rotated = /rotate\s*:\s*-?(90|270)|rotation of -?(90|270)/.test(log);
    return {
      seconds: Number(d[1]) * 3600 + Number(d[2]) * 60 + Number(d[3]),
      hasSound: /Stream #.*Audio:/.test(log),
      short: Math.min(w, h),
      landscape: rotated ? h >= w : w >= h,
      fast: fps > 31,
    };
  });
}

async function encodeWithFfmpeg(file, plan, onProgress) {
  return withMounted(file, async (ffmpeg, path) => {
    const out = `out${Date.now()}.mp4`;
    const rate = Math.round(plan.pictureRate / 1000);
    const scale = plan.landscape ? `scale=-2:'min(${plan.side},ih)'` : `scale='min(${plan.side},iw)':-2`;
    const progress = ({ progress }) => onProgress?.(Math.max(0, Math.min(99, Math.round(progress * 100))));
    let tail = [];
    const listen = ({ message }) => (tail = [...tail.slice(-6), message]);
    ffmpeg.on('progress', progress);
    ffmpeg.on('log', listen);
    try {
      const code = await ffmpeg.exec([
        '-hide_banner', '-i', path,
        '-map', '0:v:0', '-map', '0:a:0?',
        '-vf', `${scale},format=yuv420p`,
        ...(plan.fast ? ['-r', '30'] : []),
        '-c:v', 'libx264', '-preset', 'ultrafast', '-profile:v', 'high',
        '-b:v', `${rate}k`, '-maxrate', `${rate}k`, '-bufsize', `${rate * 2}k`,
        ...(plan.soundRate ? ['-c:a', 'aac', '-b:a', `${Math.round(plan.soundRate / 1000)}k`, '-ac', '2'] : ['-an']),
        '-movflags', '+faststart',
        out,
      ]);
      if (code !== 0) throw new Error(`exit ${code}: ${tail.join(' | ')}`);
      const data = await ffmpeg.readFile(out);
      return data.buffer.byteLength === data.byteLength ? data.buffer : data.slice().buffer;
    } finally {
      ffmpeg.off('progress', progress);
      ffmpeg.off('log', listen);
      await ffmpeg.deleteFile(out).catch(() => {});
    }
  }, onProgress);
}
