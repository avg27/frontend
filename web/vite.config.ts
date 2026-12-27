import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // 어느 주소 아래에 올려도 열리게 상대 경로를 써요.
  base: './',
  plugins: [react()],
  test: { environment: 'jsdom', globals: true },
});
