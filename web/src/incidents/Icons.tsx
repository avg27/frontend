import { StepState } from '../api/incidents';

const line = { fill: 'none', stroke: '#fff', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

export const ToneIcon = ({ tone }: { tone: 'bad' | 'busy' | 'good' }) => (
  <svg viewBox="0 0 20 20" width="17" height="17" aria-hidden="true">
    <path {...line} d={{ good: 'm5 10.5 3.5 3.5L15 7', bad: 'M10 5v6m0 3.500v.1', busy: 'M10 5v5l3 2' }[tone]} />
  </svg>
);

export const StepIcon = ({ state }: { state: StepState }) => (
  <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
    {state === 'passed' && (
      <>
        <circle cx="10" cy="10" r="9.5" fill="var(--good-fill)" />
        <path {...line} d="m5.8 10.3 2.9 2.9 5.600-6.300" />
      </>
    )}
    {state === 'failed' && (
      <>
        <circle cx="10" cy="10" r="9.5" fill="var(--bad-fill)" />
        <path {...line} d="m7 7 6 6m0-6-6 6" />
      </>
    )}
    {(state === 'waiting' || state === 'running') && (
      <circle
        cx="10"
        cy="10"
        r="8.7"
        fill={state === 'running' ? 'var(--accent)' : 'none'}
        fillOpacity="0.35"
        stroke={state === 'running' ? 'var(--accent)' : 'var(--sub)'}
        strokeWidth="1.5"
      />
    )}
  </svg>
);

const MENU_PATHS = {
  incidents: 'M10 3.500 17.500 16.500h-15zM10 8.500v3.500m0 2.300v.1',
  deploys: 'M10 13V3.500m0 0L6.500 7M10 3.500 13.500 7M3.500 12.500v3.500h13v-3.500',
  jobs: 'M7.500 5.500h9M7.500 10h9M7.500 14.500h9M3.500 5.500h.1M3.500 10h.1M3.500 14.500h.1',
  preferences: 'M3 6.500h7m4 0h3M3 13.500h3m4 0h7M12 4.500v4M8 11.500v4',
};

export const MenuIcon = ({ name }: { name: keyof typeof MENU_PATHS }) => (
  <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
    <path {...line} stroke="currentColor" strokeWidth={1.6} d={MENU_PATHS[name]} />
  </svg>
);
