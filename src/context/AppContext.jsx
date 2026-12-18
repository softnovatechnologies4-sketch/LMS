import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import Modal from '../components/Modal.jsx';
import { courses as initialCourses } from '../data/courses.js';
import * as sample from '../data/dashboard.js';
import { useLang } from '../i18n/LangContext.jsx';

const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);

// Holds everything the pages share. It lives in memory, so it resets on reload.
// To save data, call your API inside enroll, continueCourse, addCourse, addStudent and register.
export function AppProvider({ children }) {
  const { t, lang, addWords } = useLang();
  const [courses, setCourses] = useState(initialCourses);
  const [myCourses, setMyCourses] = useState(sample.myCourses);
  const [activity, setActivity] = useState(sample.activity);
  const [enrollments, setEnrollments] = useState(sample.enrollments);
  // The signed-in student. register() replaces the sample student; photo is null for new accounts.
  const [student, setStudent] = useState(sample.student);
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

    const enroll = (course) => {
      if (!myCourses.some((c) => c.id === course.id)) {
        setMyCourses([...myCourses, { id: course.id, title: course.title, image: course.image, status: 'Enrolled', progress: 0 }]);
        setActivity([{ id: crypto.randomUUID(), icon: 'calendar', text: `Enrolled in: ${course.title}`, time: 'Just now' }, ...activity]);
      }
      showToast(t("You're enrolled in {title}.", { title: t(course.title) }));
    };

    const continueCourse = (course) => {
      const progress = Math.min(100, course.progress + 5);
      const status = progress === 100 ? 'Completed' : 'In Progress';
      setMyCourses(myCourses.map((c) => (c.id === course.id ? { ...c, progress, status } : c)));
      showToast(progress === 100 ? t('{title} is complete.', { title: t(course.title) }) : t('{title}: progress is now {p}%.', { title: t(course.title), p: progress }));
    };

    // titleSi and descriptionSi are optional Sinhala versions, used when the site is in Sinhala.
    const addCourse = ({ titleSi, descriptionSi, ...fields }) => {
      const similar = courses.find((c) => c.category === fields.category);
      addWords({ [fields.title]: titleSi, [fields.description]: descriptionSi });
      setCourses([...courses, { ...fields, id: crypto.randomUUID(), rating: null, students: '0', image: similar.image, badge: similar.badge }]);
      showToast(t('"{title}" added. It now shows on the Courses page until you reload.', { title: (lang === 'si' && titleSi?.trim()) || fields.title }));
    };

    const addStudent = ({ name, course }) => {
      setEnrollments([{ id: crypto.randomUUID(), name, course, time: 'Just now', photo: null }, ...enrollments]);
      showToast(t('{name} added to {course}.', { name, course: t(course) }));
    };

    // Called by the Create account page. Send these fields to your API here to make real accounts.
    const register = ({ name, email }) => {
      setStudent({ name, email, photo: null });
      setMyCourses([]);
      setActivity([{ id: crypto.randomUUID(), icon: 'check', text: 'Created your account', time: 'Just now' }]);
      setEnrollments([{ id: crypto.randomUUID(), name, course: 'New account', time: 'Just now', photo: null }, ...enrollments]);
      showToast(t('Welcome, {name}! Your account is ready.', { name: name.split(' ')[0] }));
    };

    return {
      courses, myCourses, activity, enrollments, student,
      totalCourses: sample.totalCourses + courses.length - initialCourses.length,
      enroll, continueCourse, addCourse, addStudent, register,
      openModal: setModal, closeModal, showToast,
    };
  }, [courses, myCourses, activity, enrollments, student, closeModal, t, lang, addWords]);

  return (
    <AppContext.Provider value={value}>
      {children}
      <Modal onClose={closeModal}>{modal}</Modal>
      {toast && <div id="toast" role="status">{toast.text}</div>}
    </AppContext.Provider>
  );
}
