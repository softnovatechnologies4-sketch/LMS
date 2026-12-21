// Cloudflare Worker for the site. It serves the built pages (dist/) and three small APIs:
//
//   GET  /api/video?course=<id>       a video link with the student's name, phone, email and
//                                     address burned into the picture, so a downloaded copy
//                                     (IDM and the like) still shows who it belongs to.
//   POST /api/protect-video {course}  admin only: makes a video private on Cloudinary, so it
//                                     can only be watched through the signed links above.
//   POST /api/prepare {student, courses}  admin only: starts making a student's copies as soon
//                                     as they get access, so they need not wait when they watch.
//
// Who may watch is decided by Firestore itself: the Worker reads with the visitor's own
// Firebase sign-in, so firestore.rules apply exactly as in the browser.
//
// Settings (Cloudflare -> Workers -> lms -> Settings -> Variables and Secrets):
//   CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET  secrets, from Cloudinary -> Settings -> API Keys.
//   CLOUDINARY_CLOUD_NAME, FIREBASE_PROJECT_ID set in wrangler.jsonc

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (!pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    try {
      if (pathname === '/api/video' && request.method === 'GET') return json(await videoLink(request, env));
      if (pathname === '/api/protect-video' && request.method === 'POST') return json(await protectVideo(request, env));
      if (pathname === '/api/prepare' && request.method === 'POST') return json(await prepare(request, env));
      if (pathname === '/api/diagnose' && request.method === 'GET') return json(await diagnose(request, env));
      throw new HttpError(404, 'Not found');
    } catch (error) {
      if (error instanceof HttpError) return json({ error: error.message }, error.status);
      console.error(error);
      return json({ error: 'Something went wrong' }, 500);
    }
  },
};

// ---------- the student's video link ----------

async function videoLink(request, env) {
  needSettings(env);
  const { token, uid } = signIn(request, env);
  const id = courseId(new URL(request.url).searchParams.get('course'));
  const me = await readDoc(env, token, `users/${uid}`);
  if (!me) throw new HttpError(403, 'No account');
  // Only readable by admins and students whose access list has this course (firestore.rules).
  const video = await readDoc(env, token, `courseVideos/${id}`);
  if (!video?.publicId) throw new HttpError(404, 'No video');

  const { url, type, transformation } = await copyFor(env, me, video);
  // Cloudinary makes each student's copy the first time it is asked for. Long videos are made
  // in the background; the player asks again until it is ready.
  const head = await fetch(url, { method: 'HEAD' });
  if (head.ok) return { url, ready: true };
  // Why it is not ready, for the admin's screen: Cloudinary's status and its error text.
  let reason = `Cloudinary ${head.status} ${head.headers.get('x-cld-error') ?? ''}`.trim();
  const notReady = () => {
    console.log('not ready', id, reason);
    return { url: null, ready: false, ...(me.role === 'admin' ? { reason } : {}) };
  };
  if (head.status === 423) return notReady(); // still being made

  if (head.status === 401) {
    // Is it our key, or how the watermark is written? A signed link with no watermark tells.
    const plain = await signedLink(env, type, `${video.publicId}.mp4`);
    const plainHead = await fetch(plain, { method: 'HEAD' });
    if (plainHead.status === 401) {
      reason += ' | KEY: Cloudinary refuses links signed with this API secret. In Cloudflare, use the Root (first) API key and its secret from Cloudinary -> Settings -> API Keys';
    } else {
      // The key is fine, so try the watermark written the way Cloudinary's own SDK writes it.
      const sdkStyle = transformation.replace(/\$\(w\)/g, '%24%28w%29');
      const other = await signedLink(env, type, `${sdkStyle}/${video.publicId}.mp4`);
      const otherHead = await fetch(other, { method: 'HEAD' });
      if (otherHead.ok) return { url: other, ready: true };
      reason += ` | plain link ${plainHead.status}, SDK-style ${otherHead.status} ${otherHead.headers.get('x-cld-error') ?? ''}`;
      if (otherHead.status === 423) return notReady();
    }
  }

  // Otherwise Cloudinary makes the copy now and hands back its own signed link, so the link
  // works even where our own signature is refused. The video is looked for under both types,
  // in case Firestore and Cloudinary disagree about whether it is protected.
  for (const kind of [type, type === 'upload' ? 'authenticated' : 'upload']) {
    try {
      const made = await cloudinaryApi(env, 'explicit', { public_id: video.publicId, type: kind, eager: `${transformation}/mp4` });
      const link = made.eager?.[0]?.secure_url;
      if (!link) {
        // Long videos are made in the background; the answer then has no link yet.
        reason += ` | copy ${made.eager?.[0]?.status ?? 'being made'}`;
        return notReady();
      }
      const check = await fetch(link, { method: 'HEAD' });
      if (check.ok) return { url: link, ready: true };
      reason += ` | their link ${check.status} ${check.headers.get('x-cld-error') ?? ''}`;
      return notReady();
    } catch (error) {
      reason += ` | ${kind}: ${error.message}`;
      if (/not found/i.test(error.message)) continue; // try the other type
      // Too long to make while the student waits: make it in the background instead.
      await cloudinaryApi(env, 'explicit', { public_id: video.publicId, type: kind, eager: `${transformation}/mp4`, eager_async: 'true' }).catch((again) => {
        reason += ` | background: ${again.message}`;
      });
      return notReady();
    }
  }
  return notReady();
}

