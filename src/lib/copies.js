// Students' copies of videos kept in R2, made in the admin's browser.
//
// A copy is the course video with the student's name, phone, email and address burned into the
// picture, so a downloaded copy still shows who it belongs to. The details sit in a half
// see-through box that jumps to a new place every 3 seconds, through the same 30 places as the
// Cloudinary watermark (watermark() in worker/index.js). The copy is at most 720p (1280 on the
// long side) at 1.5 Mbps.
//
// The original is read from R2 bit by bit (never all at once), each frame gets the box drawn on
// it, it is encoded again with WebCodecs (mediabunny), and the result goes up to R2 while it is
// made (R2Writer). Copies are made one at a time while the admin has the site open (the
// "Video copies" page shows them; useCopyMaker in AdminLayout runs them).
import { useEffect, useSyncExternalStore } from 'react';
import { auth } from './firebase.js';
import { abortUpload, R2Writer, startUpload } from './r2upload.js';

const STOPS = 30;
const EVERY = 3; // seconds in one place
const LONG_SIDE = 1280;
const BITRATE = 1_500_000;

const clean = (value, max) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

// The details as one text, to see if a copy was made with the details the student has now.
export const detailsOf = (person) => [person?.name, person?.phone, person?.email, person?.address].map((v) => String(v ?? '').trim()).join('|');

// The lines of the box, as in watermark() in worker/index.js.
function markLines(person) {
  const name = clean(person.name, 35);
  const phone = clean(person.phone, 20);
  const lines = [[name, phone].filter(Boolean).join(' · '), clean(person.email, 45), clean(person.address, 45)].filter(Boolean);
  return lines.length ? lines : ['Everything Practically'];
}

/**
 * Returns draw(ctx, seconds) that puts the box on a frame of width W and height H.
 * The box is drawn once into its own canvas, then only copied onto each frame.
 */
export function markPainter(person, W, H) {
  const lines = markLines(person);
  const longest = Math.max(...lines.map((line) => line.length), 20);
  const share = Math.min(0.55, Math.max(0.22, longest * 0.0095)); // box width as a share of the video's
  const room = 0.94 - share; // so the box never runs off the right edge
  // Measure at 60 px, then scale so the box is `share` of the width (as Cloudinary's w_..,fl_relative).
  const probe = new OffscreenCanvas(8, 8).getContext('2d');
  probe.font = 'bold 60px Arial, Helvetica, sans-serif';
  const natural = Math.max(...lines.map((line) => probe.measureText(line).width));
  const font = Math.max(8, (60 * share * W) / (natural * 1.08));
  const pad = Math.round(font * 0.25);
  const lineHeight = Math.round(font * 1.2);
  const ctx0 = new OffscreenCanvas(8, 8).getContext('2d');
  ctx0.font = `bold ${font}px Arial, Helvetica, sans-serif`;
  const width = Math.ceil(Math.max(...lines.map((line) => ctx0.measureText(line).width)) + pad * 2);
  const height = Math.ceil(lines.length * lineHeight + pad * 2);
  const box = new OffscreenCanvas(width, height);
  const b = box.getContext('2d');
  // Cloudinary: b_rgb:00000059 (black, 35%) and o_60 (the whole layer at 60%).
  b.globalAlpha = 0.6;
  b.fillStyle = 'rgba(0,0,0,0.35)';
  b.fillRect(0, 0, width, height);
  b.font = `bold ${font}px Arial, Helvetica, sans-serif`;
  b.textBaseline = 'top';
  b.fillStyle = '#fff';
  lines.forEach((line, k) => b.fillText(line, pad, pad + k * lineHeight + font * 0.05));
  const places = Array.from({ length: STOPS }, (_, i) => {
    // Steps of 7 through a 6 x 5 grid, so each place is far from the one before it.
    const cell = (i * 7) % STOPS;
    return [Math.round((0.03 + ((cell % 6) / 5) * room) * W), Math.round((0.04 + Math.floor(cell / 6) * 0.165) * H)];
  });
  return (ctx, seconds) => {
    const [x, y] = places[Math.floor(Math.max(0, seconds) / EVERY) % STOPS];
    ctx.drawImage(box, x, y);
  };
}

const even = (n) => Math.max(2, Math.round(n / 2) * 2);

// Reads the original from the Worker with the admin's sign-in (fresh for every request, so a
// long copy outlives the one-hour token).
const signedFetch = async (url, init = {}) => {
  const token = await auth.currentUser?.getIdToken();
  const headers = new Headers(init.headers);
  if (token) headers.set('authorization', `Bearer ${token}`);
  return fetch(url, { ...init, headers });
};

export class CopyError extends Error {}

/**
 * Makes one student's copy and uploads it to R2. job: { course, student, media, person }.
 * onProgress gets 0-100. signal stops it. Resolves to { size }.
 */
