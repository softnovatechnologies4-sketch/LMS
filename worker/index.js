// Cloudflare Worker for the site. It serves the built pages (dist/) and three small APIs:
//
//   GET  /api/video?course=<id>       a video link with the student's name, phone, email and
//                                     address burned into the picture, so a downloaded copy
//                                     (IDM and the like) still shows who it belongs to.
//   POST /api/protect-video {course}  admin only: makes a video private on Cloudinary and cuts it
//                                     into 90-second parts, so the burned-in details can move
//                                     every 3 seconds in a video of any length. A few parts are
//                                     cut per call: the site calls again until it says done.
//   POST /api/delete-media {videos, images}  admin only: deletes a removed course's files from
//                                     Cloudinary for good (the video, its parts and every
//                                     student's copy, and the picture), so the space comes back.
//   POST /api/prepare {student, courses}  admin only: starts making a student's copies as soon
//                                     as they get access, so they need not wait when they watch.
//
// The above is for older videos on Cloudinary. Newer videos live in Cloudflare R2 and each
// student's copy is made in the admin's browser; see "videos in R2" below for those APIs
// (/api/media, /api/source, /api/upload/*).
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
      if (pathname === '/api/delete-media' && request.method === 'POST') return json(await deleteMedia(request, env));
      if (pathname === '/api/diagnose' && request.method === 'GET') return json(await diagnose(request, env));
      // Videos kept in Cloudflare R2 (see "videos in R2" below).
      if (pathname === '/api/media' && (request.method === 'GET' || request.method === 'HEAD')) return await media(request, env);
      if (pathname === '/api/source' && (request.method === 'GET' || request.method === 'HEAD')) return await source(request, env);
      if (pathname === '/api/upload/start' && request.method === 'POST') return json(await uploadStart(request, env));
      if (pathname === '/api/upload/part' && request.method === 'PUT') return json(await uploadPart(request, env));
      if (pathname === '/api/upload/finish' && request.method === 'POST') return json(await uploadFinish(request, env));
      if (pathname === '/api/upload/abort' && request.method === 'POST') return json(await uploadAbort(request, env));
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
  const { token, uid } = signIn(request, env);
  const id = courseId(new URL(request.url).searchParams.get('course'));
  const me = await readDoc(env, token, `users/${uid}`);
  if (!me) throw new HttpError(403, 'No account');
  // Only readable by admins and students whose access list has this course (firestore.rules).
  const video = await readDoc(env, token, `courseVideos/${id}`);
  if (video?.store === 'r2') return r2VideoLink(env, me, uid, id, video);
  needSettings(env);
  if (!video?.publicId) throw new HttpError(404, 'No video');
  const query = new URL(request.url).searchParams;
  // Videos cut into parts play as one stream (HLS). "single=1" asks for the one-file copy, for
  // the rare browser that cannot play the stream.
  if (video.parts > 0 && query.get('single') !== '1') return partsLink(env, me, video, query.get('ahead'));
  // A video plays only once it is cut into parts (Protect videos, which the site runs right
  // after an upload). A whole-video copy per student costs far more Cloudinary credits, so none
  // is made for a video that is not cut yet.
  // A video uploaded in pieces has no one file to copy, so it plays only as the stream.
  if (!(video.parts > 0) || piecesOf(video).length > 1) {
    return { url: null, ready: false, ...(me.role === 'admin' ? { reason: 'This video is not cut into parts yet. Press Protect videos in Settings.' } : {}) };
  }

  const { url, type, transformation } = await copyFor(env, me, video);
  // Cloudinary makes each student's copy the first time it is asked for. Long videos are made
  // in the background; the player asks again until it is ready.
  const head = await fetch(url, { method: 'HEAD' });
  if (finished(head)) return { url, ready: true };
  // Why it is not ready, for the admin's screen: Cloudinary's status and its error text.
  let reason = `Cloudinary ${head.status} ${head.headers.get('x-cld-error') ?? ''}`.trim();
  const notReady = () => {
    console.log('not ready', id, reason);
    return { url: null, ready: false, ...(me.role === 'admin' ? { reason } : {}) };
  };
  if (head.status === 423) return notReady(); // still being made
  if (head.ok) {
    // Cloudinary would make the copy while it plays (wrong timeline, no seeking), so it is
    // made in the background now and the player asks again until it is finished.
    reason = 'copy being made';
    await cloudinaryApi(env, 'explicit', { public_id: video.publicId, type, eager: `${transformation}/mp4`, eager_async: 'true' }).catch((error) => {
      reason += ` | background: ${error.message}`;
    });
    return notReady();
  }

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
      if (finished(otherHead)) return { url: other, ready: true };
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
      if (finished(check)) return { url: link, ready: true };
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