// The signed link to one person's copy of a video.
async function copyFor(env, person, video) {
  const type = video.type === 'authenticated' ? 'authenticated' : 'upload';
  const transformation = watermark(person);
  const url = await signedLink(env, type, `${transformation}/${video.publicId}.mp4`);
  return { url, type, transformation };
}

const signedLink = async (env, type, path) =>
  `https://res.cloudinary.com/${env.CLOUDINARY_CLOUD_NAME}/video/${type}/${await deliverySignature(path, env.CLOUDINARY_API_SECRET)}/${path}`;

// Admin: asks Cloudinary to make a student's copies in the background (at most 20 courses).
async function prepare(request, env) {
  needSettings(env);
  const { token, uid } = signIn(request, env);
  const body = await request.json().catch(() => ({}));
  const me = await readDoc(env, token, `users/${uid}`);
  if (me?.role !== 'admin') throw new HttpError(403, 'Admins only');
  const studentId = courseId(body.student);
  const ids = (Array.isArray(body.courses) ? body.courses : []).slice(0, 20).map(courseId);
  const student = await readDoc(env, token, `users/${studentId}`);
  if (!student) throw new HttpError(404, 'No student');
  const results = await Promise.all(
    ids.map(async (id) => {
      const video = await readDoc(env, token, `courseVideos/${id}`).catch(() => null);
      if (!video?.publicId) return { course: id, started: false };
      const { type, transformation } = await copyFor(env, student, video);
      try {
        await cloudinaryApi(env, 'explicit', { public_id: video.publicId, type, eager: `${transformation}/mp4`, eager_async: 'true' });
        return { course: id, started: true };
      } catch (error) {
        console.error('prepare failed', id, error.message);
        return { course: id, started: false, error: error.message };
      }
    }),
  );
  return { results };
}

// How many places the mark visits. Each layer adds about 130 characters to the link, and
// Cloudinary refuses links much over 4,000 characters, so 30 is the most that fits safely.
const STOPS = 30;

// The burned-in mark: name, phone, email and address in a half see-through box that jumps to
// a new place 30 times over the video (every 2 minutes in an hour-long lesson, every 20 seconds
// in a 10-minute one). Cloudinary cannot animate, so each place is its own layer shown for one
// thirtieth of the video (so_/eo_ in percent). The text is set once, in the variable $w.
// The box's width is set as a share of the video's width from its longest line, so the letters
// are the same size at 360p and at 720p, for short and long details alike.
export function watermark(person) {
  const clean = (value, max) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
  const name = clean(person.name, 35);
  const phone = clean(person.phone, 20);
  const lines = [[name, phone].filter(Boolean).join(' · '), clean(person.email, 45), clean(person.address, 45)].filter(Boolean);
  const text = cloudinaryText((lines.join('\n') || 'Everything Practically').replace(/!/g, '.'));
  const longest = Math.max(...lines.map((line) => line.length), 20);
  const width = Math.min(0.55, Math.max(0.22, longest * 0.0095)); // about 22 px letters at 1280 wide
  const room = 0.94 - width; // so the box never runs off the right edge
  const layers = [];
  for (let i = 0; i < STOPS; i++) {
    // Steps of 7 through a 6 x 5 grid, so each place is far from the one before it.
    const cell = (i * 7) % STOPS;
    const x = (0.03 + ((cell % 6) / 5) * room).toFixed(2);
    const y = (0.04 + Math.floor(cell / 6) * 0.165).toFixed(2); // 0.04 .. 0.70 of the height
    const from = +((i * 100) / STOPS).toFixed(1);
    const to = +(((i + 1) * 100) / STOPS).toFixed(1);
    layers.push(`l_text:Arial_60_bold:$(w),co_white,b_rgb:00000059,o_60,w_${width.toFixed(2)},fl_relative/fl_layer_apply,g_north_west,x_${x},y_${y},so_${from}p,eo_${to}p`);
  }
  return [`$w_!${text}!`, ...layers].join('/');
}

