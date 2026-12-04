import { useEffect, useState } from 'react';
import { ActiveInputMode, InputModeSetting } from '../game/types';

function detectInitialMode(): ActiveInputMode {
  if (typeof window === 'undefined') return 'desktop';
  const coarsePointer = window.matchMedia?.('(pointer: coarse)')?.matches ?? false;
  const hasTouch = navigator.maxTouchPoints > 0;
  const smallViewport = window.innerWidth <= 860;
  if (coarsePointer || (hasTouch && smallViewport)) {
    return 'touch';
  }
  return 'desktop';
}

export function useInputDetector(setting: InputModeSetting): ActiveInputMode {
  const [detected, setDetected] = useState<ActiveInputMode>(detectInitialMode);

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        setDetected('touch');
      } else if (e.pointerType === 'mouse') {
        setDetected('desktop');
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      // Ignore modifier-only or system keys
      if (['Control', 'Alt', 'Meta', 'Shift', 'Escape'].includes(e.key)) return;
      setDetected('desktop');
    };

    const onTouchStart = () => {
      setDetected('touch');
    };

    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('keydown', onKeyDown, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });

    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('touchstart', onTouchStart);
    };
  }, []);

  if (setting === 'desktop') return 'desktop';
  if (setting === 'touch') return 'touch';
  return detected;
}
