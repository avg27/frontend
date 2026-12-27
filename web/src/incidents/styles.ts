import { css, keyframes } from '@emotion/css';

const light = `
  color-scheme: light;
  --page: #f7f7f9; --card: #ffffff; --side: #ebebef; --line: #e2e2e6; --edge: #dcdce1;
  --ink: #1d1d1f; --sub: #636368; --accent: #0068d9; --button: #e4e4e8; --field: #ffffff; --hover: #dfdfe4;
  --good: #1c7a35; --bad: #cf1322; --good-fill: #1f8a3d; --bad-fill: #d5412b; --busy-fill: #0068d9; --grid: #e8e8ec;
`;
const dark = `
  color-scheme: dark;
  --page: #1c1c1e; --card: #2a2a2d; --side: #242427; --line: #3b3b3f; --edge: #3b3b3f;
  --ink: #f5f5f7; --sub: #ababb1; --accent: #0a6fe0; --button: #46464b; --field: #38383c; --hover: #333337;
  --good: #4cd06f; --bad: #ff8078; --good-fill: #23853f; --bad-fill: #cf4431; --busy-fill: #0a6fe0; --grid: #3a3a3e;
`;

const spin = keyframes({ to: { transform: 'rotate(1turn)' } });
const NARROW = '@container incident (max-width: 720px)';

