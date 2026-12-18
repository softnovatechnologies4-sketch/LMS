import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Footer from './Footer.jsx';
import Gradients from './Gradients.jsx';
import SiteHeader from './SiteHeader.jsx';

const REVEAL = '.s-reveal';

// Fades sections in as they scroll into view. Elements are hidden only once JS
// has marked them, and the marker classes are removed after the animation so
// hover effects keep working.
function useScrollReveal(key) {
  useEffect(() => {
    if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const els = [...document.querySelectorAll(REVEAL)].filter((el) => el.getBoundingClientRect().top > innerHeight * 0.9);
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const el = e.target;
        io.unobserve(el);
        el.classList.add('rv-on');
        setTimeout(() => { el.classList.remove('rv', 'rv-on'); el.style.removeProperty('--rv-d'); }, 900);
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    els.forEach((el) => {
      const i = [...el.parentElement.children].indexOf(el);
      el.style.setProperty('--rv-d', `${Math.min(i, 4) * 70}ms`);
      el.classList.add('rv');
      io.observe(el);
    });
    return () => { io.disconnect(); els.forEach((el) => el.classList.remove('rv', 'rv-on')); };
  }, [key]);
}

// Wraps the public pages: sticky header, page content, footer.
export default function SiteLayout() {
  const { pathname } = useLocation();
  useScrollReveal(pathname);
  return (
    <div id="site" className="s-site">
      <Gradients />
      <SiteHeader />
      <Outlet />
      <Footer />
    </div>
  );
}
