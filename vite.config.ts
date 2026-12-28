/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Output goes to dist/whisky-atlas so the older dist/egypt build output is left untouched.
export default defineConfig({
  base: '/whiskyatlas/',
  plugins: [react()],
  build: { outDir: 'dist/whisky-atlas' },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
