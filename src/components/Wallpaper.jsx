import { motion, AnimatePresence } from 'motion/react';
import { WALLPAPERS } from '../os/wallpapers.js';
import { useOS } from '../os/store.jsx';
import './Wallpaper.css';

// Papel de parede vivo: bolhas de cor desfocadas que se movem devagar.
export function WallpaperArt({ id, animated = true }) {
  const wp = WALLPAPERS[id] ?? WALLPAPERS.aurora;
  return (
    <div className={`wp ${animated ? 'is-animated' : ''}`} style={{ background: wp.base }}>
      {wp.blobs.map((c, i) => (
        <span key={i} className={`wp-blob b${i}`} style={{ background: c }} />
      ))}
      <div className="wp-noise" />
    </div>
  );
}

export default function Wallpaper() {
  const { settings } = useOS();
  return (
    <div className="wp-root" aria-hidden="true">
      <AnimatePresence initial={false}>
        <motion.div
          key={settings.wallpaper}
          className="wp-layer"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.9 }}
        >
          <WallpaperArt id={settings.wallpaper} />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
