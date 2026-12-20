import { smallImage } from '../lib/cloudinary.js';

// Shared course helpers. The courses themselves are in Firestore, and their categories too
// (the admin manages them under Admin -> Categories).

export const levels = ['Beginner', 'Intermediate', 'Advanced'];

// The categories the site starts with; the admin adds them with one click on the Categories page.
export const starterCategories = [
  { name: 'Trading', nameSi: 'ට්‍රේඩිං' },
  { name: 'Fiverr', nameSi: 'Fiverr' },
];

// The picture for a course: an uploaded thumbnail (a smaller copy from Cloudinary), or a file from public/img.
export const courseImage = (course) => (course.thumb ? smallImage(course.thumb) : course.image ? `/img/${course.image}` : '/img/logo.webp');

// "4:32:10" -> seconds
export const seconds = (clock = '') => clock.split(':').reduce((sum, part) => sum * 60 + (Number(part) || 0), 0);
