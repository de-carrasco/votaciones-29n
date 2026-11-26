import { defineConfig } from 'astro/config';

// Static site published on GitHub Pages (https://de-carrasco.github.io/votaciones-29n/).
// BASE_PATH can be overridden at build time (e.g. BASE_PATH=/ for a root domain).
const base = process.env.BASE_PATH ?? '/votaciones-29n';

export default defineConfig({
  site: process.env.SITE_URL ?? 'https://de-carrasco.github.io',
  base,
  output: 'static',
  trailingSlash: 'ignore',
  build: { format: 'directory' },
});
