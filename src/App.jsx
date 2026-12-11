import { useCallback } from 'react';
import { AnimatePresence, MotionConfig } from 'motion/react';
import { OSProvider, useOS } from './os/store.jsx';
import Wallpaper from './components/Wallpaper.jsx';
import Boot from './components/Boot.jsx';
import LockScreen from './components/LockScreen.jsx';
import Desktop from './components/Desktop.jsx';
import SmallScreen from './components/SmallScreen.jsx';

function Shell() {
  const { phase, setPhase } = useOS();
  const bootDone = useCallback(() => {
    sessionStorage.setItem('lucasos:booted', '1');
    setPhase('lock');
  }, [setPhase]);
  const unlock = useCallback(() => setPhase('desktop'), [setPhase]);

  return (
    <>
      <Wallpaper />
      {phase === 'desktop' && <Desktop />}
      <AnimatePresence>
        {phase === 'boot' && <Boot key="boot" onDone={bootDone} />}
        {phase === 'lock' && <LockScreen key="lock" onUnlock={unlock} />}
      </AnimatePresence>
      <SmallScreen />
    </>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <OSProvider>
        <Shell />
      </OSProvider>
    </MotionConfig>
  );
}
