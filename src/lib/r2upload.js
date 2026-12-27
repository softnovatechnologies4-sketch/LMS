// Uploads to Cloudflare R2 through the site's Worker (worker/index.js, /api/upload/*), in parts
// of 10 MB. A part that fails (a short break in the internet) is sent again a few times.
//
// uploadOriginal: the admin's video file, as it is, any size.
// R2Writer: a file that is still being made (a student's copy while it is encoded). Parts go
// up as soon as they are full, so a long copy never sits in memory. R2 wants every part but the
// last to be the same size, and the MP4 writer goes back only once, to the first bytes of the
// file, so the first part is kept until the end and sent last.
import { auth } from './firebase.js';

export const PART = 10 * 1024 * 1024; // the same as UPLOAD_PART in worker/index.js
const TRIES = 5;

async function call(path, options = {}) {
  const token = await auth.currentUser?.getIdToken();
  if (!token) throw new Error('not signed in');
  const response = await fetch(path, { ...options, headers: { ...options.headers, authorization: `Bearer ${token}` } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(data.error ?? `HTTP ${response.status}`), { status: response.status });
  return data;
}

const post = (path, body) => call(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

// Begins an upload: { key, upload, media }. kind 'original' (course, type) or 'copy' (course, student, media).
export const startUpload = (body) => post('/api/upload/start', body);

async function sendPart({ key, upload }, n, bytes, signal) {
  for (let attempt = 1; ; attempt += 1) {
    signal?.throwIfAborted();
    try {
      const query = new URLSearchParams({ key, upload, n: String(n) });
      return await call(`/api/upload/part?${query}`, { method: 'PUT', body: bytes, signal });
    } catch (error) {
      const lasting = error.status && error.status < 500 && error.status !== 408 && error.status !== 429;
      if (signal?.aborted || lasting || attempt >= TRIES) throw error;
      await wait(2000 * attempt);
    }
  }
}

const finish = (target, parts) => post('/api/upload/finish', { key: target.key, upload: target.upload, parts });
export const abortUpload = (target) => (target ? post('/api/upload/abort', { key: target.key, upload: target.upload }).catch(() => {}) : Promise.resolve());

/**
 * The admin's video, uploaded as it is to R2 for one course. onProgress gets 0-100.
 * Resolves to { key, media, size }.
 */
export async function uploadOriginal(file, courseId, { onProgress, signal } = {}) {
  const target = await startUpload({ kind: 'original', course: courseId, type: file.type || 'video/mp4' });
  const count = Math.max(1, Math.ceil(file.size / PART));
  const parts = [];
  let sent = 0;
  let next = 0;
  try {
    // Three parts at a time.
    const lane = async () => {
      while (next < count) {
        const i = next;
        next += 1;
        const bytes = file.slice(i * PART, Math.min(file.size, (i + 1) * PART));
        const part = await sendPart(target, i + 1, bytes, signal);
        parts.push(part);
        sent += bytes.size;
        onProgress?.(Math.min(99, Math.round((sent / file.size) * 100)));
      }
    };
    await Promise.all([lane(), lane(), lane()]);
    const done = await finish(target, parts);
    onProgress?.(100);
    return { key: target.key, media: target.media, size: done.size };
  } catch (error) {
    await abortUpload(target);
    throw error;
  }
}

/** A WritableStream for mediabunny's StreamTarget that uploads the file to R2 as it is made. */
export class R2Writer {
  constructor(target, signal) {
    this.target = target;
    this.signal = signal;
    this.buffers = new Map(); // part index -> bytes not sent yet
    this.filled = new Map(); // part index -> how far it is written
    this.sent = new Set();
    this.parts = [];
    this.end = 0;
    this.inFlight = [];
  }

  stream() {
    return new WritableStream({ write: (chunk) => this.write(chunk) });
  }

  async write({ data, position }) {
    let offset = 0;
    while (offset < data.byteLength) {
      const at = position + offset;
      const index = Math.floor(at / PART);
      if (this.sent.has(index)) throw new Error(`The video writer went back to part ${index + 1}, which was already sent`);
      const start = at - index * PART;
      const length = Math.min(PART - start, data.byteLength - offset);
      if (!this.buffers.has(index)) this.buffers.set(index, new Uint8Array(PART));
      this.buffers.get(index).set(data.subarray(offset, offset + length), start);
      this.filled.set(index, Math.max(this.filled.get(index) ?? 0, start + length));
      offset += length;
      this.end = Math.max(this.end, at + length);
    }
    // Every full part except the first goes up now. At most two at a time: waiting here slows
    // the encoder down to the speed of the internet, so memory stays small.
    for (const [index, bytes] of this.buffers) {
      if (index === 0 || this.filled.get(index) < PART) continue;
      this.buffers.delete(index);
      this.sent.add(index);
      this.inFlight.push(this.send(index, bytes));
    }
    while (this.inFlight.length > 2) await this.inFlight.shift();
  }

  async send(index, bytes) {
    this.parts.push(await sendPart(this.target, index + 1, bytes, this.signal));
  }

  /** After the file is complete: the rest of the parts, then R2 puts them together. */
  async close() {
    await Promise.all(this.inFlight);
    const last = Math.floor((this.end - 1) / PART);
    for (const [index, bytes] of [...this.buffers].sort((a, b) => a[0] - b[0])) {
      const size = index === last ? this.end - index * PART : PART;
      if (index !== last && this.filled.get(index) < PART) throw new Error(`Part ${index + 1} of the video is not complete`);
      await this.send(index, bytes.subarray(0, size));
    }
    this.buffers.clear();
    return finish(this.target, this.parts);
  }
}
