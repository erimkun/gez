import React, { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface SplashProps {
  onComplete?: () => void;
  duration?: number;
}

const IMAGES = [
  { src: new URL('/kizkulesi.png', import.meta.url).href, alt: 'Kız Kulesi silüeti' },
  { src: new URL('/beylerbeyi.png', import.meta.url).href, alt: 'Beylerbeyi Sarayı silüeti' },
  { src: new URL('/kisikli.png', import.meta.url).href, alt: 'Boğaz silueti' },
];

export default function Splash({ onComplete, duration = 6000 }: SplashProps) {
  const [index, setIndex] = useState(0);
  const intervalMs = Math.max(800, Math.floor(duration / IMAGES.length));

  useEffect(() => {
    // Preload images
    IMAGES.forEach(img => {
      const i = new Image();
      i.src = img.src;
    });
  }, []);

  const prefersReduced = useMemo(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    []
  );

  useEffect(() => {
    if (prefersReduced) {
      const t = window.setTimeout(() => onComplete?.(), 700);
      return () => clearTimeout(t);
    }

    const iv = window.setInterval(() => {
      setIndex(prev => (prev + 1) % IMAGES.length);
    }, intervalMs);

    const t = window.setTimeout(() => {
      onComplete?.();
    }, duration);

    return () => {
      clearInterval(iv);
      clearTimeout(t);
    };
  }, [intervalMs, duration, onComplete, prefersReduced]);

  return (
    <AnimatePresence>
      <motion.div
        className="splash-root"
        initial={{ opacity: 1 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.8 }}
        role="dialog"
        aria-label="Giriş animasyonu"
      >
        <div className="splash-bg" aria-hidden>
          {IMAGES.map((img, i) => (
            <motion.img
              key={img.src}
              src={img.src}
              alt={i === index ? img.alt : ''}
              className="splash-img"
              style={{ zIndex: i === index ? 1 : 0 }}
              initial={{ opacity: 0 }}
              animate={{ opacity: i === index ? 1 : 0 }}
              transition={prefersReduced ? { duration: 0 } : { duration: 1 }}
              loading={i === 0 ? 'eager' : 'lazy'}
            />
          ))}
        </div>

        <div className="splash-overlay">
          <h1 className="splash-title">Üsküdar Gezi Rotası</h1>
          <p className="splash-sub">Şehrin güzelliklerini keşfet</p>
        </div>

        <style>{`
.splash-root { position: fixed; inset: 0; display: flex; align-items: center; justify-content: center; background: #021324; z-index: 9999; }
.splash-bg { position: absolute; inset: 0; overflow: hidden; display: block; }
.splash-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transform-origin: center;
  filter: saturate(0.95) contrast(0.95) brightness(0.95);
}
.splash-overlay {
  position: relative;
  z-index: 20;
  text-align: center;
  color: white;
  text-shadow: 0 6px 18px rgba(0,0,0,0.65);
  pointer-events: none;
}
.splash-title { font-size: clamp(22px, 5vw, 56px); font-weight: 800; margin: 0; letter-spacing: 0.02em; }
.splash-sub { margin-top: 8px; opacity: .95; font-size: clamp(12px, 2vw, 18px); }
@media (prefers-reduced-motion: reduce) {
  .splash-img { transition: none !important; animation: none !important; }
}
`}</style>
      </motion.div>
    </AnimatePresence>
  );
}