// ---------- videos cut into parts ----------

// Each part is 90 seconds: 30 places x 3 seconds, which fits in one link.
const PART = 90;
const EVERY = 3;

const partCount = (duration) => Math.max(1, Math.ceil((duration - 0.5) / PART));
const partLength = (video, k) => (k < video.parts - 1 ? PART : Math.max(1, video.duration - PART * (video.parts - 1)));
// The uploaded files of a video: one, or for a video over 100 MB its pieces (the first has the
// video's own name). start: where the piece begins in the whole video, in seconds.
const piecesOf = (video) =>
  Array.isArray(video.pieces) && video.pieces.length
    ? video.pieces.map((p) => ({ publicId: String(p.publicId), start: Number(p.start) || 0 })).sort((a, b) => a.start - b.start)
    : [{ publicId: video.publicId, start: 0 }];

const partPath = (person, video, k) => `${watermark(person, partLength(video, k))}/${video.publicId}_p${k}.ts`;

// The student's stream: a playlist of their own copies of every part. Cloudinary makes a copy
// the first time it is asked for, so the first parts are made before the player starts and the
// next ones while it plays ("ahead" = the part now playing).
async function partsLink(env, me, video, ahead) {
  const make = (from, count) =>
    Promise.all(
      Array.from({ length: Math.max(0, Math.min(count, video.parts - from)) }, (_, j) =>
        cloudinaryApi(env, 'explicit', {
          public_id: `${video.publicId}_p${from + j}`,
          type: 'authenticated',
          eager: `${watermark(me, partLength(video, from + j))}/ts`,
          eager_async: 'true',
        }).catch((error) => console.error('make part', from + j, error.message)),
      ),
    );
  if (ahead != null) {
    const k = Math.max(0, Math.min(video.parts - 1, Number.parseInt(ahead, 10) || 0));
    await make(k + 1, 2);
    return { started: true };
  }

  const links = await Promise.all(Array.from({ length: video.parts }, (_, k) => signedLink(env, 'authenticated', partPath(me, video, k))));
  const head = await fetch(links[0], { method: 'HEAD' });
  if (!finished(head)) {
    // The first part is not made yet: make the first few in the background and wait for them.
    if (head.status !== 423) await make(0, 3);
    const reason = `parts: first part ${head.status} ${head.headers.get('x-cld-error') ?? ''}`.trim();
    return { url: null, ready: false, ...(me.role === 'admin' ? { reason } : {}) };
  }
  const lines = ['#EXTM3U', '#EXT-X-VERSION:3', '#EXT-X-PLAYLIST-TYPE:VOD', `#EXT-X-TARGETDURATION:${PART + 1}`, '#EXT-X-MEDIA-SEQUENCE:0'];
  links.forEach((link, k) => {
    // Each part starts its own clock, which the player is told about.
    if (k) lines.push('#EXT-X-DISCONTINUITY');
    lines.push(`#EXTINF:${partLength(video, k).toFixed(3)},`, link);
  });
  lines.push('#EXT-X-ENDLIST');
  return { ready: true, playlist: `${lines.join('\n')}\n`, duration: video.duration };
}

// A copy is finished when Cloudinary sends it whole: with its size and seeking allowed. Before
// that, Cloudinary makes it while it plays, and the player then has a wrong timeline and cannot
// skip ahead, so the student waits on "Preparing" instead.
const finished = (response) =>
  response.ok && /bytes/i.test(response.headers.get('accept-ranges') ?? '') && Number(response.headers.get('content-length')) > 0;

