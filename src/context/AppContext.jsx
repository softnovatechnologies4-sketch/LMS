import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import Modal from '../components/Modal.jsx';
import { courses as initialCourses } from '../data/courses.js';
import * as sample from '../data/dashboard.js';
import { useLang } from '../i18n/LangContext.jsx';

const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);

const statusFor = (progress) => (progress === 100 ? 'Completed' : progress > 0 ? 'In Progress' : 'Enrolled');

// Holds everything the pages share. It lives in memory, so it resets on reload.
// To save data, call your API inside setAccess, requestAccess, continueCourse, addCourse, addStudent and register.
//
// Course access: a student can sign up and open their dashboard, but sees a course only after the
// admin adds its id to that student's `access` list (setAccess). Until then the course stays locked.
export function AppProvider({ children }) {
  const { t, lang, addWords } = useLang();
  const [courses, setCourses] = useState(initialCourses);
  const [students, setStudents] = useState(sample.students);
  const [currentId, setCurrentId] = useState(sample.signedInStudent);
  const [activity, setActivity] = useState(sample.activity);
  const [enrollments, setEnrollments] = useState(sample.enrollments);
  const [messages, setMessages] = useState(sample.messages);
  // Payment slips students upload. status: 'pending' | 'approved' | 'rejected'.
  const [payments, setPayments] = useState([]);
  // { content, side }: side=true opens it as a panel sliding in from the right.
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const closeModal = useCallback(() => setModal(null), []);

  const value = useMemo(() => {
    const showToast = (text) => setToast({ text });
    const student = students.find((s) => s.id === currentId);
    const titleOf = (id) => courses.find((c) => c.id === id)?.title ?? '';
    const updateStudent = (id, change) => setStudents((list) => list.map((s) => (s.id === id ? { ...s, ...change(s) } : s)));

    // The signed-in student's courses: only the ones the admin opened, with their progress.
    const myCourses = courses
      .filter((c) => student.access.includes(c.id))
      .map((c) => {
        const progress = student.progress[c.id] ?? 0;
        return { ...c, progress, status: statusFor(progress) };
      });

    // Admin: replace the list of courses a student can open.
    const setAccess = (studentId, ids) => {
      const target = students.find((s) => s.id === studentId);
      const added = ids.filter((id) => !target.access.includes(id));
      updateStudent(studentId, () => ({ access: ids }));
      if (added.length) {
        const course = added.length === 1 ? titleOf(added[0]) : t('{n} courses', { n: added.length });
        setEnrollments((list) => [{ id: crypto.randomUUID(), name: target.name, course, time: 'Just now', photo: target.photo }, ...list]);
        if (studentId === currentId) {
          setActivity((list) => [...added.map((id) => ({ id: crypto.randomUUID(), icon: 'check', text: `Access given: ${titleOf(id)}`, time: 'Just now' })), ...list]);
        }
      }
      showToast(t('{name} can now open {n} of {total} courses.', { name: target.name.split(' ')[0], n: ids.length, total: courses.length }));
    };

    // Student: ask the admin to open a course. It arrives in the admin's Messages.
    const requestAccess = (course) => {
      setMessages((list) => [{ id: crypto.randomUUID(), name: student.name, text: `Asked for access: ${course.title}`, time: 'Just now' }, ...list]);
      showToast(t('Request sent. You can watch it once the admin gives you access.'));
    };

    // Student: send a payment slip for a course. The admin sees it on the Students page.
    // Upload slip.raw to your storage here; slip.url is an in-browser link that lasts until reload.
    const submitPayment = ({ courseId, slip, amount, reference }) => {
      const date = new Date().toISOString().slice(0, 10);
      setPayments((list) => [{ id: crypto.randomUUID(), studentId: currentId, courseId, slip, amount, reference, date, status: 'pending' }, ...list]);
      setMessages((list) => [{ id: crypto.randomUUID(), name: student.name, text: `Sent a payment slip: ${titleOf(courseId)}`, time: 'Just now' }, ...list]);
      showToast(t('Slip sent. The admin will check it and open the course for you.'));
    };

    // Admin: approve a slip (gives access to its course) or reject it.
    const reviewPayment = (id, approve) => {
      const pay = payments.find((p) => p.id === id);
      setPayments((list) => list.map((p) => (p.id === id ? { ...p, status: approve ? 'approved' : 'rejected' } : p)));
      if (approve) {
        const target = students.find((s) => s.id === pay.studentId);
        if (!target.access.includes(pay.courseId)) setAccess(target.id, [...target.access, pay.courseId]);
        else showToast(t('Payment approved.'));
      } else {
        showToast(t('Payment slip rejected.'));
      }
    };

    const continueCourse = (course) => {
      const progress = Math.min(100, course.progress + 5);
      updateStudent(currentId, (s) => ({ progress: { ...s.progress, [course.id]: progress } }));
      showToast(progress === 100 ? t('{title} is complete.', { title: t(course.title) }) : t('{title}: progress is now {p}%.', { title: t(course.title), p: progress }));
    };

    // titleSi and descriptionSi are optional Sinhala versions, used when the site is in Sinhala.
    // Upload fields.thumbFile and fields.videoFile to your storage here; thumb and video are
    // in-browser links that only last until the page is reloaded.
    const addCourse = ({ titleSi, descriptionSi, thumbFile, videoFile, ...fields }) => {
      const similar = courses.find((c) => c.category === fields.category);
      addWords({ [fields.title]: titleSi, [fields.description]: descriptionSi });
      setCourses([...courses, { ...fields, id: crypto.randomUUID(), rating: null, students: '0', image: similar.image, badge: similar.badge }]);
      showToast(t('"{title}" added. It now shows on the Courses page until you reload.', { title: (lang === 'si' && titleSi?.trim()) || fields.title }));
    };

    // Admin: create a student account, optionally with course access straight away.
    const addStudent = ({ name, email, access }) => {
      setStudents((list) => [...list, { id: crypto.randomUUID(), name, email, photo: null, access, progress: {} }]);
      setEnrollments((list) => [{ id: crypto.randomUUID(), name, course: access.length ? t('{n} courses', { n: access.length }) : 'New account', time: 'Just now', photo: null }, ...list]);
      const count = access.length === courses.length ? t('All courses') : access.length === 1 ? t('1 course') : t('{n} courses', { n: access.length });
      showToast(t('{name} added. Access: {count}.', { name, count }));
    };

    // Called by the Create account page. New accounts start with no course access.
    // Send these fields to your API here to make real accounts.
    const register = ({ name, email }) => {
      const id = crypto.randomUUID();
      setStudents((list) => [...list, { id, name, email, photo: null, access: [], progress: {} }]);
      setCurrentId(id);
      setActivity([{ id: crypto.randomUUID(), icon: 'check', text: 'Created your account', time: 'Just now' }]);
      setEnrollments((list) => [{ id: crypto.randomUUID(), name, course: 'New account', time: 'Just now', photo: null }, ...list]);
      showToast(t('Welcome, {name}! Your account is ready.', { name: name.split(' ')[0] }));
    };

    return {
      courses, students, student, myCourses, activity, enrollments, messages, payments,
      myPayments: payments.filter((p) => p.studentId === currentId),
      totalCourses: sample.totalCourses + courses.length - initialCourses.length,
      setAccess, requestAccess, submitPayment, reviewPayment, continueCourse, addCourse, addStudent, register,
      openModal: (content) => setModal({ content }),
      openDrawer: (content) => setModal({ content, side: true }),
      closeModal, showToast,
    };
  }, [courses, students, currentId, activity, enrollments, messages, payments, closeModal, t, lang, addWords]);

  return (
    <AppContext.Provider value={value}>
      {children}
      <Modal onClose={closeModal} side={modal?.side}>{modal?.content}</Modal>
      {toast && <div id="toast" role="status">{toast.text}</div>}
    </AppContext.Provider>
  );
}
