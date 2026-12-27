import React, { useMemo, useState } from 'react';
import { RadioButtonGroup, useTheme2 } from '@grafana/ui';
import { getStyles } from './styles';

type Mode = 'auto' | 'light' | 'dark';
const MODE_KEY = 'avg27-incidentrecovery-mode';
const MODES: Array<{ value: Mode; label: string }> = [
  { value: 'auto', label: '자동' },
  { value: 'light', label: '라이트' },
  { value: 'dark', label: '다크' },
];
const savedMode = (): Mode => MODES.find(({ value }) => value === localStorage.getItem(MODE_KEY))?.value ?? 'auto';

/** 라이트·다크 모드. 자동은 Grafana 설정을 따라요. */
export function useMode() {
  const theme = useTheme2();
  const [mode, setMode] = useState(savedMode);
  const isDark = mode === 'auto' ? theme.isDark : mode === 'dark';
  const styles = useMemo(() => getStyles(isDark), [isDark]);
  const picker = (
    <RadioButtonGroup
      aria-label="화면 모드"
      options={MODES}
      value={mode}
      onChange={(next) => {
        localStorage.setItem(MODE_KEY, next);
        setMode(next);
      }}
    />
  );
  return { theme, isDark, styles, picker };
}