// The signed link to one person's copy of a video.
async function copyFor(env, person, video) {
  const type = video.type === 'authenticated' ? 'authenticated' : 'upload';
  // At most 720p (1280 on the long side), like the parts: Cloudinary charges half as much per
  // second for it as for 1080p. The mark is placed in shares of the picture, so it is unchanged.
  const transformation = `c_limit,w_1280,h_1280/${watermark(person)}`;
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
      // Copies of videos in R2 are made in the admin's browser (Admin -> Video copies).
      if (!video?.publicId || video.store === 'r2') return { course: id, started: false };
      if (video.parts > 0) {
        // The first part, so the video starts at once; the rest are made while it plays.
        try {
          await cloudinaryApi(env, 'explicit', { public_id: `${video.publicId}_p0`, type: 'authenticated', eager: `${watermark(student, partLength(video, 0))}/ts`, eager_async: 'true' });
          return { course: id, started: true };
        } catch (error) {
          return { course: id, started: false, error: error.message };
        }
      }
      // Not cut into parts yet: nothing is made (a whole-video copy costs too many credits).
      return { course: id, started: false, error: 'not cut into parts yet' };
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
//
// For a part of a cut video, `seconds` is its length: the mark then moves every 3 seconds, and
// the last place stays until the part ends.
export function watermark(person, seconds) {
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
    let when;
    if (seconds) {
      const last = Math.min(STOPS, Math.max(1, Math.ceil(seconds / EVERY))) - 1;
      if (i > last) break;
      when = i === last ? `so_${i * EVERY}` : `so_${i * EVERY},eo_${(i + 1) * EVERY}`;
    } else {
      when = `so_${+((i * 100) / STOPS).toFixed(1)}p,eo_${+(((i + 1) * 100) / STOPS).toFixed(1)}p`;
    }
    layers.push(`l_text:Arial_60_bold:$(w),co_white,b_rgb:00000059,o_60,w_${width.toFixed(2)},fl_relative/fl_layer_apply,g_north_west,x_${x},y_${y},${when}`);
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

// Makes one uploaded file private (same name); fine if an earlier call already did.
const makePrivate = (env, piece) =>
  whenFree(() =>
    cloudinaryApi(env, 'rename', { from_public_id: piece.publicId, to_public_id: piece.publicId, type: 'upload', to_type: 'authenticated', invalidate: 'true' }),
  ).catch((error) => {
    if (!/not found/i.test(error.message)) throw error;
  });

// Cloudinary says "busy" (420 while it still works on the video, 423, 5xx) for a while after
// an upload or while copies are made: wait and try again, up to about 40 seconds.
async function whenFree(call) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await call();
    } catch (error) {
      const busy = /\b(420|423|429)\b|Cloudinary \w+ 5\d\d\b|timeout|parallel processing|fetch failed/i.test(error.message);
      if (!busy || attempt >= 5) throw error;
      await new Promise((done) => setTimeout(done, 4000 * attempt));
    }
  }
}

async function protectVideo(request, env) {
  try {
    return await cutVideo(request, env);
  } catch (error) {
    if (error instanceof HttpError) throw error;
    console.error('protect', error.message);
    // Only an admin gets here (cutVideo checks first), so Cloudinary's own words are shown.
    throw new HttpError(502, error.message);
  }
}

