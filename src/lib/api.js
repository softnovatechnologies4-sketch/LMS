// Every read and write to the backend lives here, so pages never talk to Firebase directly.
//
// Firestore collections (security rules: firestore.rules):
//   users/{uid}         name, email, phone, address, nic, role ('student'|'admin'), access [courseIds],
//                       progress {courseId: 0-100}, position {courseId: seconds}, createdAt
//   courses/{id}        title, titleSi, description, descriptionSi, category, duration,
//                       image (file in public/img) or thumb (Cloudinary link), hasVideo, videoAt, enrolled, createdAt
//   courseVideos/{id}   url, publicId, type ('upload', or 'authenticated' once protected). Kept apart so
//                       only students with access can read it. Students watch through /api/video (worker/).
//   requests/{id}       studentId, courseId, courseTitle, name, address, email, nic, status, createdAt
//   payments/{id}       studentId, studentName, courseId, courseTitle, slip {url,name,type}, amount, reference, status, createdAt
//   events/{id}         type, studentId, studentName, courseId, courseTitle, createdAt
//                       (activity feed, notifications and the admin's recent list)
//   messages/{id}       name, email, subject, message, createdAt (Contact page)
//   dailyStats/{date}   views (videos started that day)
//   categories/{id}     name, nameSi, image (Cloudinary link), createdAt (managed by the admin)
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import {
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { videoPieces } from './compress.js';
import { auth, db, getHelperAuth } from './firebase.js';
import { UploadError, newMediaId, uploadFile } from './cloudinary.js';

const now = serverTimestamp;
const users = (id) => doc(db, 'users', id);
const course = (id) => doc(db, 'courses', id);
const newDoc = (name) => doc(collection(db, name));
const rows = (snap) => snap.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }) }));

// A Firestore time as milliseconds (writes that are still saving count as now).
export const millis = (ts) => ts?.toMillis?.() ?? Date.now();
export const today = () => new Date().toLocaleDateString('en-CA'); // 2026-12-19, local time
export const dateOf = (ts) => new Date(millis(ts)).toLocaleDateString('en-CA');

// Turns any error into English text for the user (translated where it is shown).
export function errorText(error) {
  if (error instanceof UploadError) return error.message;
  const known = {
    'auth/configuration-not-found': 'Accounts are not turned on yet. Please try again later.',
    'auth/operation-not-allowed': 'Accounts are not turned on yet. Please try again later.',
    'auth/email-already-in-use': 'This email already has an account. Log in instead.',
    'auth/invalid-credential': 'Email or password is wrong.',
    'auth/wrong-password': 'Email or password is wrong.',
    'auth/user-not-found': 'Email or password is wrong.',
    'auth/invalid-email': 'Email address is not valid.',
    'auth/weak-password': 'Password is too weak. Use at least 8 characters.',
    'auth/too-many-requests': 'Too many tries. Wait a little and try again.',
    'auth/network-request-failed': 'No internet connection. Try again.',
    'permission-denied': "You don't have permission to do that.",
    unavailable: 'No internet connection. Try again.',
  };
  if (!known[error?.code]) console.error(error);
  return known[error?.code] ?? 'Something went wrong. Please try again.';
}

// ---------- listening ----------
// Each watch function calls back with fresh data whenever it changes, and returns a stop function.
const fail = (error) => console.error(error);
export const watchAuth = (callback) => onAuthStateChanged(auth, callback);
export const watchCourses = (callback) => onSnapshot(collection(db, 'courses'), (s) => callback(rows(s)), fail);
export const watchCategories = (callback) => onSnapshot(collection(db, 'categories'), (s) => callback(rows(s)), fail);
export const watchUser = (uid, callback) =>
  onSnapshot(users(uid), (s) => callback(s.exists() ? { id: s.id, ...s.data() } : null), fail);
export const watchStudents = (callback) =>
  onSnapshot(query(collection(db, 'users'), where('role', '==', 'student')), (s) => callback(rows(s)), fail);
// One student's own requests, payments or events.
export const watchMine = (name, uid, callback) =>
  onSnapshot(query(collection(db, name), where('studentId', '==', uid)), (s) => callback(rows(s)), fail);
// Admin: everything in a collection. Events are many, so only the newest 60.
export const watchAll = (name, callback) =>
  onSnapshot(
    name === 'events' ? query(collection(db, name), orderBy('createdAt', 'desc'), limit(60)) : collection(db, name),
    (s) => callback(rows(s)),
    fail,
  );