export const getStyles = (isDark: boolean) => ({
  root: css`
    min-height: 100vh;
    background: var(--page);
    ${isDark ? dark : light}
    container: incident / inline-size;
    color: var(--ink);
    font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif;
    font-size: 14px;
    line-height: 1.5;
    word-break: keep-all;
    overflow-wrap: anywhere;
    h1,
    h2,
    p,
    ul,
    dl,
    dd {
      margin: 0;
    }
    ul {
      padding: 0;
      list-style: none;
    }
    button,
    input,
    select,
    textarea {
      font: inherit;
      color: inherit;
    }
    :is(button, input, select, textarea, summary, svg):focus-visible {
      outline: 2px solid ${isDark ? '#6cb2ff' : '#0068d9'};
      outline-offset: 2px;
    }
  `,
  side: css`
    background: var(--side);
    border-right: 1px solid var(--edge);
    padding: 18px 12px;
    h2 {
      margin: 0 10px 12px;
      font-size: 16px;
    }
    ${NARROW} {
      border-right: 0;
      border-bottom: 1px solid var(--edge);
    }
  `,
  field: css`
    width: 100%;
    min-height: 36px;
    padding: 0 14px;
    border: 1px solid var(--edge);
    border-radius: 99px;
    background: var(--field);
    &::placeholder {
      color: var(--sub);
    }
  `,
  filters: css`
    margin: 8px 0 12px;
    summary {
      padding: 4px 10px;
      color: var(--sub);
      font-weight: 600;
      cursor: pointer;
    }
    label {
      display: grid;
      grid-template-columns: 44px minmax(0, 1fr);
      align-items: center;
      padding: 3px 0 3px 10px;
    }
    select {
      min-height: 32px;
      border: 1px solid var(--edge);
      border-radius: 8px;
      background: var(--field);
      padding: 0 6px;
      min-width: 0;
    }
  `,
  list: css`
    ${NARROW} {
      display: flex;
      gap: 6px;
      overflow-x: auto;
      padding-bottom: 4px;
    }
  `,
  item: css`
    display: grid;
    grid-template-columns: 28px minmax(0, 1fr);
    gap: 0 10px;
    align-items: center;
    width: 100%;
    min-height: 50px;
    padding: 5px 10px;
    border: 0;
    border-radius: 12px;
    background: none;
    text-align: left;
    &:hover {
      background: var(--hover);
    }
    b {
      display: block;
      font-weight: 500;
      line-height: 1.35;
    }
    small {
      display: block;
      font-size: 13px;
      line-height: 1.35;
      color: var(--sub);
    }
    &[aria-current] {
      background: var(--accent);
      color: #fff;
      small {
        color: #e9f2fe;
      }
    }
    ${NARROW} {
      width: auto;
      flex: none;
    }
  `,
  icon: css`
    display: grid;
    place-items: center;
    width: 28px;
    height: 28px;
    border-radius: 8px;
    color: #fff;
    background: var(--bad-fill);
    &[data-tone='good'] {
      background: var(--good-fill);
    }
    &[data-tone='busy'] {
      background: var(--busy-fill);
      box-shadow: inset 0 0 0 1px #ffffff40;
    }
  `,
  bar: css`
    position: sticky;
    top: 0;
    z-index: 2;
    display: flex;
    align-items: center;
    gap: 12px;
    max-width: 900px;
    min-height: 60px;
    margin: 0 auto;
    padding: 0 26px;
    background: var(--page);
    b {
      font-size: 16px;
      margin-right: auto;
    }
  `,
  actions: css`
    display: flex;
    gap: 8px;
    ${NARROW} {
      position: sticky;
      bottom: 10px;
      z-index: 3;
      margin: 0 12px 12px;
      padding: 8px;
      border-radius: 99px;
      background: var(--card);
      box-shadow:
        0 0 0 1px var(--edge),
        0 6px 24px #0004;
      button:first-child {
        flex: 1;
      }
    }
  `,
  primary: css`
    min-height: 38px;
    padding: 0 16px;
    border: 0;
    border-radius: 99px;
    background: var(--accent);
    color: #fff !important;
    font-weight: 600 !important;
    white-space: nowrap;
    &:active {
      transform: scale(0.97);
    }
    &:disabled {
      opacity: 0.6;
    }
  `,
  secondary: css`
    min-height: 38px;
    padding: 0 16px;
    border: 0;
    border-radius: 99px;
    background: var(--button);
    font-weight: 600 !important;
    white-space: nowrap;
    &:active {
      transform: scale(0.97);
    }
  `,
  busy: css`
    display: flex;
    align-items: center;
    gap: 8px;
    &::before {
      content: '';
      width: 14px;
      height: 14px;
      border: 2px solid var(--line);
      border-top-color: var(--accent);
      border-radius: 50%;
      animation: ${spin} 0.9s linear infinite;
    }
    @media (prefers-reduced-motion: reduce) {
      &::before {
        animation-duration: 4s;
      }
    }
  `,
  body: css`
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px 18px;
    max-width: 900px;
    margin: 0 auto;
    padding: 0 20px 28px;
    ${NARROW} {
      grid-template-columns: minmax(0, 1fr);
      padding: 0 12px 20px;
    }
  `,
  wide: css`
    grid-column: 1 / -1;
  `,
  group: css`
    h2 {
      margin: 0 6px 6px;
      font-size: 14px;
      font-weight: 700;
    }
  `,
  card: css`
    padding: 6px 16px;
    border: 1px solid var(--line);
    border-radius: 16px;
    background: var(--card);
    > ul + p,
    > p + ul,
    > dl + p {
      border-top: 1px solid var(--line);
    }
  `,
  hero: css`
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 4px 16px;
    align-items: center;
    padding: 16px;
    h1 {
      font-size: 21px;
      font-weight: 700;
      line-height: 1.35;
      letter-spacing: -0.02em;
    }
    > span {
      font-weight: 600;
    }
    ${NARROW} {
      grid-template-columns: minmax(0, 1fr);
    }
  `,
  row: css`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 4px 14px;
    min-height: 38px;
    padding: 6px 0;
    & + & {
      border-top: 1px solid var(--line);
    }
    > :last-child {
      text-align: right;
    }
    dt {
      flex: none;
    }
  `,
  step: css`
    display: grid;
    grid-template-columns: 18px minmax(0, 1fr) auto;
    gap: 9px;
    align-items: center;
    min-height: 36px;
    & + & {
      border-top: 1px solid var(--line);
    }
  `,
  evidence: css`
    padding: 8px 0;
    & + & {
      border-top: 1px solid var(--line);
    }
    summary {
      color: ${isDark ? '#7dbaff' : '#0062cc'};
      cursor: pointer;
      width: fit-content;
    }
    pre {
      margin: 6px 0 0;
      padding: 8px 10px;
      border: 0;
      border-radius: 8px;
      background: var(--page);
      color: inherit;
      font-size: 13px;
      white-space: pre-wrap;
    }
  `,
  log: css`
    max-height: 260px;
    overflow: auto;
  `,
  time: css`
    display: grid;
    grid-template-columns: 66px minmax(0, 1fr) auto;
    gap: 12px;
    align-items: center;
    width: calc(100% + 16px);
    min-height: 38px;
    margin: 0 -8px;
    padding: 6px 8px;
    border: 0;
    border-radius: 8px;
    background: none;
    text-align: left;
    font-variant-numeric: tabular-nums;
    &:hover,
    &[aria-pressed='true'] {
      background: var(--page);
    }
  `,
  sub: css`
    color: var(--sub);
  `,
  good: css`
    color: var(--good);
    font-weight: 600;
  `,
  bad: css`
    color: var(--bad);
    font-weight: 600;
  `,
  empty: css`
    padding: 60px 20px;
    text-align: center;
    color: var(--sub);
  `,
  chart: css`
    display: block;
    width: 100%;
    touch-action: pan-y;
    cursor: crosshair;
    text {
      font-size: 13px;
      fill: var(--sub);
    }
  `,
  app: css`
    display: grid;
    grid-template-columns: 264px minmax(0, 1fr);
    min-height: 100vh;
    ${NARROW} {
      grid-template-columns: minmax(0, 1fr);
      align-content: start;
    }
  `,
  menu: css`
    display: grid;
    gap: 2px;
    margin-bottom: 14px;
    ${NARROW} {
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 0;
      margin: 0;
      padding: 3px;
      border-radius: 99px;
      background: var(--button);
    }
  `,
  menuItem: css`
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 40px;
    padding: 0 10px;
    border-radius: 10px;
    color: var(--ink);
    text-decoration: none;
    svg {
      flex: none;
    }
    span:last-child:not(:nth-child(2)) {
      margin-left: auto;
      color: var(--sub);
    }
    &:hover {
      background: var(--hover);
    }
    &[aria-current] {
      background: var(--button);
      font-weight: 600;
    }
    ${NARROW} {
      justify-content: center;
      padding: 0 2px;
      border-radius: 99px;
      svg,
      span:last-child:not(:nth-child(2)) {
        display: none;
      }
      &[aria-current] {
        background: ${isDark ? '#6b6b72' : '#ffffff'};
        box-shadow: 0 1px 3px #0003;
      }
    }
  `,
  incidents: css`
    padding-top: 14px;
    border-top: 1px solid var(--edge);
    ${NARROW} {
      padding-top: 12px;
      border: 0;
    }
  `,
  segment: css`
    display: flex;
    padding: 3px;
    border-radius: 99px;
    background: var(--button);
    button {
      flex: 1;
      min-height: 36px;
      padding: 0 14px;
      border: 0;
      border-radius: 99px;
      background: none;
      white-space: nowrap;
    }
    button[aria-pressed='true'] {
      background: ${isDark ? '#6b6b72' : '#ffffff'};
      box-shadow: 0 1px 3px #0003;
      font-weight: 600;
    }
  `,
  select: css`
    min-height: 34px;
    padding: 0 8px;
    border: 1px solid var(--edge);
    border-radius: 8px;
    background: var(--field);
  `,
  sample: css`
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 4px 12px;
    max-width: 900px;
    min-height: 50px;
    margin: 0 auto;
    padding: 8px 20px;
    color: var(--sub);
    ${NARROW} {
      padding: 8px 14px;
    }
  `,
  link: css`
    color: ${isDark ? '#7dbaff' : '#0062cc'};
  `,
  dialog: css`
    width: min(320px, calc(100vw - 32px));
    padding: 22px 18px 18px;
    border: 1px solid var(--edge);
    border-radius: 26px;
    background: var(--card);
    color: var(--ink);
    box-shadow: 0 24px 60px #0006;
    margin: auto;
    &::backdrop {
      background: #0006;
    }
    h2 {
      margin-bottom: 8px;
      font-size: 16px;
      font-weight: 700;
    }
    dl {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr);
      gap: 4px 12px;
      margin-top: 10px;
    }
    dt {
      font-weight: 400;
      color: var(--sub);
    }
    textarea {
      display: block;
      width: 100%;
      min-height: 76px;
      margin-top: 6px;
      padding: 8px 10px;
      border: 1px solid var(--edge);
      border-radius: 10px;
      background: var(--field);
    }
    button {
      width: 100%;
      margin-top: 8px;
    }
    button:first-of-type {
      margin-top: 16px;
    }
  `,
});

export type Styles = ReturnType<typeof getStyles>;
