import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  envPrefix: 'REACT_APP_',
  server: { port: 3000, strictPort: true },
  build: {
    outDir: 'build',
    rolldownOptions: {
      onLog(level, log, forward) {
        // Ant Design's React Server Component markers have no effect in this SPA.
        if (log.code === 'MODULE_LEVEL_DIRECTIVE' && log.message.includes('use client')) return;
        forward(level, log);
      },
    },
  },
});
