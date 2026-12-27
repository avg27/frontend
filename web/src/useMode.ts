import { useEffect, useMemo, useState } from 'react';
import { getStyles } from './incidents/styles';

export type Mode = 'auto' | 'light' | 'dark';
export const MODES: Record<Mode, string> = { auto: '자동', light: '라이트', dark: '다크' };
const KEY = 'incident-recovery-mode';

const read = (): Mode => {
  try {
    const saved = localStorage.getItem(KEY);
    return saved === 'light' || saved === 'dark' ? saved : 'auto';
  } catch {
    return 'auto';
  }
};
const query = () => window.matchMedia('(prefers-color-scheme: dark)');
const systemDark = () => (document.documentElement.dataset.theme ?? (query().matches ? 'dark' : 'light')) === 'dark';

/** 라이트·다크 모드. 자동은 기기 설정을 따라요. */
export function useMode() {
  const [mode, setMode] = useState(read);
  const [system, setSystem] = useState(systemDark);
  useEffect(() => {
    const update = () => setSystem(systemDark());
    const media = query();
    media.addEventListener('change', update);
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, { attributeFilter: ['data-theme'] });
    return () => {
      media.removeEventListener('change', update);
      observer.disconnect();
    };
  }, []);
  const isDark = mode === 'auto' ? system : mode === 'dark';
  const styles = useMemo(() => getStyles(isDark), [isDark]);
  const choose = (next: Mode) => {
    setMode(next);
    try {
      localStorage.setItem(KEY, next);
    } catch {
      // 저장할 수 없는 브라우저에서도 이번 화면에는 적용돼요.
    }
  };
  return { mode, choose, isDark, styles };
}
