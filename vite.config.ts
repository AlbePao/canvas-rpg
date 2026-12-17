import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative base lets the build be served from any path (e.g. GitHub Pages project sites)
  base: './',
  test: {
    environment: 'happy-dom',
    pool: 'vmThreads',
    include: ['src/**/*.test.ts'],
  },
});
