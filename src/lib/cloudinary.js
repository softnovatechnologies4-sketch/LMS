// Uploads files straight from the browser to Cloudinary with an unsigned upload preset.
// Used for course thumbnails, course videos and payment slips.
//
// Cloudinary free plan limits (check your plan): images up to 10 MB, videos up to 100 MB each.
// Videos of up to 6 GB can be picked: compress.js makes them fit 100 MB before upload.
// Later, videos can move to Cloudflare R2: only uploadFile's video branch and getVideo in api.js change.

const cloud = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const preset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

export const MAX_IMAGE_MB = 10;
export const MAX_VIDEO_MB = 100; // what Cloudinary takes
export const MAX_SOURCE_GB = 6; // what the admin may pick (videos go to R2 as they are, in parts)

export class UploadError extends Error {}

// Returns null when the file is fine, or the English text of the problem.
export function checkFile(file, kind) {
  if (kind === 'video') {
    if (!file.type.startsWith('video/') && !/\.(mp4|m4v|mov|webm|mkv)$/i.test(file.name)) return 'Choose a video file.';
    return file.size > MAX_SOURCE_GB * 1024 ** 3 ? 'Video is too big. The limit is {n} GB.' : null;
  }
  if (file.size > MAX_IMAGE_MB * 1024 * 1024) return 'File is too big. The limit is {n} MB.';
  return null;
}

/**
 * Upload one file. kind: 'image' | 'video' | 'slip'. folder: a Cloudinary folder name.
 * onProgress gets 0-100. Resolves to { url, publicId, name, type, size, duration }.
 *
 * Big files go in 6 MB parts, each tried again a few times, so a short break in the
 * internet does not lose the whole upload.
 */
export async function uploadFile(file, { kind, folder, publicId = newMediaId(), onProgress }) {
  // Slips can be photos or PDFs; 'auto' lets Cloudinary pick the right type.
  const resource = kind === 'video' ? 'video' : kind === 'slip' ? 'auto' : 'image';
  const parts = file.size > CHUNK ? Math.ceil(file.size / CHUNK) : 1;
  const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  let data;
  for (let i = 0; i < parts; i += 1) {
    const start = i * CHUNK;
    const end = Math.min(start + CHUNK, file.size);
    const headers = parts > 1 ? { 'X-Unique-Upload-Id': id, 'Content-Range': `bytes ${start}-${end - 1}/${file.size}` } : {};
    data = await sendPart(resource, parts > 1 ? file.slice(start, end) : file, file.name, folder, publicId, headers, (sent) =>
      onProgress?.(Math.min(100, Math.round(((start + sent) / file.size) * 100))));
  }
  return {
    url: data.secure_url,
    publicId: data.public_id,
    name: file.name,
    type: file.type,
    size: file.size,
    duration: data.duration ?? null,
  };
}

// A new name for every upload. Cloudinary would otherwise name a file after itself and, with
// the upload preset's "overwrite: false", hand back the OLD file when a new one has the same
// name. All the same length, so no name is the start of another (deletes go by name prefix).
export const newMediaId = () =>
  `m${Date.now().toString(36).padStart(9, '0')}${Math.random().toString(36).slice(2, 8).padEnd(6, '0')}`;

const CHUNK = 6 * 1024 * 1024;
const TRIES = 6;
const STALL = 45_000; // no bytes sent for this long: send the part again
const FINISH = 5 * 60_000; // all sent, no answer for this long: send the part again

// Sends one part, trying again after a short wait when the internet drops or Cloudinary is busy.
async function sendPart(resource, blob, name, folder, publicId, headers, onSent) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await post(resource, blob, name, folder, publicId, headers, onSent);
    } catch (error) {
      if (!error.retry || attempt >= TRIES) throw error;
      await new Promise((done) => setTimeout(done, 2000 * attempt));
    }
  }
}

function post(resource, blob, name, folder, publicId, headers, onSent) {
  const body = new FormData();
  body.append('file', blob, name);
  body.append('upload_preset', preset);
  body.append('folder', `everything-practically/${folder}`);
  body.append('public_id', publicId);
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `https://api.cloudinary.com/v1_1/${cloud}/${resource}/upload`);
    Object.entries(headers).forEach(([key, value]) => xhr.setRequestHeader(key, value));
    const fail = (message, retry) => {
      clearTimeout(timer);
      reject(Object.assign(new UploadError(message), { retry }));
    };
    // A connection can hang without an error, leaving the bar stuck for good. If nothing moves
    // for a while the part is sent again (Cloudinary keeps the parts that already arrived).
    // Once the part is all sent, Cloudinary may need a few minutes to finish the video.
    let timer;
    const watch = (ms) => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        xhr.abort();
        fail('Upload failed. Check your internet and try again.', true);
      }, ms);
    };
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onSent(e.loaded * (blob.size / e.total));
      watch(STALL);
    };
    xhr.upload.onload = () => watch(FINISH);
    xhr.onerror = () => fail('Upload failed. Check your internet and try again.', true);
    xhr.onload = () => {
      clearTimeout(timer);
      let data = {};
      try { data = JSON.parse(xhr.responseText); } catch { /* not JSON */ }
      if (xhr.status >= 300) {
        // Busy or a passing server error: worth another try. Anything else (too big, bad file): not.
        fail(data.error?.message || 'Upload failed. Check your internet and try again.', xhr.status === 429 || xhr.status >= 500);
        return;
      }
      resolve(data);
    };
    watch(STALL);
    xhr.send(body);
  });
}

// A smaller copy of an uploaded picture, made by Cloudinary (saves data on phones).
export function smallImage(url, width = 640) {
  if (!url?.includes('/res.cloudinary.com/') || !url.includes('/upload/')) return url;
  return url.replace('/upload/', `/upload/f_auto,q_auto,w_${width}/`);
}
