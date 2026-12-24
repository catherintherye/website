// Elina's loading animation, wherever something loads (components/LoadingMark.astro):
//  · between pages: it covers the page (.page-loader) from the click on a link until the next page's fonts and first
//    pictures are there. It stays at least until the dot has become the square (MIN), never longer than MAX.
//  · pictures that load later: it plays in the picture's place ([data-wait]) until the picture is there.
//  · between sections it simply plays while it is on screen, starting from the dot each time.
// The first visit to the landing page has no cover: the intro film is its loading animation.

const root = document.documentElement;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const covered = root.classList.contains("is-page-loading"); // set in the <head> (layouts/Site.astro)
const MIN = covered && !reduced ? 1100 : 0, MAX = 6000;
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

const images = [...document.images].filter((im) => im.loading !== "lazy").map((im) => im.decode().catch(() => {}));

/** Resolves when the page is ready and uncovered; entrance animations start here. */
export const loaded: Promise<void> = Promise.all([
  Promise.race([Promise.all([document.fonts.ready, ...images]), wait(MAX)]),
  wait(MIN - performance.now()),
]).then(() => { root.classList.remove("is-page-loading"); });

// ---- leaving for another page of the site ----
addEventListener("click", (e) => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target instanceof Element ? e.target.closest("a") : null;
  if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
  const to = new URL(a.href, location.href);
  if (to.origin !== location.origin || (to.pathname === location.pathname && to.hash)) return;
  root.dataset.loader = a.dataset.loader ?? (to.pathname === "/" || to.pathname.startsWith("/book/") ? "light" : "dark"); // the next page's colour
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
document.querySelectorAll("[data-mark]").forEach((m) => io.observe(m));
