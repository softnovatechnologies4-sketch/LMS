import { Link, Navigate } from 'react-router-dom';
import DashboardLayout from '../../components/DashboardLayout.jsx';
import Icon from '../../components/Icon.jsx';
import { Avatar, Loading } from '../../components/dashboardParts.jsx';
import { useApp } from '../../context/AppContext.jsx';
import { useLang } from '../../i18n/LangContext.jsx';
import { useCopyMaker } from '../../lib/copies.js';

const nav = [
  { to: '/admin', icon: 'home', label: 'Dashboard' },
  { to: '/admin/courses', icon: 'book', label: 'Courses' },
  { to: '/admin/categories', icon: 'tag', label: 'Categories' },
  { to: '/admin/students', icon: 'users', label: 'Students' },
  { to: '/admin/copies', icon: 'play', label: 'Video copies' },
  { to: '/admin/analytics', icon: 'chart', label: 'Analytics' },
  { to: '/admin/messages', icon: 'chat', label: 'Messages' },
  { to: '/admin/settings', icon: 'gear', label: 'Settings' },
  { to: '/home', icon: 'logout', label: 'Logout' },
];

export default function AdminLayout() {
  const { t, lang } = useLang();
  const { authReady, isAdmin, user, pending, logout, copyJobs, saveCopy } = useApp();
  // Students' copies of the videos are made in this browser while the admin panel is open.
  useCopyMaker(copyJobs, saveCopy);
  if (!authReady) return <Loading />;
  // Only accounts with role "admin" in Firestore get in.
  if (!isAdmin) return <Navigate to={user ? '/dashboard' : '/home'} replace />;
  const profile = (
    <Link className="who" to="/admin/settings">
      <Avatar name={user.name || 'Admin'} photo={user.photo} />
      <span style={{ display: 'contents' }}>{user.name || t('Admin')} <Icon name="chevron" /></span>
    </Link>
  );
  return (
    <DashboardLayout
      id="adm"
      nav={nav}
      card={<div className="scard sr2"><b>{lang === 'si' ? <>කළමනාකරණය. දියුණුව.<br /><i>පෙළඹවීම.</i></> : <>Manage. Grow.<br /><i>Inspire.</i></>}</b></div>}
      placeholder="Search anything..."
      alertsPath="/admin/students"
      alertCount={pending}
      profile={profile}
      searchPaths={['/admin/courses', '/admin/students', '/admin/messages']}
      searchHome="/admin/courses"
      langSwitch
      onLogout={logout}
    />
  );
}
