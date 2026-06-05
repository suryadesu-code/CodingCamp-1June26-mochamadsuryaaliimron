// vitest.config.js
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Use jsdom as the default environment so DOM APIs are available
    environment: 'jsdom',
    // Single-run mode (no watch)
    watch: false,
  },
});
