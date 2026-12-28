// Elina's loading animation, wherever something loads (components/LoadingMark.astro):
//  · between pages: it covers the page (.page-loader) from the click on a link until the next page's fonts and first
//    pictures are there, and then until the drawing is back at the dot (Elina, 28 Dec 2026). It waits no longer than MAX for them.
//  · pictures that load later: it plays in the picture's place ([data-wait]) until the picture is there.
//  · between sections it simply plays while it is on screen, starting from the dot each time.
// The first visit to the landing page has no cover: the intro film is its loading animation.

const root = document.documentElement;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const covered = root.classList.contains("is-page-loading"); // set in the <head> (layouts/Site.astro)
const MAX = 6000;
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

const images = [...document.images].filter((im) => im.loading !== "lazy").map((im) => im.decode().catch(() => {}));

const cover = document.querySelector<HTMLElement>(".page-loader .mark");
// The cover never lifts on the square: once the dot has grown into it, it takes the short way back to the dot.
// Times of one loop (base.css, mark-loop; ms): the square stands at 667, the last big dot is at 5833, the small dot at 6333.
const backToDot = async () => {
  const loop = cover?.getAnimations()[0];
  if (!loop) return;
  const t = () => (Number(loop.currentTime) || 0) % 6733;
  if (t() < 833) await wait(833 - t());
  if (t() < 5834) loop.currentTime = 5834;
  await wait(Math.max(0, 6400 - t()));
};

/** Resolves when the page is ready and uncovered; entrance animations start here. */
export const loaded: Promise<void> = Promise.race([Promise.all([document.fonts.ready, ...images]), wait(MAX)])
  .then(() => (covered && !reduced ? backToDot() : undefined))
  .then(() => { root.classList.remove("is-page-loading"); });

// ---- leaving for another page of the site ----
addEventListener("click", (e) => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target instanceof Element ? e.target.closest("a") : null;
  if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
  const to = new URL(a.href, location.href);
  if (to.origin !== location.origin || (to.pathname === location.pathname && to.hash)) return;
  root.classList.add("is-page-loading");
  setTimeout(() => root.classList.remove("is-page-loading"), MAX + 2000); // the page never came
});
addEventListener("pageshow", (e) => { if (e.persisted) root.classList.remove("is-page-loading"); });

// ---- pictures still on their way ----
document.querySelectorAll<HTMLElement>("[data-wait]").forEach((box) => {
  const im = box.querySelector("img");
  if (!im || im.complete) return;
  const mark = document.createElement("span");
  mark.className = "mark mark-wait";
  mark.dataset.mark = "";
  mark.setAttribute("aria-hidden", "true");
  box.append(mark);
  const done = () => mark.remove();
  im.addEventListener("load", done, { once: true });
  im.addEventListener("error", done, { once: true });
});

// ---- play only on screen ----
const io = new IntersectionObserver((entries) => entries.forEach((e) => e.target.classList.toggle("is-on", e.isIntersecting)));
document.querySelectorAll("[data-mark]").forEach((m) => { if (m !== cover) io.observe(m); });
