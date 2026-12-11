import { useEffect } from 'react';
import { motion } from 'motion/react';
import { Logo } from './AppIcon.jsx';
import './System.css';

// Tela de inicialização: logo + barra de progresso.
export default function Boot({ onDone }) {
  useEffect(() => {
    const t = setTimeout(onDone, 2600);
    const skip = (e) => (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') && onDone();
    window.addEventListener('keydown', skip);
    return () => { clearTimeout(t); window.removeEventListener('keydown', skip); };
  }, [onDone]);

  return (
    <motion.div
      className="boot"
      exit={{ opacity: 0, transition: { duration: 0.6 } }}
      onClick={onDone}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      >
        <Logo size={84} color="#f5f5f7" />
      </motion.div>
      <div className="boot-bar">
        <motion.span
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 2.2, ease: [0.65, 0, 0.35, 1], delay: 0.3 }}
        />
      </div>
    </motion.div>
  );
}
