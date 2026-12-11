import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { profile } from '../data/profile.js';
import './System.css';

// Tela de bloqueio: relógio grande, avatar e "senha" digitada sozinha.
export default function LockScreen({ onUnlock }) {
  const [now, setNow] = useState(() => new Date());
  const [stage, setStage] = useState('idle'); // idle → typing → unlocking
  const [dots, setDots] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  // "digita" a senha e entra
  useEffect(() => {
    if (stage !== 'typing') return;
    if (dots >= 6) {
      const t = setTimeout(() => setStage('unlocking'), 220);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setDots((d) => d + 1), 70);
    return () => clearTimeout(t);
  }, [stage, dots]);

  useEffect(() => {
    if (stage !== 'unlocking') return;
    const t = setTimeout(onUnlock, 450);
    return () => clearTimeout(t);
  }, [stage, onUnlock]);

  useEffect(() => {
    const onKey = (e) => {
      if (stage === 'idle' && !e.metaKey && !e.ctrlKey) setStage('typing');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [stage]);

  const time = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const date = now.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <motion.div
      className="lock"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.06, filter: 'blur(10px)', transition: { duration: 0.5 } }}
      onClick={() => stage === 'idle' && setStage('typing')}
    >
      <motion.div
        className="lock-clock"
        initial={{ y: -30, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: 0.15 }}
      >
        <p className="lock-date">{date}</p>
        <p className="lock-time">{time}</p>
      </motion.div>

      <motion.div
        className="lock-user"
        initial={{ y: 30, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: 0.3 }}
      >
        <div className="lock-avatar">{profile.initials}</div>
        <p className="lock-name">{profile.name}</p>
        <div className="lock-pass">
          <AnimatePresence mode="wait">
            {stage === 'idle' ? (
              <motion.span key="hint" className="lock-hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                Clique ou pressione qualquer tecla para entrar
              </motion.span>
            ) : (
              <motion.span key="dots" className="lock-field" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
                {Array.from({ length: 6 }, (_, i) => (
                  <i key={i} className={i < dots ? 'on' : ''} />
                ))}
                {stage === 'unlocking' && <b className="lock-ok">✓</b>}
              </motion.span>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </motion.div>
  );
}
