import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import Modal from '../components/Modal.jsx';
import SetupScreen from '../components/SetupScreen.jsx';
import * as api from '../lib/api.js';
import { detailsOf } from '../lib/copies.js';
import { missingSettings } from '../lib/firebase.js';
import { useLang } from '../i18n/LangContext.jsx';

const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);

const statusFor = (progress) => (progress === 100 ? 'Completed' : progress > 0 ? 'In Progress' : 'Enrolled');
const newest = (list) => [...list].sort((a, b) => api.millis(b.createdAt) - api.millis(a.createdAt));

// What each event says in the activity feed. The course title is added after the colon.
const eventText = {
  signup: 'Created your account',
  request: 'Asked for access:',
  payment: 'Sent a payment slip:',
  access: 'Access given:',
  approved: 'Payment approved:',
  declined: 'Request declined:',
  rejected: 'Payment slip rejected:',
  complete: 'Completed:',
};
const eventIcon = { access: 'check', approved: 'check', complete: 'certificate', declined: 'x', rejected: 'x' };
// Events that are news for the student, shown under Notifications.
const newsTypes = ['access', 'approved', 'declined', 'rejected'];

// Shares the signed-in user, the course list and every action with all pages.
// The data comes live from Firestore (see lib/api.js), so changes show up straight away.
//
// Course access: a student can sign up and open their dashboard, but sees a course only after the
// admin adds its id to that student's `access` list. Until then the course stays locked.
export function AppProvider({ children }) {
  if (missingSettings.length) return <SetupScreen missing={missingSettings} />;
  return <Provider>{children}</Provider>;
}

