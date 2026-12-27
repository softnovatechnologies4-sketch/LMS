import { useLayoutEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import SiteLayout from './components/SiteLayout.jsx';
import Home from './pages/Home.jsx';
import About from './pages/About.jsx';
import Courses, { CategoryCourses } from './pages/Courses.jsx';
import Contact from './pages/Contact.jsx';
import Register from './pages/Register.jsx';
import StudentLayout from './pages/student/StudentLayout.jsx';
import StudentHome from './pages/student/StudentHome.jsx';
import * as Student from './pages/student/StudentViews.jsx';
import AdminLayout from './pages/admin/AdminLayout.jsx';
import AdminHome from './pages/admin/AdminHome.jsx';
import * as Admin from './pages/admin/AdminViews.jsx';
import { usePageMeta } from './lib/pageMeta.js';

export default function App() {
  const { pathname } = useLocation();
  usePageMeta(pathname);
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);

  return (
    <Routes>
      <Route element={<SiteLayout />}>
        {/* "/" opens the Home page. Change "/home" to "/about" to open the site on About instead */}
        <Route index element={<Navigate to="/home" replace />} />
        <Route path="home" element={<Home />} />
        <Route path="about" element={<About />} />
        <Route path="courses" element={<Courses />} />
        <Route path="courses/:id" element={<CategoryCourses />} />
        <Route path="contact" element={<Contact />} />
        <Route path="register" element={<Register />} />
      </Route>

      <Route path="dashboard" element={<StudentLayout />}>
        <Route index element={<StudentHome />} />
        <Route path="courses" element={<Student.MyCourses />} />
        <Route path="certificates" element={<Student.Certificates />} />
        <Route path="profile" element={<Student.Profile />} />
        <Route path="notifications" element={<Student.Notifications />} />
        <Route path="activity" element={<Student.Activity />} />
      </Route>

      <Route path="admin" element={<AdminLayout />}>
        <Route index element={<AdminHome />} />
        <Route path="courses" element={<Admin.AdminCourses />} />
        <Route path="categories" element={<Admin.Categories />} />
        <Route path="students" element={<Admin.Students />} />
        <Route path="copies" element={<Admin.VideoCopies />} />
        <Route path="analytics" element={<Admin.Analytics />} />
        <Route path="messages" element={<Admin.Messages />} />
        <Route path="settings" element={<Admin.Settings />} />
      </Route>

      <Route path="*" element={<Navigate to="/home" replace />} />
    </Routes>
  );
}
