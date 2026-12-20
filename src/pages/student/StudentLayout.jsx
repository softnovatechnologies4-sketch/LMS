import { Link, Navigate } from 'react-router-dom';
import DashboardLayout from '../../components/DashboardLayout.jsx';
import { Avatar, Loading } from '../../components/dashboardParts.jsx';
import Icon from '../../components/Icon.jsx';
import { useApp } from '../../context/AppContext.jsx';
import { useLang } from '../../i18n/LangContext.jsx';

const nav = [
  { to: '/dashboard', icon: 'home', label: 'Dashboard' },
  { to: '/dashboard/courses', icon: 'book', label: 'My Courses' },
  { to: '/dashboard/certificates', icon: 'certificate', label: 'Certificates' },
  { to: '/dashboard/profile', icon: 'user', label: 'Profile' },
  { to: '/dashboard/notifications', icon: 'bell', label: 'Notifications' },
  { to: '/home', icon: 'logout', label: 'Logout' },
];

const background = (
  <>
    <svg className="bgw" viewBox="0 0 1344 552" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="b1" x1="0" y1="1" x2="1" y2="0"><stop stopColor="#e8f8ed" /><stop offset="1" stopColor="#2bdc60" /></linearGradient>
        <linearGradient id="b2" x1="0" y1="1" x2="1" y2="0"><stop stopColor="#48e176" /><stop offset=".6" stopColor="#1cac47" /></linearGradient>
      </defs>
      <path d="M824 78C890 40 930 34 985 0h359v352C1260 312 1200 320 1100 220z" fill="url(#b1)" />
      <path d="M880 80C960 52 975 30 1022 0h322v332C1290 262 1180 200 960 120z" fill="url(#b2)" />
      <path d="M950 78C1005 58 1030 16 1094 0h250v292C1330 262 1325 250 1300 200L960 130z" fill="#072510" />
    </svg>
    <svg className="bgw bl" viewBox="0 0 50 34" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0C18 2 25 27 50 34H0z" fill="#22d157" /></svg>
  </>
);

function Profile() {
  const { student } = useApp();
  const { t } = useLang();
  return (
    <Link className="who" to="/dashboard/profile">
      <Avatar name={student.name} photo={student.photo} />
      <span>{student.name}<small>{t('Student')} <Icon name="chevron" /></small></span>
    </Link>
  );
}

export default function StudentLayout() {
  const { t } = useLang();
  const { authReady, student, isAdmin, logout, notifications } = useApp();
  if (!authReady) return <Loading />;
  if (isAdmin) return <Navigate to="/admin" replace />;
  // Signed out: the dashboard needs an account first.
  if (!student) return <Navigate to="/register" replace />;
  return (
    <DashboardLayout
      id="stu"
      nav={nav}
      card={<div className="scard sr1"><b>{t('Keep Learning!')}</b>{t("You're doing great!")}</div>}
      background={background}
      placeholder="Search for courses..."
      alertsPath="/dashboard/notifications"
      alertCount={notifications.length}
      profile={<Profile />}
      searchPaths={['/dashboard', '/dashboard/courses']}
      searchHome="/dashboard/courses"
      langSwitch
      onLogout={logout}
    />
  );
}