function Provider({ children }) {
  const { t, addWords } = useLang();
  const [authUser, setAuthUser] = useState(undefined); // undefined while Firebase is still checking
  const [profile, setProfile] = useState(undefined);
  const [courses, setCourses] = useState([]);
  const [coursesReady, setCoursesReady] = useState(false);
  const [categories, setCategories] = useState([]);
  const [categoriesReady, setCategoriesReady] = useState(false);
  // Admin: everything. Student: only their own requests, payments and events.
  const [students, setStudents] = useState([]);
  const [requests, setRequests] = useState([]);
  const [payments, setPayments] = useState([]);
  const [events, setEvents] = useState([]);
  const [messages, setMessages] = useState([]);
  const [dailyStats, setDailyStats] = useState([]);
  // Admin: every course's video record and which student copies are made (Video copies page).
  const [courseVideos, setCourseVideos] = useState([]);
  const [videoCopies, setVideoCopies] = useState([]);
  // { content, side }: side=true opens it as a panel sliding in from the right.
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => api.watchAuth((user) => setAuthUser(user)), []);
  useEffect(
    () =>
      api.watchCourses((list) => {
        setCourses(list.sort((a, b) => api.millis(a.createdAt) - api.millis(b.createdAt)));
        setCoursesReady(true);
      }),
    [],
  );

  useEffect(
    () =>
      api.watchCategories((list) => {
        setCategories(list.sort((a, b) => api.millis(a.createdAt) - api.millis(b.createdAt)));
        setCategoriesReady(true);
      }),
    [],
  );

  // Sinhala titles typed by the admin are used when the site is in Sinhala.
  useEffect(() => {
    courses.forEach((c) => addWords({ [c.title]: c.titleSi, [c.description]: c.descriptionSi }));
  }, [courses, addWords]);
  useEffect(() => {
    categories.forEach((c) => addWords({ [c.name]: c.nameSi }));
  }, [categories, addWords]);

  const uid = authUser?.uid;
  useEffect(() => {
    if (!uid) {
      setProfile(authUser === undefined ? undefined : null);
      return undefined;
    }
    setProfile(undefined);
    return api.watchUser(uid, setProfile);
  }, [uid, authUser]);

  const role = profile?.role;
  useEffect(() => {
    if (!uid || !role) return undefined;
    const stops =
      role === 'admin'
        ? [
            api.watchStudents(setStudents),
            api.watchAll('requests', setRequests),
            api.watchAll('payments', setPayments),
            api.watchAll('events', setEvents),
            api.watchAll('messages', setMessages),
            api.watchAll('dailyStats', setDailyStats),
            api.watchAll('courseVideos', setCourseVideos),
            api.watchAll('videoCopies', setVideoCopies),
          ]
        : [
            api.watchMine('requests', uid, setRequests),
            api.watchMine('payments', uid, setPayments),
            api.watchMine('events', uid, setEvents),
          ];
    return () => {
      stops.forEach((stop) => stop());
      [setStudents, setRequests, setPayments, setEvents, setMessages, setDailyStats, setCourseVideos, setVideoCopies].forEach((set) => set([]));
    };
  }, [uid, role]);

  // Admin: the student copies still to make: every student with access to a course whose video
  // is in R2, and no copy of that video with their details as they are now (a changed phone
  // number, say, needs a new copy).
  const copyJobs = useMemo(() => {
    const videos = new Map(courseVideos.filter((v) => v.store === 'r2').map((v) => [v.id, v]));
    const made = new Map(videoCopies.map((c) => [c.id, c]));
    const list = [];
    for (const s of students) {
      for (const courseId of s.access ?? []) {
        const video = videos.get(courseId);
        if (!video) continue;
        const id = `${courseId}_${s.id}`;
        const details = detailsOf(s);
        const copy = made.get(id);
        if (copy && copy.media === video.media && copy.details === details) continue;
        list.push({
          id, course: courseId, student: s.id, media: video.media, details,
          person: { name: s.name, phone: s.phone, email: s.email, address: s.address },
          studentName: s.name, courseTitle: courses.find((c) => c.id === courseId)?.title ?? courseId,
          remake: !!copy,
        });
      }
    }
    return list;
  }, [students, courseVideos, videoCopies, courses]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const closeModal = useCallback(() => setModal(null), []);

  const value = useMemo(() => {
    const showToast = (text) => setToast({ text });
    const isAdmin = role === 'admin';
    const student = role === 'student' ? profile : null;
    const courseById = (id) => courses.find((c) => c.id === id);
    const firstName = (name) => name.trim().split(' ')[0];

    // "5 min ago", "Yesterday" ...
    const ago = (ts) => {
      const min = Math.floor((Date.now() - api.millis(ts)) / 60000);
      if (min < 1) return t('Just now');
      if (min < 60) return t('{n} min ago', { n: min });
      const hours = Math.floor(min / 60);
      if (hours < 24) return t(hours === 1 ? '1 hour ago' : '{n} hours ago', { n: hours });
      const days = Math.floor(hours / 24);
      return days === 1 ? t('Yesterday') : t('{n} days ago', { n: days });
    };
    const describe = (e) => {
      const title = courseById(e.courseId)?.title ?? e.courseTitle;
      return title ? `${eventText[e.type]} ${title}` : eventText[e.type];
    };

    // Runs a backend call. Shows `done` or the error as a toast; resolves to true when it worked.
    const run = async (work, done) => {
      try {
        await work();
        if (done) showToast(done);
        return true;
      } catch (error) {
        showToast(t(api.errorText(error)));
        return false;
      }
    };

    // ---------- student ----------
    const myCourses = student
      ? courses
          .filter((c) => student.access.includes(c.id))
          .map((c) => {
            const progress = student.progress?.[c.id] ?? 0;
            return { ...c, progress, position: student.position?.[c.id] ?? 0, status: statusFor(progress) };
          })
      : [];
    const myEvents = student ? newest(events) : [];
    const activity = myEvents.map((e) => ({ id: e.id, icon: eventIcon[e.type] ?? 'calendar', text: describe(e), time: ago(e.createdAt) }));
    const notifications = myEvents.filter((e) => newsTypes.includes(e.type)).map((e) => ({ id: e.id, text: describe(e), time: ago(e.createdAt) }));
    // Seconds watched: the furthest point reached in each course.
    const watchedSeconds = myCourses.reduce((sum, c) => sum + c.position, 0);

    // ---------- admin ----------
    const studentById = (id) => students.find((s) => s.id === id);
    const recent = newest(events)
      .filter((e) => ['access', 'approved', 'signup'].includes(e.type))
      .map((e) => ({
        id: e.id,
        name: e.studentName,
        photo: studentById(e.studentId)?.photo ?? null,
        text: e.type === 'signup' ? t('Created an account') : t('Enrolled in {course}', { course: t(courseById(e.courseId)?.title ?? e.courseTitle) }),
        time: ago(e.createdAt),
      }));
    // Contact messages plus course requests and slips, newest first.
    const inbox = newest([
      ...messages.map((m) => ({ id: m.id, name: m.name, email: m.email, createdAt: m.createdAt, text: m.subject ? `${m.subject}: ${m.message}` : m.message })),
      ...requests.map((r) => ({ id: r.id, name: r.name, createdAt: r.createdAt, text: `Asked for access: ${r.courseTitle}` })),
      ...payments.map((p) => ({ id: p.id, name: p.studentName, createdAt: p.createdAt, text: `Sent a payment slip: ${p.courseTitle}` })),
    ]).map((m) => ({ ...m, time: ago(m.createdAt) }));
    const pending = requests.filter((r) => r.status === 'pending').length + payments.filter((p) => p.status === 'pending').length;

    // Admin approve/decline helpers share these checks.
    const review = (item, approve, call, approvedText, declinedText) => {
      const target = studentById(item.studentId);
      if (!target) return run(() => Promise.reject(new Error('Student account not found')));
      return run(
        () => call(item, approve, target, courseById(item.courseId)),
        approve ? t('{name} can now open {title}.', { name: firstName(target.name), title: t(item.courseTitle) }) : t(declinedText),
      );
    };

    return {
      // who is signed in
      authReady: authUser !== undefined && profile !== undefined,
      user: profile ?? null,
      isAdmin,
      student,
      // data
      courses, coursesReady, courseById, categories, categoriesReady,
      myCourses, activity, notifications, watchedSeconds,
      myRequests: student ? requests : [],
      myPayments: student ? newest(payments) : [],
      students, studentById, requests: newest(requests), payments: newest(payments), recent, inbox, pending, dailyStats,
      courseVideos, videoCopies, copyJobs, saveCopy: api.saveCopy,

      // ---------- accounts ----------
      // register and login resolve to the error text, or '' when it worked.
      register: async (form) => {
        try {
          await api.register(form);
          showToast(t('Welcome, {name}! Your account is ready.', { name: firstName(form.name) }));
          return '';
        } catch (error) {
          return api.errorText(error);
        }
      },
      login: async (email, password) => {
        try {
          await api.login(email, password);
          return '';
        } catch (error) {
          return api.errorText(error);
        }
      },
      logout: () => run(() => api.logout()),
      resetPassword: (email) => run(() => api.resetPassword(email), t('Password reset email sent to {email}.', { email })),
      updateProfile: (fields) => run(() => api.updateProfile(profile.id, fields), t('Profile saved.')),

      // ---------- admin ----------
      addStudent: (form) => {
        const n = form.access.length;
        const count = n === courses.length ? t('All courses') : n === 1 ? t('1 course') : t('{n} courses', { n });
        return run(() => api.addStudent(form, courses), t('{name} added. Access: {count}.', { name: form.name, count }));
      },
      setAccess: (studentId, ids) => {
        const target = studentById(studentId);
        return run(() => api.setAccess(target, ids, courses), t('{name} can now open {n} of {total} courses.', { name: firstName(target.name), n: ids.length, total: courses.length }));
      },
      reviewRequest: (id, approve) => review(requests.find((r) => r.id === id), approve, api.reviewRequest, null, 'Request declined.'),
      reviewPayment: (id, approve) => review(payments.find((p) => p.id === id), approve, api.reviewPayment, null, 'Payment slip rejected.'),
      saveCourse: (input) => run(() => api.saveCourse(input), t(input.id ? '"{title}" saved.' : '"{title}" added.', { title: input.fields.title })),
      deleteCourse: (target) => run(() => api.deleteCourse(target.id), t('"{title}" deleted.', { title: t(target.title) })),
      addCategory: (fields) => run(() => api.addCategory(fields), t('Category added.')),
      setCategoryImage: (id, file) => run(() => api.setCategoryImage(id, file), t('Picture saved.')),
      addCategories: (names) => run(() => api.addCategories(names), t(names.length > 1 ? 'Categories added.' : 'Category added.')),
      renameCategory: (id, name, courseIds) => run(() => api.renameCategory(id, name, courseIds), t('Category saved.')),
      updateCategory: (id, fields) => run(() => api.updateCategory(id, fields), t('Category saved.')),
      deleteCategory: (id) => run(() => api.deleteCategory(id), t('Category deleted.')),

      // ---------- student ----------
      requestAccess: (target, details) =>
        run(() => api.requestAccess(student, target, details), t('Request sent. You can watch it once the admin gives you access.')),
      submitPayment: (courseId, details) =>
        run(() => api.submitPayment(student, courseById(courseId), details), t('Slip sent. The admin will check it and open the course for you.')),
      getVideo: api.getVideo,
      makeAhead: api.makeAhead,
      protectVideo: api.protectVideo,
      diagnoseVideo: api.diagnoseVideo,
      // Called by the video player. Failures stay quiet so watching is never interrupted.
      saveProgress: (target, percent, seconds) => student && api.saveProgress(student, target, percent, seconds).catch(console.error),
      countView: () => api.countView().catch(console.error),

      // ---------- public ----------
      sendMessage: (form) => run(() => api.sendMessage(form)),

      openModal: (content) => setModal({ content }),
      openDrawer: (content) => setModal({ content, side: true }),
      closeModal, showToast,
    };
  }, [authUser, profile, role, courses, coursesReady, categories, categoriesReady, students, requests, payments, events, messages, dailyStats, courseVideos, videoCopies, copyJobs, closeModal, t]);

  return (
    <AppContext.Provider value={value}>
      {children}
      <Modal onClose={closeModal} side={modal?.side}>{modal?.content}</Modal>
      {toast && <div id="toast" role="status">{toast.text}</div>}
    </AppContext.Provider>
  );
}
