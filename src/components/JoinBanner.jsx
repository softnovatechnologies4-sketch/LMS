import { useApp } from '../context/AppContext.jsx';
import Icon from './Icon.jsx';
import { LoginModal } from './modals.jsx';

export default function JoinBanner() {
  const { openModal } = useApp();
  return (
    <section className="ban join">
      <div>
        <h2>Join thousands of learners<br />and take the next step in your<br />learning journey!</h2>
        <button className="btn" onClick={() => openModal(<LoginModal />)}>Get Started <Icon name="arrow" /></button>
      </div>
    </section>
  );
}
