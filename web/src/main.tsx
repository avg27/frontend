import { injectGlobal } from '@emotion/css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';

injectGlobal`
  *, *::before, *::after { box-sizing: border-box; }
  body { margin: 0; }
`;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