async function cutVideo(request, env) {
  const { token, uid } = signIn(request, env);
  const body = await request.json().catch(() => ({}));
  const id = courseId(body.course);
  const me = await readDoc(env, token, `users/${uid}`);
  if (me?.role !== 'admin') throw new HttpError(403, 'Admins only');
  const video = await readDoc(env, token, `courseVideos/${id}`);
  // A video in R2 is private from the start: there is nothing to do.
  if (video?.store === 'r2') return { protected: true, changed: false, done: true };
  needSettings(env);
  if (!video?.publicId) throw new HttpError(404, 'No video');
  // A video over 100 MB was uploaded in pieces, each starting at a multiple of 90 seconds.
  const pieces = piecesOf(video);
  let changed = false;
  if (video.type !== 'authenticated') {
    // Same names, but private: the old public links stop working. At most 15 per call: a
    // Worker on the free plan may make only 50 outside calls per request.
    const from = Math.max(0, Number(video.renamed) || 0);
    if (pieces.length - from > 15) {
      for (const piece of pieces.slice(from, from + 15)) await makePrivate(env, piece);
      await writeFields(env, token, `courseVideos/${id}`, { renamed: from + 15 });
      return { protected: false, changed: true, done: false, parts: pieces.length, partsDone: 0 };
    }
    for (const piece of pieces.slice(from)) await makePrivate(env, piece);
    await writeFields(env, token, `courseVideos/${id}`, { type: 'authenticated', url: '' });
    changed = true;
  }
  if (video.parts > 0) return { protected: true, changed, done: true, parts: video.parts, partsDone: video.parts };

  // Cut into 90-second parts, each its own private video, a few per call.
  let duration = video.duration;
  if (!(duration > 0)) {
    const basic = `Basic ${btoa(`${env.CLOUDINARY_API_KEY}:${env.CLOUDINARY_API_SECRET}`)}`;
    const last = pieces[pieces.length - 1];
    const response = await fetch(`https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/resources/video/authenticated/${last.publicId}?media_metadata=true`, { headers: { authorization: basic } });
    const info = await response.json().catch(() => ({}));
    duration = last.start + Number(info.duration ?? info.video_metadata?.duration);
    if (!(duration > 0)) throw new Error(`Cloudinary did not give the video's length (${response.status})`);
  }
  const parts = partCount(duration);
  let done = Math.max(0, Number(video.partsDone) || 0);
  const started = Date.now();
  while (done < parts && Date.now() - started < 20000) {
    // At most 720p (1280 on the long side, portrait too): smaller parts are cut and watermarked
    // faster, use fewer Cloudinary credits and play better on phones.
    // The piece this part is in, and where the part starts inside it.
    const piece = pieces.findLast((p) => p.start <= done * PART);
    const from = done * PART - piece.start;
    const path = `so_${from}${done < parts - 1 ? `,eo_${from + PART}` : ''}/c_limit,w_1280,h_1280/${piece.publicId}.mp4`;
    const file = await signedLink(env, 'authenticated', path);
    await whenFree(() =>
      cloudinaryApi(env, 'upload', {
        file,
        public_id: `${video.publicId}_p${done}`,
        type: 'authenticated',
        overwrite: 'true',
        invalidate: 'true',
      }),
    );
    done += 1;
  }
  if (done < parts) {
    await writeFields(env, token, `courseVideos/${id}`, { duration, partsDone: done });
    return { protected: true, changed, done: false, parts, partsDone: done };
  }
  await writeFields(env, token, `courseVideos/${id}`, { duration, partsDone: done, parts });
  // Browsers that remember the old one-file link ask again.
  await writeFields(env, token, `courses/${id}`, { videoAt: Date.now() });
  return { protected: true, changed: true, done: true, parts, partsDone: done };
}

// ---------- the admin deletes a course ----------

// Only the site's own files can be deleted: names inside its Cloudinary folder.
const ownName = (name) => typeof name === 'string' && /^everything-practically\/[A-Za-z0-9_\/-]{3,200}$/.test(name) && !name.includes('..');

// The name of a picture from its Cloudinary link, or null for any other link.
function imageName(env, url) {
  const match = /^https:\/\/res\.cloudinary\.com\/([^/]+)\/image\/upload\/(?:v\d+\/)?(.+?)(?:\.\w+)?$/.exec(String(url ?? ''));
  return match && match[1] === env.CLOUDINARY_CLOUD_NAME && ownName(match[2]) ? match[2] : null;
}

