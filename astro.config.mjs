// @ts-check
import { defineConfig } from 'astro/config';

// Static site: every page (and every /book/<id>) is built to plain HTML.
// Page behaviour is plain TypeScript in src/scripts; no UI framework ships to the browser.
export default defineConfig({});