// Text inside a Cloudinary URL: escaped once, and commas and slashes twice (Cloudinary's rule).
export function cloudinaryText(text) {
  return encodeURIComponent(text)
    .replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)
    .replace(/%2C/g, '%252C')
    .replace(/%2F/g, '%252F');
}

// The "s--xxxxxxxx--" part of a signed delivery link.
// Cloudinary decodes the text of a variable ($w_!...!) once before it checks the signature,
// so the signature is made over that decoded text. Text in a layer is signed as written.
export async function deliverySignature(path, secret) {
  const signed = path.replace(/(\$\w+_!)([^!]*)(!)/g, (_, start, text, end) => start + decodeURIComponent(text) + end);
  const hash = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(signed + secret));
  const base64 = btoa(String.fromCharCode(...new Uint8Array(hash))).replace(/\+/g, '-').replace(/\//g, '_');
  return `s--${base64.slice(0, 8)}--`;
}

// ---------- the admin's "Check video setup" button ----------

// Tries one course's video in several ways and reports what Cloudinary says to each, so a
// failing setup shows where it breaks: the key, the asset's type, or the watermark itself.
// Never returns the secret or a working link.
async function diagnose(request, env) {
  needSettings(env);
  const { token, uid } = signIn(request, env);
  const me = await readDoc(env, token, `users/${uid}`);
  if (me?.role !== 'admin') throw new HttpError(403, 'Admins only');
  const id = courseId(new URL(request.url).searchParams.get('course'));
  const video = await readDoc(env, token, `courseVideos/${id}`);
  if (!video?.publicId) throw new HttpError(404, 'No video');

  const report = { publicId: video.publicId, typeInFirestore: video.type ?? '(none)', keyEnds: String(env.CLOUDINARY_API_KEY).slice(-4) };
  // Does the key and secret pair work, and under which type does the video live?
  const basic = `Basic ${btoa(`${env.CLOUDINARY_API_KEY}:${env.CLOUDINARY_API_SECRET}`)}`;
  for (const type of ['upload', 'authenticated']) {
    const response = await fetch(`https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/resources/video/${type}/${video.publicId}`, { headers: { authorization: basic } });
    report[`adminApi_${type}`] = response.status; // 200 = lives here, 404 = not here, 401 = key/secret wrong
  }
  const type = report.adminApi_authenticated === 200 ? 'authenticated' : 'upload';
  report.typeUsedForTests = type;
  const tryPath = async (path) => {
    const url = `https://res.cloudinary.com/${env.CLOUDINARY_CLOUD_NAME}/video/${type}/${await deliverySignature(path, env.CLOUDINARY_API_SECRET)}/${path}`;
    const response = await fetch(url, { method: 'HEAD' });
    return `${response.status} ${response.headers.get('x-cld-error') ?? ''}`.trim();
  };
  report.signedNoTransformation = await tryPath(`${video.publicId}.mp4`);
  report.signedSimpleText = await tryPath(`l_text:Arial_40:test/fl_layer_apply/${video.publicId}.mp4`);
  report.signedVariableText = await tryPath(`$w_!test!/l_text:Arial_40:$(w)/fl_layer_apply/${video.publicId}.mp4`);
  report.signedFullWatermark = await tryPath(`${watermark(me)}/${video.publicId}.mp4`);
  console.log('diagnose', JSON.stringify(report));
  return report;
}