export async function makeCopy(job, { onProgress, signal } = {}) {
  const mb = await import('mediabunny');
  const input = new mb.Input({
    source: new mb.UrlSource(`/api/source?course=${encodeURIComponent(job.course)}`, {
      fetchFn: signedFetch,
      parallelism: 3,
      // A short break in the internet is waited out; after about a minute it gives up.
      getRetryDelay: (attempts) => (attempts < 6 ? 2 * attempts : null),
    }),
    formats: mb.ALL_FORMATS,
  });
  let target = null;
  let conversion = null;
  const stop = () => conversion?.cancel();
  signal?.addEventListener('abort', stop);
  try {
    const picture = await input.getPrimaryVideoTrack();
    if (!picture) throw new CopyError('This video file has no picture.');
    const scale = Math.min(1, LONG_SIDE / Math.max(picture.displayWidth, picture.displayHeight));
    const W = even(picture.displayWidth * scale);
    const H = even(picture.displayHeight * scale);
    const canvas = new OffscreenCanvas(W, H);
    const ctx = canvas.getContext('2d', { alpha: false });
    const draw = markPainter(job.person, W, H);

    target = await startUpload({ kind: 'copy', course: job.course, student: job.student, media: job.media });
    signal?.throwIfAborted();
    const writer = new R2Writer(target, signal);
    const output = new mb.Output({ format: new mb.Mp4OutputFormat({ fastStart: false }), target: new mb.StreamTarget(writer.stream()) });
    conversion = await mb.Conversion.init({
      input,
      output,
      video: {
        codec: 'avc',
        bitrate: BITRATE,
        forceTranscode: true,
        processedWidth: W,
        processedHeight: H,
        process: (sample) => {
          sample.drawWithFit(ctx, { fit: 'fill' });
          draw(ctx, sample.timestamp);
          return canvas;
        },
      },
      audio: { codec: 'aac', bitrate: 128_000 },
    });
    if (!conversion.isValid || conversion.discardedTracks.some((d) => d.track.type === 'video')) {
      const why = conversion.discardedTracks.map((d) => d.reason).join(', ');
      throw new CopyError(`This browser cannot make the copy (${why || 'no video encoder'}). Use Chrome or Edge on a computer.`);
    }
    if (signal?.aborted) throw signal.reason;
    conversion.onProgress = (p) => onProgress?.(Math.min(99, Math.floor(p * 100)));
    await conversion.execute();
    const done = await writer.close();
    onProgress?.(100);
    return { size: done.size };
  } catch (error) {
    await abortUpload(target);
    if (signal?.aborted) throw new DOMException('Stopped', 'AbortError');
    throw error;
  } finally {
    signal?.removeEventListener('abort', stop);
    input.dispose?.();
  }
}

// ---------- the queue ----------
// One shared state for the whole admin panel, so the work goes on while the admin moves between
// pages. It runs only while the site is open in this browser.

const AUTO_KEY = 'ep-copies-auto';
let state = {
  auto: typeof localStorage === 'undefined' || localStorage.getItem(AUTO_KEY) !== 'off',
  current: null, // { id, studentName, courseTitle, percent }
  failed: {}, // job id -> error text (tried again when the admin presses Make copies)
  made: 0, // in this session
};
let jobs = [];
let save = null; // (job, result) => Promise, writes the Firestore record
let controller = null;
let running = false;
const listeners = new Set();

function set(change) {
  state = { ...state, ...change };
  listeners.forEach((listener) => listener());
}
const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

async function run() {
  if (running) return;
  running = true;
  try {
    for (;;) {
      const job = jobs.find((j) => !state.failed[j.id]);
      if (!job) break;
      controller = new AbortController();
      set({ current: { id: job.id, studentName: job.studentName, courseTitle: job.courseTitle, remake: job.remake, percent: 0 } });
      try {
        const result = await makeCopy(job, { signal: controller.signal, onProgress: (percent) => state.current && set({ current: { ...state.current, percent } }) });
        await save(job, result);
        jobs = jobs.filter((j) => j.id !== job.id); // until Firestore says the same
        set({ made: state.made + 1 });
      } catch (error) {
        if (error?.name === 'AbortError') break;
        console.error('copy', job.id, error);
        set({ failed: { ...state.failed, [job.id]: error instanceof CopyError ? error.message : String(error?.message ?? error) } });
      }
    }
  } finally {
    running = false;
    controller = null;
    set({ current: null });
  }
}

export function startCopies() {
  set({ failed: {}, auto: true });
  localStorage.setItem(AUTO_KEY, 'on');
  run();
}

export function stopCopies() {
  set({ auto: false });
  localStorage.setItem(AUTO_KEY, 'off');
  controller?.abort();
}

/**
 * Used once, in AdminLayout: keeps the list of copies to make and, when "auto" is on, makes
 * them. onSave(job, result) records a finished copy.
 */
export function useCopyMaker(list, onSave) {
  const now = useSyncExternalStore(subscribe, () => state);
  useEffect(() => {
    jobs = list;
    save = onSave;
    if (now.auto && list.some((j) => !now.failed[j.id])) run();
  }, [list, onSave, now.auto, now.failed]);
  // A copy being made is lost if the page is closed: ask first.
  const busy = !!now.current;
  useEffect(() => {
    if (!busy) return undefined;
    const stay = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', stay);
    return () => window.removeEventListener('beforeunload', stay);
  }, [busy]);
}

/** The queue's state, for the Video copies page. */
export const useCopies = () => useSyncExternalStore(subscribe, () => state);
