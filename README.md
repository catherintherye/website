# Elina Faur: portfolio website

A code version of the portfolio originally designed in Framer
([project](https://framer.com/projects/bj3vRUawzZbdN1pXvY62), live at
[elinafaur.framer.website](https://elinafaur.framer.website)). It's built with
[Astro](https://astro.build), plus React for the animated intro.

## Getting started

Requires Node 22.23 or later (installed here with [nvm](https://github.com/nvm-sh/nvm): `nvm use`).

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # static site in dist/
npm run preview    # serve the build
```

## Where things live

| Path | What it is |
| --- | --- |
| `src/pages/` | One file per route: `index`, `about`, `projects`, `archive`, `contact`, and `[caseStudy].astro` for `/mancini`, `/hana`, `/herbarium`, `/mozi.m` |
| `src/components/` | The page sections (Nav, Projects, Archive, About, Statement, Contact) and `ScrollMorphEntrance.tsx`, the scroll-driven intro |
| `src/data/site.ts` | Home page content: project cards, archive posters, about text, email |
| `src/content/case-studies/*.json` | Case-study content as editable rows of text and images |
| `src/styles/global.css` | Color tokens (Ink, Paper, Cobalt, …), fonts, and text styles, matching the Framer styles |
| `public/framer/` | Images and fonts downloaded from Framer |
| `framer/snapshot/` | Reference copy of each published Framer page: screenshots (desktop and phone), rendered HTML, extracted text |
| `framer/code/` | The original Framer code override, for reference |

## Pulling from Framer again

When you change the design in Framer, publish it, then:

```bash
npm run pull                     # re-snapshot every page and download new images/fonts
npm run pull -- /hana            # or just some pages
npm run case-studies -- hana     # regenerate a case study's JSON from its snapshot
```

`npm run pull` only updates `framer/snapshot/` and `public/framer/`; it never touches the site's source.
`npm run case-studies` **overwrites** the JSON for the case studies you name, including any hand edits.
Compare the new snapshot screenshots with the running site, and copy over the changes you want.

The first time you pull, Playwright needs a browser: `npx playwright install chromium`.

## Notes

- **Contact form:** Framer handled form submissions itself. Here the form opens the visitor's mail app with
  the details filled in. To receive submissions directly, point it at a form service (Formspree, Netlify Forms, Basin, …).
- **Case studies** use one shared editorial layout built from the snapshot, so they're close to the Framer
  pages but not pixel-identical. Refine a page by editing its JSON, or give it its own `src/pages/<name>.astro`.
- The phone-only image carousel on the case-study pages (`MobileImageCarousel` in Framer) isn't ported yet;
  on phones the images stack.
