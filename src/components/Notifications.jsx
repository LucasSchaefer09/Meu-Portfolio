import { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useOS } from '../os/store.jsx';
import { AppIcon } from './AppIcon.jsx';
import './System.css';

function Toast({ n, onDismiss }) {
  useEffect(() => {
    if (!n.timeout) return;
    const t = setTimeout(() => onDismiss(n.id), n.timeout);
    return () => clearTimeout(t);
  }, [n, onDismiss]);

  return (
    <motion.div
      layout
      className="toast"
      initial={{ opacity: 0, x: 380 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 380, transition: { duration: 0.25 } }}
      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
      onClick={() => { n.onClick?.(); onDismiss(n.id); }}
    >
      <AppIcon id={n.icon || 'about'} size={34} />
      <div>
        <strong>{n.title}</strong>
        {n.body && <p>{n.body}</p>}
      </div>
      <span className="toast-time">agora</span>
    </motion.div>
  );
}

export default function Notifications() {
  const { notifications, dismiss } = useOS();
  return (
    <div className="toasts" aria-live="polite">
      <AnimatePresence>
        {notifications.map((n) => <Toast key={n.id} n={n} onDismiss={dismiss} />)}
      </AnimatePresence>
    </div>
  );
}
