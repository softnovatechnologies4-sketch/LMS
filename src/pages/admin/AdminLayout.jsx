import { Link } from 'react-router-dom';
import DashboardLayout from '../../components/DashboardLayout.jsx';
import Icon from '../../components/Icon.jsx';
import { useLang } from '../../i18n/LangContext.jsx';

const nav = [
  { to: '/admin', icon: 'home', label: 'Dashboard' },
  { to: '/admin/courses', icon: 'book', label: 'Courses' },
  { to: '/admin/students', icon: 'users', label: 'Students' },
  { to: '/admin/analytics', icon: 'chart', label: 'Analytics' },
  { to: '/admin/messages', icon: 'chat', label: 'Messages' },
  { to: '/admin/settings', icon: 'gear', label: 'Settings' },
  { to: '/about', icon: 'logout', label: 'Logout' },
];

export default function AdminLayout() {
  const { t, lang } = useLang();
  const profile = (
    <Link className="who" to="/admin/settings">
      <img src="/img/p-admin.webp" alt="" />
      <span style={{ display: 'contents' }}>{t('Admin')} <Icon name="chevron" /></span>
    </Link>
  );
  return (
    <DashboardLayout
      id="adm"
      nav={nav}
      card={<div className="scard sr2"><b>{lang === 'si' ? <>කළමනාකරණය. දියුණුව.<br /><i>පෙළඹවීම.</i></> : <>Manage. Grow.<br /><i>Inspire.</i></>}</b></div>}
      placeholder="Search anything..."
      alertsPath="/admin/messages"
      alertCount={3}
      profile={profile}
      searchPaths={['/admin/courses', '/admin/students', '/admin/messages']}
      searchHome="/admin/courses"
      langSwitch
    />
  );
}