// ---------- accounts ----------
export async function register({ name, email, password, phone, address }) {
  const { user } = await createUserWithEmailAndPassword(auth, email, password);
  await setDoc(users(user.uid), {
    name, email: user.email, phone, address, nic: '', role: 'student',
    access: [], progress: {}, position: {}, createdAt: now(),
  });
  await setDoc(newDoc('events'), { type: 'signup', studentId: user.uid, studentName: name, createdAt: now() });
}
export const login = (email, password) => signInWithEmailAndPassword(auth, email, password);
export const logout = () => signOut(auth);
export const resetPassword = (email) => sendPasswordResetEmail(auth, email);
export const updateProfile = (uid, { name, phone, address, nic }) => updateDoc(users(uid), { name, phone, address, nic });

// Admin: make an account for a student. They get an email to choose their own password.
export async function addStudent({ name, email, phone, address, access }, courses) {
  const helper = getHelperAuth();
  const { user } = await createUserWithEmailAndPassword(helper, email, `${crypto.randomUUID()}Aa1!`);
  await signOut(helper);
  const batch = writeBatch(db);
  batch.set(users(user.uid), {
    name, email: user.email, phone, address, nic: '', role: 'student',
    access, progress: {}, position: {}, createdAt: now(),
  });
  const student = { id: user.uid, name, access: [] };
  access.forEach((id) => grant(batch, student, courses.find((c) => c.id === id), 'access', false));
  await batch.commit();
  prepareCopies(user.uid, access);
  await sendPasswordResetEmail(auth, email);
}

// ---------- course access ----------
// Adds the writes that open one course for a student to a batch.
function grant(batch, student, target, type, updateUser = true) {
  if (!target) return;
  if (updateUser) batch.update(users(student.id), { access: arrayUnion(target.id) });
  batch.update(course(target.id), { enrolled: increment(1) });
  batch.set(newDoc('events'), { type, studentId: student.id, studentName: student.name, courseId: target.id, courseTitle: target.title, createdAt: now() });
}
function note(batch, student, courseId, courseTitle, type) {
  batch.set(newDoc('events'), { type, studentId: student.id, studentName: student.name, courseId, courseTitle, createdAt: now() });
}

// Admin: replace the list of courses a student can open.
export async function setAccess(student, ids, courses) {
  const exists = (id) => courses.some((c) => c.id === id);
  const added = ids.filter((id) => !student.access.includes(id));
  const removed = student.access.filter((id) => !ids.includes(id) && exists(id));
  const batch = writeBatch(db);
  batch.update(users(student.id), { access: ids });
  added.forEach((id) => grant(batch, student, courses.find((c) => c.id === id), 'access', false));
  removed.forEach((id) => batch.update(course(id), { enrolled: increment(-1) }));
  await batch.commit();
  prepareCopies(student.id, added);
}

// Student: ask for a course. The address and NIC are also saved on their profile.
export async function requestAccess(student, target, { name, address, email, nic }) {
  const batch = writeBatch(db);
  batch.set(newDoc('requests'), {
    studentId: student.id, courseId: target.id, courseTitle: target.title,
    name, address, email, nic, status: 'pending', createdAt: now(),
  });
  batch.update(users(student.id), { address, nic });
  note(batch, student, target.id, target.title, 'request');
  await batch.commit();
}

// Admin: answer a request. Giving access opens the course straight away.
export async function reviewRequest(request, approve, student, target) {
  const batch = writeBatch(db);
  batch.update(doc(db, 'requests', request.id), { status: approve ? 'approved' : 'declined', reviewedAt: now() });
  if (approve && target && !student.access.includes(target.id)) grant(batch, student, target, 'access');
  if (!approve) note(batch, student, request.courseId, request.courseTitle, 'declined');
  await batch.commit();
  if (approve && target) prepareCopies(student.id, [target.id]);
}

// Student: upload a payment slip to Cloudinary, then send it to the admin.
export async function submitPayment(student, target, { file, amount, reference, onProgress }) {
  const slip = await uploadFile(file, { kind: 'slip', folder: 'slips', onProgress });
  const batch = writeBatch(db);
  batch.set(newDoc('payments'), {
    studentId: student.id, studentName: student.name, courseId: target.id, courseTitle: target.title,
    slip: { url: slip.url, name: slip.name, type: slip.type }, amount, reference, status: 'pending', createdAt: now(),
  });
  note(batch, student, target.id, target.title, 'payment');
  await batch.commit();
}

// Admin: approve a slip (opens the course) or reject it.
export async function reviewPayment(payment, approve, student, target) {
  const batch = writeBatch(db);
  batch.update(doc(db, 'payments', payment.id), { status: approve ? 'approved' : 'rejected', reviewedAt: now() });
  if (approve && target && !student.access.includes(target.id)) grant(batch, student, target, 'approved');
  else note(batch, student, payment.courseId, payment.courseTitle, approve ? 'approved' : 'rejected');
  await batch.commit();
  if (approve && target) prepareCopies(student.id, [target.id]);
}

