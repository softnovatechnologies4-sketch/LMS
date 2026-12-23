import { useEffect } from 'react';
import { business, pageFor, privatePaths } from '../seo.js';

// Keeps the <head> right while the visitor moves between pages: title, description,
// canonical link, social preview tags, and "noindex" on the dashboards.
// The first load already has them, written into each page's HTML by scripts/seo-build.mjs.

const SITE = (import.meta.env.VITE_SITE_URL || location.origin).replace(/\/+$/, '');

// Finds <tag key="name"> in the head (or adds it) and sets attr to value.
function setTag(tag, key, name, attr, value) {
  let el = document.head.querySelector(`${tag}[${key}="${name}"]`);
  if (!el) {
    el = document.createElement(tag);
    el.setAttribute(key, name);
    document.head.appendChild(el);
  }
  el.setAttribute(attr, value);
}

const meta = (key, name, value) => setTag('meta', key, name, 'content', value);

export function setPageMeta({ title, description, path, noindex = false }) {
  const url = SITE + path;
  document.title = title;
  meta('name', 'description', description);
  meta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large');
  meta('property', 'og:title', title);
  meta('property', 'og:description', description);
  meta('property', 'og:url', url);
  meta('name', 'twitter:title', title);
  meta('name', 'twitter:description', description);
  setTag('link', 'rel', 'canonical', 'href', url);
}

// For the page at pathname. Pages not in seo.js (a category, the dashboards) get a plain title;
// a category page then sets its own with setPageMeta once its name is known.
export function usePageMeta(pathname) {
  useEffect(() => {
    const page = pageFor(pathname);
    if (page) return setPageMeta(page);
    if (pathname.startsWith('/courses/')) return; // CategoryCourses sets its own
    const hidden = privatePaths.some((p) => pathname.startsWith(p.replace(/\/$/, '')));
    setPageMeta({ title: business.name, description: business.description, path: pathname, noindex: hidden });
  }, [pathname]);
}
