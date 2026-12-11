import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { profile } from '../data/profile.js';
import { Logo } from './AppIcon.jsx';
import './System.css';

const KEY = 'lucasos:small-ok';
const isSmall = () => window.innerWidth < 760 || window.innerHeight < 520;

// O LucasOS foi pensado para computador. Em telas pequenas, oferece os links diretos
// e deixa a pessoa continuar mesmo assim.
export default function SmallScreen() {
  const [show, setShow] = useState(() => isSmall() && !sessionStorage.getItem(KEY));

  useEffect(() => {
    const onResize = () => setShow(isSmall() && !sessionStorage.getItem(KEY));
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  function dismiss() {
    sessionStorage.setItem(KEY, '1');
    setShow(false);
  }

  return (
    <AnimatePresence>
      {show && (
        <motion.div className="ss-root" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-label="Aviso de tela pequena">
          <motion.div
            className="ss-card"
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 260, damping: 26, delay: 0.1 }}
          >
            <Logo size={48} color="#f5f5f7" />
            <h1>Olá! Eu sou o {profile.name.split(' ')[0]} 👋</h1>
            <p>
              Este portfólio é um sistema operacional de verdade, com janelas, dock e apps, e foi feito para telas grandes.
              Para a experiência completa, abra no computador.
            </p>
            <div className="ss-links">
              <a href={profile.links.resume} target="_blank" rel="noopener">Ver currículo (PDF)</a>
              <a href={profile.links.linkedin} target="_blank" rel="noopener">LinkedIn</a>
              <a href={profile.links.github} target="_blank" rel="noopener">GitHub</a>
              <a href={`mailto:${profile.email}`}>{profile.email}</a>
            </div>
            <button className="ss-go" onClick={dismiss}>Continuar mesmo assim</button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
