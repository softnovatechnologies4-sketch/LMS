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
export const MAX_SOURCE_GB = 6; // what the admin may pick (it is compressed first)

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
 */
export function uploadFile(file, { kind, folder, onProgress }) {
  // Slips can be photos or PDFs; 'auto' lets Cloudinary pick the right type.
  const resource = kind === 'video' ? 'video' : kind === 'slip' ? 'auto' : 'image';
  const body = new FormData();
  body.append('file', file);
  body.append('upload_preset', preset);
  body.append('folder', `everything-practically/${folder}`);

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `https://api.cloudinary.com/v1_1/${cloud}/${resource}/upload`);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(Math.round((e.loaded / e.total) * 100));
    xhr.onerror = () => reject(new UploadError('Upload failed. Check your internet and try again.'));
    xhr.onload = () => {
      let data = {};
      try { data = JSON.parse(xhr.responseText); } catch { /* not JSON */ }
      if (xhr.status >= 300) {
        reject(new UploadError(data.error?.message || 'Upload failed. Check your internet and try again.'));
        return;
      }
      resolve({
        url: data.secure_url,
        publicId: data.public_id,
        name: file.name,
        type: file.type,
        size: file.size,
        duration: data.duration ?? null,
      });
    };
    xhr.send(body);
  });
}

// A smaller copy of an uploaded picture, made by Cloudinary (saves data on phones).
export function smallImage(url, width = 640) {
  if (!url?.includes('/res.cloudinary.com/') || !url.includes('/upload/')) return url;
  return url.replace('/upload/', `/upload/f_auto,q_auto,w_${width}/`);
}
