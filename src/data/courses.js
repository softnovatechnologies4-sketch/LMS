import { smallImage } from '../lib/cloudinary.js';

// Sample catalogue. The live courses are in Firestore; the admin can copy these in once with
// "Add sample courses" on the Courses page (they have pictures in public/img but no videos yet).
// `image` is a file name in public/img, `duration` is the video length.
const violet = '#22d157, #1fbc4e';
const soft = '#36de69, #25db5c';

export const courses = [
  { id: 1, title: 'Web Development with React', description: 'Build modern web apps', category: 'Programming', level: 'Intermediate', rating: 4.8, students: '2.5k', duration: '4:32:10', image: 'c-react.webp', badge: violet },
  { id: 2, title: 'Artificial Intelligence Fundamentals', description: 'Explore the world of AI.', category: 'AI & Data Science', level: 'Beginner', rating: 4.7, students: '1.8k', duration: '3:18:45', image: 'c-ai.webp', badge: '#1fbf4f, #1ba344' },
  { id: 3, title: 'UI/UX Design Masterclass', description: 'Design beautiful & usable', category: 'Design', level: 'Advanced', rating: 4.8, students: '1.2k', duration: '5:05:30', image: 'c-uiux.webp', badge: soft },
  { id: 4, title: 'Data Science Essentials', description: 'Analyze and visualize data.', category: 'Data Science', level: 'Intermediate', rating: 4.7, students: '1.6k', duration: '2:47:12', image: 'c-data.webp', badge: '#21c953, #1ae6c4' },
  { id: 5, title: 'Python Programming for Beginners', description: 'Start coding with Python.', category: 'Development', level: 'Beginner', rating: 4.9, students: '3k', duration: '3:56:08', image: 'c-python.webp', badge: violet },
  { id: 6, title: 'Digital Marketing Strategy', description: 'Grow your skills in digital marketing.', category: 'Marketing', level: 'Intermediate', rating: 4.6, students: '1.1k', duration: '2:12:40', image: 'c-marketing.webp', badge: soft },
  { id: 7, title: 'Business Analytics', description: 'Make data-driven decisions.', category: 'Business', level: 'Advanced', rating: 4.7, students: '900', duration: '1:58:25', image: 'c-business.webp', badge: soft },
  { id: 8, title: 'Effective Communication', description: 'Communicate with impact.', category: 'Soft Skills', level: 'Beginner', rating: 4.8, students: '700', duration: '1:24:50', image: 'c-comm.webp', badge: soft },
];

export const levels = ['Beginner', 'Intermediate', 'Advanced'];

// Suggested categories in the Add course panel (the admin can also type a new one).
export const categories = [...new Set(courses.map((c) => c.category))];

// The picture for a course: an uploaded thumbnail (a smaller copy from Cloudinary), or a file from public/img.
export const courseImage = (course) => (course.thumb ? smallImage(course.thumb) : `/img/${course.image}`);

// "4:32:10" -> seconds
export const seconds = (clock = '') => clock.split(':').reduce((sum, part) => sum * 60 + (Number(part) || 0), 0);
