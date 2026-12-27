// @ts-check
import { defineConfig } from 'astro/config';
import { books } from './src/data/books.ts';

// Static site: every page is built to plain HTML.
// Page behaviour is plain TypeScript in src/scripts; no UI framework ships to the browser.
export default defineConfig({
  // The books' own pages went with the shelf (27 Dec 2026): old links land on that book's projects in the Archive.
  redirects: Object.fromEntries(books.map((b) => [`/book/${b.id}`, `/archive#${b.id}`])),
});
