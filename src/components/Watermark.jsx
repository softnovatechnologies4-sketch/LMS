import { useEffect, useRef, useState } from 'react';
import { useLang } from '../i18n/LangContext.jsx';

// The watermark's look. Every rule is set inline with !important, so a stylesheet added
// through Inspect Element cannot hide it.
const LOOK = {
  position: 'absolute',
  'z-index': '2147483000',
  'pointer-events': 'none',
  'user-select': 'none',
  display: 'block',
  visibility: 'visible',
  opacity: '0.5',
  margin: '0',
  padding: '0',
  width: 'max-content',
  'max-width': '70%',
  color: '#ffffff',
  'font': '600 clamp(10px, 2.1cqw, 18px)/1.35 system-ui, sans-serif',
  'text-align': 'left',
  'text-shadow': '0 0 3px #000, 0 1px 2px #000',
  'white-space': 'normal',
  'overflow-wrap': 'anywhere',
  transition: 'opacity .3s',
};

const MOVE_EVERY = 4000; // ms between jumps to a new spot
const CHECK_EVERY = 1000; // ms between tamper checks

// Puts the viewer's details over the video and moves them to a new random spot every few
// seconds, so they show in any screen recording or phone video and cannot be cropped out.
// If the text is removed, hidden or changed (for example in Inspect Element), the video
// pauses and the text comes back at once.
function useWatermark(stageRef, videoRef, lines) {
  const text = lines.join('\n');
  useEffect(() => {
    const stage = stageRef.current;
    const rows = text ? text.split('\n') : [];
    if (!stage || !rows.length) return undefined;
    let mark = null;

    const move = () => {
      if (!mark) return;
      const x = Math.random();
      // Kept off the bottom strip, so it does not sit on the play controls.
      const y = Math.random() * 0.82;
      mark.style.setProperty('left', `${(x * 100).toFixed(1)}%`, 'important');
      mark.style.setProperty('top', `${(y * 100).toFixed(1)}%`, 'important');
      mark.style.setProperty('transform', `translate(-${(x * 100).toFixed(1)}%, -${(y * 100).toFixed(1)}%)`, 'important');
    };

    const make = () => {
      mark?.remove();
      mark = document.createElement('div');
      mark.setAttribute('aria-hidden', 'true');
      rows.forEach((row) => {
        const line = document.createElement('div');
        line.textContent = row;
        mark.append(line);
      });
      Object.entries(LOOK).forEach(([key, value]) => mark.style.setProperty(key, value, 'important'));
      move();
      stage.append(mark);
    };

    const intact = () => {
      if (!mark?.isConnected || mark.parentNode !== stage) return false;
      if (mark.children.length !== rows.length || [...mark.children].some((line, i) => line.textContent !== rows[i])) return false;
      const video = videoRef.current;
      if (video && video.parentNode !== stage) return false;
      const look = getComputedStyle(mark);
      if (look.display === 'none' || look.visibility !== 'visible' || Number(look.opacity) < 0.3) return false;
      if (look.position !== 'absolute' || parseFloat(look.fontSize) < 9) return false;
      if (look.color.replace(/\s/g, '') !== 'rgb(255,255,255)') return false;
      const box = mark.getBoundingClientRect();
      const area = stage.getBoundingClientRect();
      if (box.width < 30 || box.height < 8) return false;
      if (box.right < area.left || box.left > area.right || box.bottom < area.top || box.top > area.bottom) return false;
      return true;
    };

    const check = () => {
      if (intact()) return;
      videoRef.current?.pause();
      make();
    };

    make();
    const watcher = new MutationObserver(check);
    watcher.observe(stage, { childList: true, subtree: true, attributes: true, characterData: true });
    const headWatcher = new MutationObserver(check);
    headWatcher.observe(document.head, { childList: true, subtree: true, characterData: true });
    const mover = setInterval(move, MOVE_EVERY);
    const checker = setInterval(check, CHECK_EVERY);
    return () => {
      watcher.disconnect();
      headWatcher.disconnect();
      clearInterval(mover);
      clearInterval(checker);
      mark?.remove();
      mark = null;
    };
  }, [stageRef, videoRef, text]);
}

// Keeps the video inside the stage at all times: full screen and picture-in-picture of the
// video alone would leave the watermark behind, so only the whole stage may go full screen.
function useStageOnly(stageRef, videoRef) {
  const [full, setFull] = useState(false);
  useEffect(() => {
    const video = videoRef.current;
    const onChange = () => {
      const el = document.fullscreenElement || document.webkitFullscreenElement;
      if (el && el !== stageRef.current) {
        (document.exitFullscreen || document.webkitExitFullscreen)?.call(document);
        video?.pause();
      }
      setFull(Boolean(el) && el === stageRef.current);
    };
    // iPhone plays videos full screen on its own player, without the watermark.
    const onIosFull = () => {
      video?.pause();
      video?.webkitExitFullscreen?.();
    };
    const onPip = () => {
      document.exitPictureInPicture?.().catch(() => {});
      video?.pause();
    };
    document.addEventListener('fullscreenchange', onChange);
    document.addEventListener('webkitfullscreenchange', onChange);
    video?.addEventListener('webkitbeginfullscreen', onIosFull);
    video?.addEventListener('enterpictureinpicture', onPip);
    return () => {
      document.removeEventListener('fullscreenchange', onChange);
      document.removeEventListener('webkitfullscreenchange', onChange);
      video?.removeEventListener('webkitbeginfullscreen', onIosFull);
      video?.removeEventListener('enterpictureinpicture', onPip);
    };
  }, [stageRef, videoRef]);

  const canFull = Boolean(document.fullscreenEnabled || document.webkitFullscreenEnabled);
  const toggle = () => {
    const el = stageRef.current;
    if (!el) return;
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    } else {
      (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el);
    }
  };
  return { full, canFull, toggle };
}

// A video with the viewer's name, email, phone and address moving over it.
export default function ProtectedVideo({ viewer, videoRef, children }) {
  const { t } = useLang();
  const stageRef = useRef(null);
  const lines = [viewer?.name, viewer?.email, viewer?.phone, viewer?.address?.replace(/\s*\n\s*/g, ', ')]
    .map((line) => (line || '').trim())
    .filter(Boolean);
  useWatermark(stageRef, videoRef, lines);
  const { full, canFull, toggle } = useStageOnly(stageRef, videoRef);

  return (
    <div className="vm__stage" ref={stageRef} onContextMenu={(e) => e.preventDefault()}>
      {children}
      {canFull && (
        <button type="button" className="vm__full" onClick={toggle} aria-label={t(full ? 'Exit full screen' : 'Full screen')} title={t(full ? 'Exit full screen' : 'Full screen')}>
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            {full
              ? <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
              : <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />}
          </svg>
        </button>
      )}
    </div>
  );
}
