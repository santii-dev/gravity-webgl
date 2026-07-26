import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';

interface LoaderProps {
  /** Flips true once the Three.js scene has mounted its first frame. */
  ready: boolean;
  /** Called once the reveal animation finishes — hand control to the experience. */
  onDone: () => void;
}

// Spring-physics stagger for the loader UI (react-spring-like feel).
const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.16, delayChildren: 0.1 } },
};
const item = {
  hidden: { opacity: 0, y: 18, filter: 'blur(6px)' },
  show: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: { type: 'spring', stiffness: 90, damping: 15, mass: 1 },
  },
};

/**
 * Minimal premium pre-roll — UI only, no decorative spheres. A hairline progress
 * bar eases to ~92% on its own and only completes once the WebGL scene reports
 * ready, so the reveal genuinely waits for the 3D scene to mount. Then it fades
 * out quickly while the page underneath is already settling in.
 */
export default function Loader({ ready, onDone }: LoaderProps) {
  const [progress, setProgress] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const doneRef = useRef(false);
  const readyRef = useRef(ready);
  readyRef.current = ready;

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let value = 0;

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      if (readyRef.current && value >= 99.4) {
        value = 100;
      } else {
        const ceiling = readyRef.current ? 100 : 92;
        value += (ceiling - value) * (readyRef.current ? 6 : 1.7) * dt;
        if (value > ceiling) value = ceiling;
      }
      setProgress(value);

      if (value >= 99.9 && readyRef.current && !doneRef.current) {
        doneRef.current = true;
        // Disappear fast — the page is already animating in behind it.
        window.setTimeout(() => setLeaving(true), 140);
        window.setTimeout(() => onDone(), 140 + 520);
        return;
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [onDone]);

  const pct = Math.round(progress);

  return (
    <div className={`loader-root ${leaving ? 'is-leaving' : ''}`} aria-hidden={leaving}>
      <motion.div className="loader-content" variants={container} initial="hidden" animate="show">
        <motion.div className="loader-status" variants={item}>
          {pct < 100 ? 'Initializing particle field' : 'Launch sequence'}
        </motion.div>

        <motion.div className="loader-bar" variants={item}>
          <div className="loader-bar-fill" style={{ width: `${progress}%` }} />
        </motion.div>

        <motion.div className="loader-pct" variants={item}>
          {String(pct).padStart(3, '0')}%
        </motion.div>
      </motion.div>
    </div>
  );
}
