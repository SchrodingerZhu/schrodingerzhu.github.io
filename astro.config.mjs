// @ts-check
import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
  site: 'https://schrodingerzhu.github.io',
  // Pages build to <name>.html, so a slide deck has a plain .html address.
  build: { format: 'file' },
});
