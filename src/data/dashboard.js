// Sample data for both dashboards. Replace it with data from your backend.

// ---------- student ----------
// Every student account. `access` lists the course ids the admin has opened for them; a student
// sees only those courses. `progress` is how far they are in each one (0-100).
export const students = [
  { id: 's1', name: 'Nisal Amarasekara', email: 'nisal@example.com', photo: 'p-nisal.webp', access: [1, 2, 3, 4], progress: { 1: 60, 2: 25, 3: 100, 4: 0 } },
  { id: 's2', name: 'Kasun Perera', email: 'kasun@example.com', photo: 'p-kasun.webp', access: [1, 5], progress: { 1: 40 } },
  { id: 's3', name: 'Dilhani Fernando', email: 'dilhani@example.com', photo: 'p-dilhani.webp', access: [2], progress: { 2: 15 } },
  { id: 's4', name: 'Sanjaya Silva', email: 'sanjaya@example.com', photo: 'p-sanjaya.webp', access: [4, 7], progress: {} },
  { id: 's5', name: 'Tharushi Jayasinghe', email: 'tharushi@example.com', photo: null, access: [3], progress: {} },
  { id: 's6', name: 'Ravindu Wickramasinghe', email: 'ravindu@example.com', photo: null, access: [], progress: {} },
];

// The student who is signed in on the student dashboard.
export const signedInStudent = 's1';

export const activity = [
  { id: 1, icon: 'playRound', text: 'Watched: React Hooks', time: '2 hours ago' },
  { id: 2, icon: 'check', text: 'Completed: JavaScript Basics', time: '1 day ago' },
  { id: 3, icon: 'calendar', text: 'Enrolled in: UI/UX Design', time: '2 days ago' },
];

export const notifications = [
  { id: 1, text: 'New lesson in Web Development with React', time: 'Today' },
  { id: 2, text: 'Your UI/UX Design Masterclass certificate is ready', time: 'Yesterday' },
];

// ---------- admin ----------
export const totalCourses = 12;

// Keyed by number of days
export const stats = {
  7: { newCourses: '+1 new', students: '312', studentsUp: '+4%', views: '11.2K', viewsUp: '+6%', completion: '70%', completionUp: '+1%' },
  30: { newCourses: '+2 new', students: '1,248', studentsUp: '+12%', views: '48.6K', viewsUp: '+18%', completion: '72%', completionUp: '+5%' },
  90: { newCourses: '+4 new', students: '2,980', studentsUp: '+21%', views: '139K', viewsUp: '+26%', completion: '69%', completionUp: '+3%' },
};

export const enrollments = [
  { id: 1, name: 'Kasun Perera', course: 'React Course', time: '2 min ago', photo: 'p-kasun.webp' },
  { id: 2, name: 'Dilhani Fernando', course: 'AI Fundamentals', time: '5 min ago', photo: 'p-dilhani.webp' },
  { id: 3, name: 'Sanjaya Silva', course: 'Data Science', time: '10 min ago', photo: 'p-sanjaya.webp' },
  { id: 4, name: 'Tharushi Jayasinghe', course: 'UI/UX Design', time: '25 min ago', photo: null },
  { id: 5, name: 'Ravindu Wickramasinghe', course: 'Python Basics', time: '1 hour ago', photo: null },
];

export const messages = [
  { id: 1, name: 'Dilhani Fernando', text: 'Can I switch to the next batch?', time: '9:12' },
  { id: 2, name: 'Kasun Perera', text: 'The React Hooks video is very clear, thank you.', time: '8:40' },
  { id: 3, name: 'Sanjaya Silva', text: 'Where do I download my certificate?', time: 'Yesterday' },
];

// Views in thousands. There is one point per label plus one point between each pair.
// `highlight` is the point shown before the mouse moves over the chart.
export const chartData = {
  week: { name: 'This Week', labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], values: [1.2, 1.88, 1.65, 2.4, 2.8, 2.3, 2, 2.6, 3.1, 2.75, 3.15, 2.95, 3.5], highlight: 4 },
  month: { name: 'This Month', labels: ['Wk 1', 'Wk 2', 'Wk 3', 'Wk 4'], values: [1.6, 2.1, 1.9, 2.6, 3, 2.8, 3.4], highlight: 4 },
  year: { name: 'This Year', labels: ['Jan', 'Mar', 'May', 'Jul', 'Sep', 'Nov'], values: [0.9, 1.2, 1.5, 1.4, 1.9, 2.3, 2.1, 2.7, 3, 2.9, 3.6], highlight: 8 },
};

