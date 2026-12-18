// The course catalogue. Add, edit or remove courses here.
// `image` is a file name in public/img, `badge` is the colour of the category label.
const violet = '#8a5cf6, #7240f0';
const soft = '#a78bf5, #8f74f0';

export const courses = [
  { id: 1, title: 'Web Development with React', description: 'Build modern web apps', category: 'Programming', level: 'Intermediate', rating: 4.8, students: '2.5k', image: 'c-react.webp', badge: violet },
  { id: 2, title: 'Artificial Intelligence Fundamentals', description: 'Explore the world of AI.', category: 'AI & Data Science', level: 'Beginner', rating: 4.7, students: '1.8k', image: 'c-ai.webp', badge: '#8a45f0, #6420e8' },
  { id: 3, title: 'UI/UX Design Masterclass', description: 'Design beautiful & usable', category: 'Design', level: 'Advanced', rating: 4.8, students: '1.2k', image: 'c-uiux.webp', badge: soft },
  { id: 4, title: 'Data Science Essentials', description: 'Analyze and visualize data.', category: 'Data Science', level: 'Intermediate', rating: 4.7, students: '1.6k', image: 'c-data.webp', badge: '#5a55f0, #4a6cf5' },
  { id: 5, title: 'Python Programming for Beginners', description: 'Start coding with Python.', category: 'Development', level: 'Beginner', rating: 4.9, students: '3k', image: 'c-python.webp', badge: violet },
  { id: 6, title: 'Digital Marketing Strategy', description: 'Grow your skills in digital marketing.', category: 'Marketing', level: 'Intermediate', rating: 4.6, students: '1.1k', image: 'c-marketing.webp', badge: soft },
  { id: 7, title: 'Business Analytics', description: 'Make data-driven decisions.', category: 'Business', level: 'Advanced', rating: 4.7, students: '900', image: 'c-business.webp', badge: soft },
  { id: 8, title: 'Effective Communication', description: 'Communicate with impact.', category: 'Soft Skills', level: 'Beginner', rating: 4.8, students: '700', image: 'c-comm.webp', badge: soft },
];

export const levels = ['Beginner', 'Intermediate', 'Advanced'];
