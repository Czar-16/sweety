import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  test: {
    include: ['client/src/tests/**/*.test.jsx'],
    environment: 'jsdom',
    setupFiles: ['client/src/tests/setup.js'],
  },
});
