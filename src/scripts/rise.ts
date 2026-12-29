// Things that come into place once, when they first scroll into view:
//  · [data-rise]: the info bar ("flow up from the bottom") — its lines come up out of masks, one after another;
//  · [data-line]: paragraphs and the lines of the landing statement — up and in, line by line;
//  · [data-words]: display lines — their words rise out of masks (components/Words.astro);
//  · [data-reveal]: project pictures — uncovered from the top down, neighbours a beat apart.
// It starts when the loading animation has cleared, so the first screen's entrance is seen. Under reduced motion (and
// without JavaScript, see the "js" guard in the CSS) everything simply stands in place.
import { loaded } from "./loading";

const els = [...document.querySelectorAll<HTMLElement>("[data-rise], [data-line], [data-words], [data-reveal]")];
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Stagger the lines in reading order, per block.
let i = 0, last: Element | null = null;
els.forEach((el) => {
  if (!el.hasAttribute("data-line")) return;
  if (el.parentElement !== last) { i = 0; last = el.parentElement; }
  el.style.setProperty("--i", String(i++));
});

if (reduced || !("IntersectionObserver" in window)) {
  els.forEach((el) => el.classList.add("is-in"));
} else {
  const onEnter: IntersectionObserverCallback = (entries, io) => {
    let n = 0; // pictures that arrive together follow each other
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      if (e.target.hasAttribute("data-reveal")) (e.target as HTMLElement).style.setProperty("--i", String(Math.min(n++, 8)));
      e.target.classList.add("is-in");
      io.unobserve(e.target);
    });
  };
  // Lines wait until they are a little way up the screen. Info bars count from the very bottom edge: as the page's
  // footer they end in the last few pixels of the screen and would otherwise never rise. Pictures can be taller than
  // the screen, so they count from their top edge.
  const lineIo = new IntersectionObserver(onEnter, { rootMargin: "0px 0px -6% 0px", threshold: 0.15 });
  const barIo = new IntersectionObserver(onEnter, { threshold: 0.15 });
  const picIo = new IntersectionObserver(onEnter, { rootMargin: "0px 0px -15% 0px" });
  loaded.then(() => els.forEach((el) => (el.hasAttribute("data-rise") ? barIo : el.hasAttribute("data-reveal") ? picIo : lineIo).observe(el)));
}
