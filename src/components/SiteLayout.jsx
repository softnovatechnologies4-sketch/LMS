import { Outlet } from 'react-router-dom';
import Footer from './Footer.jsx';
import Gradients from './Gradients.jsx';

// Wraps the public pages. Each page draws its own header inside its hero.
export default function SiteLayout() {
  return (
    <div id="site">
      <Gradients />
      <Outlet />
      <Footer />
    </div>
  );
}
