/** Prefix an internal path with the configured base (GitHub Pages serves the site under /<repo>/). */
const BASE = import.meta.env.BASE_URL.endsWith('/') ? import.meta.env.BASE_URL : `${import.meta.env.BASE_URL}/`;
export const u = (path = '') => BASE + path.replace(/^\//, '');
