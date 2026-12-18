import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Avatar, Select } from '../../components/dashboardParts.jsx';
import Icon from '../../components/Icon.jsx';
import { AddCourseModal, AddStudentModal, UploadVideoModal } from '../../components/modals.jsx';
import { useApp } from '../../context/AppContext.jsx';
import AnalyticsChart from './AnalyticsChart.jsx';
import StatCards from './StatCards.jsx';

const ranges = [7, 30, 90].map((n) => [n, `Last ${n} Days`]);

export default function AdminHome() {
  const { enrollments, openModal } = useApp();
  const navigate = useNavigate();
  const [days, setDays] = useState(30);

  return (
    <>
      <div className="ah">
        <div><h1>Admin Dashboard</h1><p>Manage your platform with ease</p></div>
        <Select label="Date range" value={days} onChange={setDays} options={ranges} />
      </div>
      <div className="ag">
        <div>
          <StatCards days={days} />
          <div className="rw">
            <AnalyticsChart />

            <section className="card">
              <header><h2>Recent Enrollments</h2><Link className="lk" to="/admin/students">View All <Icon name="arrow" /></Link></header>
              {enrollments.slice(0, 3).map((e) => (
                <div className="er" key={e.id}>
                  <Avatar name={e.name} photo={e.photo} />
                  <span><b>{e.name}</b>Enrolled in {e.course}</span>
                  <time>{e.time}</time>
                </div>
              ))}
            </section>

            <section className="card">
              <h2>Quick Actions</h2>
              <div className="qa">
                <button onClick={() => openModal(<AddCourseModal />)}><Icon name="plus" />Add Course</button>
                <button onClick={() => openModal(<AddStudentModal />)}><Icon name="users" style={{ color: '#0f55fe' }} />Add Student</button>
                <button onClick={() => openModal(<UploadVideoModal />)}><Icon name="playCircle" />Upload Video</button>
                <button onClick={() => navigate('/admin/analytics')}><Icon name="bars" />View Reports</button>
              </div>
            </section>
          </div>
        </div>

        <section className="promo">
          <h2>Build a Better<br />Learning Community</h2>
          <p>Empower more students<br />with quality education.</p>
          <button className="btn" onClick={() => openModal(<AddCourseModal />)}>Create Course <Icon name="arrow" /></button>
        </section>
      </div>
    </>
  );
}