// Admin: as soon as a student gets courses, Cloudinary starts making their copies with their
// details burned in, so the video is ready when they open it. Failures stay quiet: the copy is
// then made when the student first watches.
function prepareCopies(studentId, courseIds) {
  if (!courseIds?.length) return;
  workerApi('/api/prepare', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ student: studentId, courses: courseIds }) })
    .catch((error) => console.warn('prepare', error));
}

// ---------- courses ----------
// Admin: add a course, or edit one when `id` is given. Files are optional when editing.
// onProgress(part, percent) reports the upload, part being 'thumb' or 'video'.
export async function saveCourse({ id, fields, thumbFile, videoFile, onProgress }) {
  const ref = id ? course(id) : newDoc('courses');
  const data = { ...fields };
  // When a file is replaced, the old one is deleted from Cloudinary after the new one is saved.
  const old = {
    video: id && videoFile ? (await getDoc(doc(db, 'courseVideos', id))).data()?.publicId : null,
    thumb: id && thumbFile ? (await getDoc(ref)).data()?.thumb : null,
  };
  if (thumbFile) {
    const up = await uploadFile(thumbFile, { kind: 'image', folder: 'thumbnails', onProgress: (p) => onProgress?.('thumb', p) });
    data.thumb = up.url;
  }
  const video = !!videoFile;
  if (video) {
    // Cloudinary takes files of up to 100 MB, so a bigger video goes up in pieces (cut without
    // re-encoding, one at a time). The first piece has the video's own name and the others
    // name_s1, name_s2 ..., so deleting by the name removes them all.
    const name = newMediaId();
    const pieces = [];
    let duration = 0;
    for await (const piece of videoPieces(videoFile, { onProgress: (p) => onProgress?.('compress', p) })) {
      const share = (p) => (piece.seconds ? (piece.start + ((piece.end - piece.start) * p) / 100) / piece.seconds : p / 100);
      const up = await uploadFile(piece.file, {
        kind: 'video',
        folder: 'videos',
        publicId: pieces.length ? `${name}_s${pieces.length}` : name,
        onProgress: (p) => onProgress?.('video', Math.min(99, Math.round(share(p) * 100))),
      });
      pieces.push({ publicId: up.publicId, start: piece.start, url: up.url });
      duration = piece.start + (Number(up.duration) || 0);
    }
    onProgress?.('video', 100);
    await setDoc(doc(db, 'courseVideos', ref.id), {
      url: pieces[0].url,
      publicId: pieces[0].publicId,
      type: 'upload',
      ...(duration > 0 && { duration }),
      ...(pieces.length > 1 && { pieces: pieces.map(({ publicId, start }) => ({ publicId, start })) }),
    });
    data.hasVideo = true;
    data.videoAt = Date.now(); // tells browsers that remember the old video's link to ask again
  }
  if (id) await updateDoc(ref, data);
  else await setDoc(ref, { ...data, hasVideo: !!videoFile, enrolled: 0, createdAt: now() });
  if (old.video || old.thumb) {
    deleteMedia({ videos: [old.video], images: [old.thumb] }).catch((error) => console.error('delete old files', error));
  }
  // Make the new video private, so it can only be watched with the student's details burned in.
  if (video) {
    try {
      await protectVideo(ref.id, (p) => onProgress?.('protect', p));
    } catch (error) {
      console.error('protect', error);
      throw new UploadError('The course was saved, but its video is not protected yet. Go to Settings and press Protect videos.');
    }
  }
  return ref.id;
}

// Asks the site's Worker (worker/index.js) with the signed-in user's Firebase token.
async function workerApi(path, options = {}) {
  const token = await auth.currentUser?.getIdToken();
  if (!token) throw new Error('not signed in');
  const response = await fetch(path, { ...options, headers: { ...options.headers, authorization: `Bearer ${token}` } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(data.error ?? `HTTP ${response.status}`), { status: response.status });
  return data;
}

// Admin: what Cloudinary says to one course's video, for finding setup problems.
export const diagnoseVideo = (courseId) => workerApi(`/api/diagnose?course=${encodeURIComponent(courseId)}`);

// Admin: makes one course's video private on Cloudinary (the old public link stops working) and
// cuts it into 90-second parts, so the burned-in details move every 3 seconds. A few parts are
// cut per call, so it calls again until done. onProgress gets 0-100.
export async function protectVideo(courseId, onProgress) {
  let changed = false;
  // A failed call is tried again a few times: work already done is kept (partsDone), so a
  // short break in the internet or a busy Cloudinary does not stop the whole video.
  const call = async () => {
    for (let attempt = 1; ; attempt += 1) {
      try {
        return await workerApi('/api/protect-video', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ course: courseId }) });
      } catch (error) {
        const lasting = error.status && error.status < 500; // not signed in, not admin, no video
        if (lasting || attempt >= 4) throw error;
        console.warn('protect: trying again', error.message);
        await new Promise((done) => setTimeout(done, 5000 * attempt));
      }
    }
  };
  for (let calls = 0; calls < 500; calls += 1) {
    const answer = await call();
    changed ||= answer.changed;
    if (answer.parts) onProgress?.(Math.round((answer.partsDone / answer.parts) * 100));
    if (answer.done !== false) return { ...answer, changed };
  }
  throw new Error('Cutting the video took too long');
}