async function deleteMedia(request, env) {
  const { token, uid } = signIn(request, env);
  const me = await readDoc(env, token, `users/${uid}`);
  if (me?.role !== 'admin') throw new HttpError(403, 'Admins only');
  const body = await request.json().catch(() => ({}));
  // Files in R2 first: whole courses, single files (a replaced video) and students' copies.
  let deleted = await deleteFromR2(env, body);
  const videos = (Array.isArray(body.videos) ? body.videos : []).filter(ownName).slice(0, 10);
  const images = (Array.isArray(body.images) ? body.images : []).map((url) => imageName(env, url)).filter(Boolean).slice(0, 10);
  if (!videos.length && !images.length) return { deleted };
  needSettings(env);
  const basic = `Basic ${btoa(`${env.CLOUDINARY_API_KEY}:${env.CLOUDINARY_API_SECRET}`)}`;
  // Deleting a file also deletes everything Cloudinary made from it: every student's
  // watermarked copy. Cloudinary deletes at most 1000 files per call ("partial"), so it is
  // asked again until nothing is left.
  const remove = async (query) => {
    let count = 0;
    for (let round = 0; round < 5; round += 1) {
      const response = await fetch(`https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/resources/${query}&invalidate=true`, { method: 'DELETE', headers: { authorization: basic } });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(`Cloudinary delete ${response.status}: ${data.error?.message ?? ''}`);
      count += Object.keys(data.deleted ?? {}).filter((name) => data.deleted[name] === 'deleted').length;
      if (!data.partial) return count;
    }
    throw new Error('Cloudinary delete: too many files, try again');
  };
  for (const name of videos) {
    // The video itself, its parts (name_p0, name_p1 ...) and its pieces (name_s1 ...), public or
    // private. Not a bare "name" prefix: that would also take "name0", another course's video.
    for (const type of ['authenticated', 'upload']) {
      deleted += await remove(`video/${type}?public_ids[]=${encodeURIComponent(name)}`);
      for (const suffix of ['_p', '_s']) deleted += await remove(`video/${type}?prefix=${encodeURIComponent(name + suffix)}`);
    }
  }
  if (images.length) deleted += await remove(`image/upload?${images.map((name) => `public_ids[]=${encodeURIComponent(name)}`).join('&')}`);
  return { deleted };
}

// ---------- videos in R2 ----------
//
// Newer videos live in Cloudflare R2 (the VIDEOS bucket in wrangler.jsonc), not on Cloudinary:
//   originals/<course>/<media>             the video as the admin uploaded it (private)
//   copies/<course>/<student>/<media>.mp4  one student's copy, details burned in
// The copies are made in the admin's browser (src/lib/copies.js) and uploaded here. A student
// gets only a link to their own copy; the admin watches the original. <media> changes when the
// video is replaced, so an old copy is never shown for a new video.
// Links to a file are signed and last 6 hours, so the <video> element needs no sign-in header.

const LINK_HOURS = 6;
const UPLOAD_PART = 10 * 1024 * 1024; // the same as PART in src/lib/r2upload.js
const ORIGINAL_KEY = /^originals\/[A-Za-z0-9_-]{1,64}\/[a-z0-9]{16}$/;
const COPY_KEY = /^copies\/[A-Za-z0-9_-]{1,64}\/[A-Za-z0-9_-]{1,64}\/[a-z0-9]{16}\.mp4$/;
const newMedia = () => [...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, '0')).join('');

function bucket(env) {
  if (!env.VIDEOS) throw new HttpError(503, 'Video storage is not set up yet. Missing: the VIDEOS R2 bucket in wrangler.jsonc');
  return env.VIDEOS;
}

// The secret the links are signed with: MEDIA_SECRET, or else the Cloudinary secret, which the
// Worker already has (either one is known only to the Worker).
function linkSecret(env) {
  const secret = env.MEDIA_SECRET || env.CLOUDINARY_API_SECRET;
  if (!secret) throw new HttpError(503, 'Video protection is not set up yet. Missing: MEDIA_SECRET');
  return secret;
}