// ---------- the admin's "protect" button ----------

async function protectVideo(request, env) {
  needSettings(env);
  const { token, uid } = signIn(request, env);
  const body = await request.json().catch(() => ({}));
  const id = courseId(body.course);
  const me = await readDoc(env, token, `users/${uid}`);
  if (me?.role !== 'admin') throw new HttpError(403, 'Admins only');
  const video = await readDoc(env, token, `courseVideos/${id}`);
  if (!video?.publicId) throw new HttpError(404, 'No video');
  if (video.type === 'authenticated') return { protected: true, changed: false };

  // Same name, but private: the old public link stops working.
  await cloudinaryApi(env, 'rename', {
    from_public_id: video.publicId,
    to_public_id: video.publicId,
    type: 'upload',
    to_type: 'authenticated',
    invalidate: 'true',
  });
  await writeFields(env, token, `courseVideos/${id}`, { type: 'authenticated', url: '' });
  return { protected: true, changed: true };
}

// ---------- helpers ----------

// Names only (never values) of the settings the Worker cannot see, so the admin knows what to add.
function needSettings(env) {
  const names = ['CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET', 'CLOUDINARY_CLOUD_NAME', 'FIREBASE_PROJECT_ID'];
  const missing = names.filter((name) => !String(env[name] ?? '').trim());
  if (missing.length) throw new HttpError(503, `Video protection is not set up yet. Missing: ${missing.join(', ')}`);
}

const courseId = (value) => {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(value)) throw new HttpError(400, 'Bad course');
  return value;
};

// The Firebase sign-in from the Authorization header. Its signature is checked by Firestore on
// every read below, so a forged token gets nowhere; here we only take the user id from it.
function signIn(request, env) {
  const token = (request.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  const part = token.split('.')[1];
  if (!part) throw new HttpError(401, 'Not signed in');
  let claims;
  try {
    claims = JSON.parse(atob(part.replace(/-/g, '+').replace(/_/g, '/')));
  } catch {
    throw new HttpError(401, 'Not signed in');
  }
  const fresh = claims.exp * 1000 > Date.now();
  if (!fresh || claims.aud !== env.FIREBASE_PROJECT_ID || !claims.sub) throw new HttpError(401, 'Not signed in');
  return { token, uid: claims.sub };
}

const docUrl = (env, path) => `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/${path}`;

async function readDoc(env, token, path) {
  const response = await fetch(docUrl(env, path), { headers: { authorization: `Bearer ${token}` } });
  if (response.status === 404) return null;
  if (response.status === 401 || response.status === 403) throw new HttpError(403, 'No access');
  if (!response.ok) throw new Error(`Firestore ${response.status}`);
  return fromFields((await response.json()).fields ?? {});
}

async function writeFields(env, token, path, fields) {
  const mask = Object.keys(fields).map((k) => `updateMask.fieldPaths=${k}`).join('&');
  const response = await fetch(`${docUrl(env, path)}?${mask}`, {
    method: 'PATCH',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ fields: Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, { stringValue: v }])) }),
  });
  if (!response.ok) throw new Error(`Firestore write ${response.status}`);
}

function fromValue(v) {
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('timestampValue' in v) return v.timestampValue;
  if ('arrayValue' in v) return (v.arrayValue.values ?? []).map(fromValue);
  if ('mapValue' in v) return fromFields(v.mapValue.fields ?? {});
  return null;
}
const fromFields = (fields) => Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, fromValue(v)]));

// A signed call to Cloudinary's upload API (rename, explicit).
async function cloudinaryApi(env, action, params) {
  const all = { ...params, timestamp: String(Math.floor(Date.now() / 1000)) };
  const toSign = Object.keys(all).sort().map((k) => `${k}=${all[k]}`).join('&');
  const hash = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(toSign + env.CLOUDINARY_API_SECRET));
  const signature = [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
  const form = new FormData();
  Object.entries({ ...all, api_key: env.CLOUDINARY_API_KEY, signature }).forEach(([k, v]) => form.append(k, v));
  const response = await fetch(`https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/video/${action}`, { method: 'POST', body: form });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`Cloudinary ${action} ${response.status}: ${data.error?.message ?? ''}`);
  return data;
}