// While a student watches part k, the next parts are made (fire and forget).
export function makeAhead(id, part) {
  workerApi(`/api/video?course=${encodeURIComponent(id)}&ahead=${part}`).catch(() => {});
}

// Deletes a course and, for good, its files in Cloudinary: the video, its parts, every student's
// copy and the picture, so the space comes back.
// The files go first: if Cloudinary cannot remove them, the course stays, so the admin can try
// again (deleting the course first would leave its files, and every student's copy, on
// Cloudinary for good, with nothing pointing to them).
export async function deleteCourse(id) {
  const [video, info] = await Promise.all([getDoc(doc(db, 'courseVideos', id)), getDoc(course(id))]);
  try {
    await deleteMedia({ videos: [video.data()?.publicId], images: [info.data()?.thumb] });
  } catch (error) {
    console.error('delete files', error);
    throw new UploadError('The files of this course could not be removed from Cloudinary, so the course was not deleted. Try again.');
  }
  await deleteDoc(doc(db, 'courseVideos', id));
  await deleteDoc(course(id));
}

// Admin: deletes files from Cloudinary for good (only the site's own).
function deleteMedia({ videos = [], images = [] }) {
  const body = { videos: videos.filter(Boolean), images: images.filter(Boolean) };
  if (!body.videos.length && !body.images.length) return Promise.resolve({ deleted: 0 });
  return workerApi('/api/delete-media', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
}

// The viewer's own copy of the video, with their details burned into the picture:
// { url, ready } or, for a video cut into parts, { playlist, ready } (an HLS playlist).
// ready is false while Cloudinary is still making it. null if there is no video.
// Throws an error with status 403 for students without access.
// single: the one-file copy, for browsers that cannot play the playlist.
export async function getVideo(id, { single = false } = {}) {
  try {
    return await workerApi(`/api/video?course=${encodeURIComponent(id)}${single ? '&single=1' : ''}`);
  } catch (error) {
    if (error.status === 404) return null;
    throw error;
  }
}

// ---------- categories ----------
// The admin's list of course categories. names: [{ name, nameSi }].
export async function addCategories(names) {
  const batch = writeBatch(db);
  names.forEach(({ name, nameSi = '' }) => batch.set(newDoc('categories'), { name, nameSi, image: '', createdAt: now() }));
  await batch.commit();
}
// One new category with its picture (uploaded first, so a failed upload adds nothing).
export async function addCategory({ name, nameSi = '', imageFile, onProgress }) {
  const ref = newDoc('categories');
  const image = imageFile ? (await uploadFile(imageFile, { kind: 'image', folder: 'categories', onProgress })).url : '';
  await setDoc(ref, { name, nameSi, image, createdAt: now() });
}
export async function setCategoryImage(id, file) {
  const up = await uploadFile(file, { kind: 'image', folder: 'categories' });
  await updateDoc(doc(db, 'categories', id), { image: up.url });
}
export const updateCategory = (id, fields) => updateDoc(doc(db, 'categories', id), fields);
// Renames a category and moves its courses (courseIds) to the new name in one go.
export async function renameCategory(id, name, courseIds) {
  const batch = writeBatch(db);
  batch.update(doc(db, 'categories', id), { name });
  courseIds.forEach((courseId) => batch.update(doc(db, 'courses', courseId), { category: name }));
  await batch.commit();
}
export const deleteCategory = (id) => deleteDoc(doc(db, 'categories', id));

// ---------- watching ----------
// Saves how far a student got. Marks the course complete the first time it reaches 100%.
export async function saveProgress(student, target, percent, seconds) {
  const was = student.progress?.[target.id] ?? 0;
  const best = Math.max(was, percent);
  await updateDoc(users(student.id), { [`progress.${target.id}`]: best, [`position.${target.id}`]: Math.floor(seconds) });
  if (best === 100 && was < 100) {
    await setDoc(newDoc('events'), { type: 'complete', studentId: student.id, studentName: student.name, courseId: target.id, courseTitle: target.title, createdAt: now() });
  }
}

// Counts one video view for today (shown on the admin chart).
export const countView = () => setDoc(doc(db, 'dailyStats', today()), { views: increment(1) }, { merge: true });

// ---------- contact ----------
export const sendMessage = ({ name, email, subject, message }) =>
  setDoc(newDoc('messages'), { name, email, subject, message, createdAt: now() });