async function hmac(secret, text) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(text));
  return [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function mediaLink(env, key) {
  const expires = Math.floor(Date.now() / 1000) + LINK_HOURS * 3600;
  const signature = await hmac(linkSecret(env), `${key}\n${expires}`);
  return { url: `/api/media?k=${encodeURIComponent(key)}&e=${expires}&s=${signature}`, expires: expires * 1000 };
}

async function r2VideoLink(env, me, uid, id, video) {
  if (!ORIGINAL_KEY.test(String(video.key))) throw new HttpError(404, 'No video');
  // The admin watches the original, so they need no copy of their own.
  if (me.role === 'admin') return { ready: true, ...(await mediaLink(env, video.key)) };
  const key = `copies/${id}/${uid}/${video.media}.mp4`;
  if (!(await bucket(env).head(key))) return { url: null, ready: false, waiting: true };
  return { ready: true, ...(await mediaLink(env, key)) };
}

// GET /api/media?k=&e=&s=  a file from R2 through a signed link, with seeking (Range).
async function media(request, env) {
  const query = new URL(request.url).searchParams;
  const key = query.get('k') ?? '';
  const expires = Number(query.get('e'));
  if (!(ORIGINAL_KEY.test(key) || COPY_KEY.test(key)) || !(expires * 1000 > Date.now())) throw new HttpError(403, 'Link expired');
  const expected = new TextEncoder().encode(await hmac(linkSecret(env), `${key}\n${expires}`));
  const given = new TextEncoder().encode(query.get('s') ?? '');
  if (given.byteLength !== expected.byteLength || !crypto.subtle.timingSafeEqual(given, expected)) throw new HttpError(403, 'Bad link');
  return serveFile(request, bucket(env), key, `private, max-age=${LINK_HOURS * 3600}`);
}

// GET /api/source?course=  admin: the original, read by the browser that makes the copies.
async function source(request, env) {
  const { video } = await adminVideo(request, env, new URL(request.url).searchParams.get('course'));
  return serveFile(request, bucket(env), video.key, 'no-store');
}

async function adminVideo(request, env, course) {
  const { token } = await mustBeAdmin(request, env);
  const id = courseId(course);
  const video = await readDoc(env, token, `courseVideos/${id}`);
  if (video?.store !== 'r2' || !ORIGINAL_KEY.test(String(video.key))) throw new HttpError(404, 'No video in R2');
  return { id, video, token };
}

async function mustBeAdmin(request, env) {
  const { token, uid } = signIn(request, env);
  const me = await readDoc(env, token, `users/${uid}`);
  if (me?.role !== 'admin') throw new HttpError(403, 'Admins only');
  return { token, uid };
}

// One R2 file as a response, the whole of it or the asked-for part (Range: bytes=...).
async function serveFile(request, files, key, cacheControl) {
  const head = request.method === 'HEAD';
  const asked = request.headers.get('range');
  let object;
  try {
    object = head ? await files.head(key) : await files.get(key, asked ? { range: request.headers } : {});
  } catch {
    return new Response(null, { status: 416, headers: { 'content-range': 'bytes */*' } });
  }
  if (!object) throw new HttpError(404, 'No video');
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('etag', object.httpEtag);
  headers.set('accept-ranges', 'bytes');
  headers.set('cache-control', cacheControl);
  if (!headers.has('content-type')) headers.set('content-type', 'video/mp4');
  const size = object.size;
  const range = !head && asked ? object.range : null;
  if (range) {
    const offset = 'suffix' in range ? size - range.suffix : (range.offset ?? 0);
    const length = 'suffix' in range ? range.suffix : (range.length ?? size - offset);
    headers.set('content-range', `bytes ${offset}-${offset + length - 1}/${size}`);
    headers.set('content-length', String(length));
    return new Response(object.body, { status: 206, headers });
  }
  headers.set('content-length', String(size));
  return new Response(head ? null : object.body, { status: 200, headers });
}

// POST /api/upload/start {course, kind: 'original' | 'copy', student, type}
// Admin: begins an upload in parts. The name is chosen here, never by the browser.
async function uploadStart(request, env) {
  const body = await request.json().catch(() => ({}));
  const files = bucket(env);
  if (body.kind === 'original') {
    await mustBeAdmin(request, env);
    const media = newMedia();
    const key = `originals/${courseId(body.course)}/${media}`;
    const type = /^video\/[\w.+-]{1,40}$/.test(String(body.type)) ? body.type : 'video/mp4';
    const upload = await files.createMultipartUpload(key, { httpMetadata: { contentType: type } });
    return { key, upload: upload.uploadId, media, part: UPLOAD_PART };
  }
  if (body.kind === 'copy') {
    const { id, video } = await adminVideo(request, env, body.course);
    const student = courseId(body.student);
    // The copy is for the video as it is now; one for a replaced video is refused.
    if (body.media !== video.media) throw new HttpError(409, 'The video was replaced. Make the copy again.');
    const key = `copies/${id}/${student}/${video.media}.mp4`;
    const upload = await files.createMultipartUpload(key, { httpMetadata: { contentType: 'video/mp4' } });
    return { key, upload: upload.uploadId, media: video.media, part: UPLOAD_PART };
  }
  throw new HttpError(400, 'Bad upload');
}

function uploadTarget(env, key, upload) {
  if (!(ORIGINAL_KEY.test(String(key)) || COPY_KEY.test(String(key))) || typeof upload !== 'string' || !upload) throw new HttpError(400, 'Bad upload');
  return bucket(env).resumeMultipartUpload(key, upload);
}

// PUT /api/upload/part?key=&upload=&n=  (body: the part's bytes)
async function uploadPart(request, env) {
  await mustBeAdmin(request, env);
  const query = new URL(request.url).searchParams;
  const n = Number(query.get('n'));
  if (!Number.isInteger(n) || n < 1 || n > 10000) throw new HttpError(400, 'Bad part');
  if (!request.body) throw new HttpError(400, 'Empty part');
  const part = await uploadTarget(env, query.get('key'), query.get('upload')).uploadPart(n, request.body);
  return { n: part.partNumber, etag: part.etag };
}

// POST /api/upload/finish {key, upload, parts: [{n, etag}]}
async function uploadFinish(request, env) {
  await mustBeAdmin(request, env);
  const body = await request.json().catch(() => ({}));
  const parts = (Array.isArray(body.parts) ? body.parts : []).map((p) => ({ partNumber: Number(p.n), etag: String(p.etag) }));
  if (!parts.length) throw new HttpError(400, 'No parts');
  const object = await uploadTarget(env, body.key, body.upload).complete(parts.sort((a, b) => a.partNumber - b.partNumber));
  return { key: object.key, size: object.size };
}

// POST /api/upload/abort {key, upload}
async function uploadAbort(request, env) {
  await mustBeAdmin(request, env);
  const body = await request.json().catch(() => ({}));
  await uploadTarget(env, body.key, body.upload).abort().catch(() => {});
  return { aborted: true };
}

// Part of /api/delete-media. body.r2Courses: [course] (everything of those courses),
// body.r2Keys: [original key] (a replaced video), body.r2Copies: [{course, student}] (one
// student's copies; without student: every student's copies of the course).
async function deleteFromR2(env, body) {
  const list = (value) => (Array.isArray(value) ? value : []).slice(0, 50);
  const prefixes = [];
  for (const id of list(body.r2Courses)) prefixes.push(`originals/${courseId(id)}/`, `copies/${courseId(id)}/`);
  for (const copy of list(body.r2Copies)) prefixes.push(`copies/${courseId(copy?.course)}/${copy?.student ? `${courseId(copy.student)}/` : ''}`);
  const keys = list(body.r2Keys).filter((key) => ORIGINAL_KEY.test(String(key)));
  if (!prefixes.length && !keys.length) return 0;
  const files = bucket(env);
  let deleted = 0;
  if (keys.length) {
    await files.delete(keys);
    deleted += keys.length;
  }
  for (const prefix of prefixes) {
    // A trailing "/" in every prefix, so course "abc" never takes course "abcd".
    for (let cursor, round = 0; round < 20; round += 1) {
      const page = await files.list({ prefix, cursor, limit: 1000 });
      if (page.objects.length) await files.delete(page.objects.map((o) => o.key));
      deleted += page.objects.length;
      if (!page.truncated) break;
      cursor = page.cursor;
    }
  }
  return deleted;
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
    body: JSON.stringify({ fields: Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, toValue(v)])) }),
  });
  if (!response.ok) throw new Error(`Firestore write ${response.status}`);
}

const toValue = (v) =>
  typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v }) : { stringValue: String(v) };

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

// A signed call to Cloudinary's upload API (upload, rename, explicit).
async function cloudinaryApi(env, action, params) {
  const all = { ...params, timestamp: String(Math.floor(Date.now() / 1000)) };
  // Cloudinary signs every parameter except the file itself.
  const toSign = Object.keys(all).filter((k) => k !== 'file').sort().map((k) => `${k}=${all[k]}`).join('&');
  const hash = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(toSign + env.CLOUDINARY_API_SECRET));
  const signature = [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
  const form = new FormData();
  Object.entries({ ...all, api_key: env.CLOUDINARY_API_KEY, signature }).forEach(([k, v]) => form.append(k, v));
  const response = await fetch(`https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/video/${action}`, { method: 'POST', body: form });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`Cloudinary ${action} ${response.status}: ${data.error?.message ?? ''}`);
  return data;
}
