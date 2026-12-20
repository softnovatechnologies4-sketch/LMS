import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Avatar, Select } from '../../components/dashboardParts.jsx';
import Icon from '../../components/Icon.jsx';
import { CourseDrawer } from '../../components/modals.jsx';
import { useApp } from '../../context/AppContext.jsx';
import { useLang } from '../../i18n/LangContext.jsx';
import AnalyticsChart from './AnalyticsChart.jsx';
import StatCards from './StatCards.jsx';

export default function AdminHome() {
  const { recent, openDrawer, user } = useApp();
  const { t, lang } = useLang();
  const si = lang === 'si';
  const [days, setDays] = useState(30);
  const ranges = [7, 30, 90].map((n) => [n, t('Last {n} Days', { n })]);

  return (
    <>
      <div className="ah">
        <div><span className="ah__hi">{t('Welcome back, {name} 👋', { name: user.name.split(' ')[0] })}</span><h1>{t('Admin Dashboard')}</h1><p>{t('Manage your platform with ease')}</p></div>
        <Select label={t('Date range')} value={days} onChange={setDays} options={ranges} />
      </div>
      <div className="ag">
        <div>
          <StatCards days={days} />
          <div className="rw">
            <AnalyticsChart />

            <section className="card">
              <header><h2>{t('Recent Enrollments')}</h2><Link className="lk" to="/admin/students">{t('View All')} <Icon name="arrow" /></Link></header>
              {recent.length === 0 && <p className="pay-empty">{t('No enrollments yet.')}</p>}
              {recent.slice(0, 5).map((e) => (
                <div className="er" key={e.id}>
                  <Avatar name={e.name} photo={e.photo} />
                  <span><b>{e.name}</b>{e.text}</span>
                  <time>{e.time}</time>
                </div>
              ))}
            </section>
          </div>
        </div>

        <section className="promo">
          <h2>{si ? <>වඩා හොඳ<br />ඉගෙනුම් ප්‍රජාවක් ගොඩනගමු</> : <>Build a Better<br />Learning Community</>}</h2>
          <p>{si ? <>ගුණාත්මක අධ්‍යාපනයෙන්<br />තවත් සිසුන් සවිබල ගන්වන්න.</> : <>Empower more students<br />with quality education.</>}</p>
          <button className="btn" onClick={() => openDrawer(<CourseDrawer />)}>{t('Create Course')} <Icon name="arrow" /></button>
        </section>
      </div>
    </>
  );
}
