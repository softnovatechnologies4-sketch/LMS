import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { levels } from '../data/courses.js';

export function LoginModal() {
  const navigate = useNavigate();
  const { closeModal } = useApp();
  const open = (path) => {
    closeModal();
    navigate(path);
  };
  // Replace these two buttons with your real sign-in form.
  return (
    <>
      <h2>Welcome to Deliciously Interactive</h2>
      <p>Accounts aren't connected in this preview, so pick a dashboard to open.</p>
      <button className="btn" onClick={() => open('/dashboard')}>Continue as Student</button>
      <button className="btn alt" onClick={() => open('/admin')}>Continue as Admin</button>
      <p className="m-alt">New student? <button className="s-link" onClick={() => open('/register')}>Create an account</button></p>
    </>
  );
}

export function CourseModal({ course }) {
  const navigate = useNavigate();
  const { closeModal, enroll } = useApp();
  const onEnroll = () => {
    closeModal();
    enroll(course);
    navigate('/dashboard/courses');
  };
  return (
    <>
      <div className="im" style={{ backgroundImage: `url(/img/${course.image})` }} />
      <h2>{course.title}</h2>
      <p>{course.description}</p>
      <div className="tags">
        <span>{course.category}</span>
        <span>{course.level}</span>
        {course.rating && <span>★ {course.rating}</span>}
        {course.rating && <span>{course.students} students</span>}
      </div>
      <button className="btn" onClick={onEnroll}>Enroll Now</button>
    </>
  );
}

const faqs = [
  ['How do I find a course?', 'Open Courses, then search by keyword or filter by category and level.'],
  ['Where can I see my progress?', 'Your student dashboard shows overall progress and how far you are in each course.'],
  ['Can I learn on my phone?', 'Yes. Every page adapts to phones, tablets and computers.'],
  ['How do I get help?', 'Use the form on the Contact page or email support@deliciouslyinteractive.com.'],
];

export function FaqModal() {
  return (
    <>
      <h2 style={{ marginBottom: 12 }}>Frequently Asked Questions</h2>
      {faqs.map(([question, answer]) => (
        <details key={question}>
          <summary>{question}</summary>
          <p>{answer}</p>
        </details>
      ))}
    </>
  );
}

const readForm = (event) => {
  event.preventDefault();
  return Object.fromEntries(new FormData(event.currentTarget));
};

export function AddCourseModal() {
  const { courses, addCourse, closeModal } = useApp();
  const categories = [...new Set(courses.map((c) => c.category))];
  const onSubmit = (event) => {
    addCourse(readForm(event));
    closeModal();
  };
  return (
    <>
      <h2>Add Course</h2>
      <form onSubmit={onSubmit}>
        <label>Course title<input name="title" required /></label>
        <label>Short description<input name="description" required /></label>
        <label>Category<select name="category">{categories.map((c) => <option key={c}>{c}</option>)}</select></label>
        <label>Level<select name="level">{levels.map((l) => <option key={l}>{l}</option>)}</select></label>
        <button className="btn">Create Course</button>
      </form>
    </>
  );
}

export function AddStudentModal() {
  const { courses, addStudent, closeModal } = useApp();
  const onSubmit = (event) => {
    addStudent(readForm(event));
    closeModal();
  };
  return (
    <>
      <h2>Add Student</h2>
      <form onSubmit={onSubmit}>
        <label>Full name<input name="name" required /></label>
        <label>Course<select name="course">{courses.map((c) => <option key={c.id}>{c.title}</option>)}</select></label>
        <button className="btn">Add Student</button>
      </form>
    </>
  );
}

export function UploadVideoModal() {
  const { showToast, closeModal } = useApp();
  const onSubmit = (event) => {
    const { video } = readForm(event);
    // Send `video` to your storage service here.
    showToast(`"${video.name}" looks fine. Nothing was uploaded.`);
    closeModal();
  };
  return (
    <>
      <h2>Upload Video</h2>
      <p>Video storage isn't connected in this preview. You can pick a file to see how the form works.</p>
      <form onSubmit={onSubmit}>
        <label>Video file<input type="file" name="video" accept="video/*" required /></label>
        <button className="btn">Check Video</button>
      </form>
    </>
  );
}
