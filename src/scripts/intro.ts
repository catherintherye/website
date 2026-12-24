// Home intro, in three acts, from Elina's film "Sequence_01_Sharp" (10 fps, 2816 × 1756; 22 Dec 2026,
// the sharper version of "Untitled_Artwork"; the files from before are in artwork/intro-before-2026-12-22):
//  1. Loading: the film plays (frames 0–66): a dot grows into a hand-drawn square, and "Everything starts from a
//     dot. —Kandinsky" writes itself underneath. It rests on that frame (longer only if the fonts, book art and
//     scroll frames are still loading). "Scroll down" is there from the first moment (Elina, 22 Dec 2026) and becomes
//     "Skip intro" once the visitor scrolls; scrolling while the film plays ends it and goes straight to act 2.
//  2. Scroll steps through the 13 different drawings of frames 66–85, one at a time: the quote erases, the square turns and grows
//     until the screen is black. Scrolling back up is not a rewind: it returns to the top and the film starts
//     again from the dot.
//  3. The black lifts and the books drop onto the white shelf one after another (timed, not scrubbed).
// Returning visitors (sessionStorage), links to a section and /book/<id> start below the intro, at the shelf (or the
// section): the film is still there above them, and scrolling up plays it from the dot (Elina, 22 Dec 2026).
// Reduced motion gets the shelf as it is, without the film.

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { startLenis, scrollToEl } from "./smooth";
import { loaded } from "./loading";

gsap.registerPlugin(ScrollTrigger);

const SEEN = "ef-intro-seen";
const FRAMES = 13;          // the drawings in frames 66–85 of the film: /assets/intro/frames/00–12.jpg
const LAST = 0.9;           // scroll progress at which the last (black) frame is reached
const FILM_W = 2816, FILM_H = 1756;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

const root = document.documentElement;
const intro = document.querySelector<HTMLElement>("[data-intro]")!;
const stage = document.querySelector<HTMLElement>("[data-stage]")!;
const film = document.querySelector<HTMLElement>("[data-film]")!;
const video = document.querySelector<HTMLVideoElement>("[data-film-video]")!;
const canvas = document.querySelector<HTMLCanvasElement>("[data-film-canvas]")!;
const ctx = canvas.getContext("2d")!;
const skipBtn = document.querySelector<HTMLButtonElement>("[data-skip]")!;
const books = [...document.querySelectorAll<HTMLElement>("[data-drop]")]
  .sort((a, b) => Number(a.dataset.drop) - Number(b.dataset.drop)); // in falling order

const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
let seen = false;
try { seen = sessionStorage.getItem(SEEN) === "1"; } catch {}
const markSeen = () => { try { sessionStorage.setItem(SEEN, "1"); } catch {} };

// ---------- the scroll frames ----------
// On wide screens they start where the film sits in Figma (90% wide, under the nav: the same box as .film-play) and
// grow to cover the screen by drawing 9, before the square reaches the film's edge. On phones they cover throughout.
const FULL_AT = 9;
const frames = Array.from({ length: FRAMES }, (_, i) => {
  const im = new Image();
  im.decoding = "async";
  im.src = `/assets/intro/frames/${String(i).padStart(2, "0")}.jpg`;
  return im;
});
let shown = -1;
const size = () => {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(stage.clientWidth * dpr);
  canvas.height = Math.round(stage.clientHeight * dpr);
  shown = -1;
};
const draw = (i: number) => {
  // a frame that hasn't arrived yet: keep the nearest earlier one that has
  let k = i;
  while (k > 0 && !(frames[k].complete && frames[k].naturalWidth)) k--;
  const im = frames[k];
  if (!im.complete || !im.naturalWidth || k === shown) return;
  const W = canvas.width, Hc = canvas.height;
  const cover = Math.max(W / FILM_W, Hc / FILM_H);
  let s = cover, cy = Hc / 2;
  if (innerWidth >= 768) {
    const nav = parseFloat(getComputedStyle(root).getPropertyValue("--nav-h")) * (Hc / stage.clientHeight);
    const g = Math.pow(clamp(k / FULL_AT), 1.6);
    const s0 = Math.min((W * 0.9) / FILM_W, (Hc - nav) / FILM_H);
    s = s0 + (cover - s0) * g;
    cy = (nav + Hc) / 2 + (Hc / 2 - (nav + Hc) / 2) * g;
  }
  const w = FILM_W * s, h = FILM_H * s;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, W, Hc);
  ctx.drawImage(im, (W - w) / 2, cy - h / 2, w, h);
  shown = k;
};
frames.forEach((im, i) => im.addEventListener("load", () => { if (i <= want) { shown = -1; draw(want); } }));

// ---------- act 2: the scrubbed frames ----------
let dropped = false, want = 0, introDone = false;
const render = (p: number) => {
  want = Math.min(FRAMES - 1, Math.floor(clamp(p / LAST) * FRAMES));
  if (introDone) draw(want);
  stage.classList.toggle("is-black", p >= 0.94);
  intro.classList.toggle("at-top", p < 0.03);
  if (p >= 0.995 && !dropped) drop();
  else if (p < 0.94 && dropped) lift();
  // Back at the top after scrolling away: the film plays again from the dot (and gives way to the scroll
  // frames as soon as the visitor scrolls down).
  if (p > 0.04) { away = true; if (replay) replay.finish(); }
  else if (p < 0.003 && away && introDone && !replay) replayFilm();
};
let away = false;
let replay: { finish: () => void } | null = null;
function replayFilm() {
  away = false;
  film.classList.remove("is-scrub");
  replay = runLoader(() => {
    film.classList.add("is-scrub");
    shown = -1;
    draw(want);
    replay = null;
  }, true);
}

// ---------- act 4: the drop ----------
const above = (el: HTMLElement) => -(el.getBoundingClientRect().bottom + 60 - (Number(gsap.getProperty(el, "y")) || 0));
const drop = (delay = 0) => {
  dropped = true;
  if (!stage.classList.contains("is-lifted")) delay += 0.25; // the black lifts off the white shelf first (.curtain)
  stage.classList.add("is-open");
  gsap.killTweensOf(books);
  const Hpx = document.querySelector<HTMLElement>("[data-row]")!.clientHeight;
  // Figma note: "use this animation for the book spines so that they fall from above … one by one in a row", in the
  // order they arrive in the film.
  books.forEach((b, i) => {
    const side = i % 2 ? 1 : -1;
    gsap.timeline({ delay: delay + i * 0.2, onComplete: i === books.length - 1 ? markSeen : undefined })
      .fromTo(b, { y: above(b), rotation: 2.5 * side }, { y: 0, rotation: 0, duration: 0.46, ease: "power2.in" }) // gravity
      .to(b, { y: -Hpx * 0.035, duration: 0.13, ease: "power2.out" })                                           // small bounce
      .to(b, { y: 0, duration: 0.13, ease: "power2.in" })
      .to(b, { keyframes: [{ rotation: -1.2 * side, duration: 0.09 }, { rotation: 0.6 * side, duration: 0.12 }, { rotation: 0, duration: 0.18 }], ease: "sine.inOut" }); // settle
  });
  skipBtn.classList.add("is-gone");
};
const lift = () => {
  dropped = false;
  stage.classList.remove("is-open");
  gsap.killTweensOf(books);
  gsap.to(books, { y: (_, el) => above(el), rotation: 0, duration: 0.35, ease: "power2.in", stagger: { each: 0.04, from: "end" } });
  skipBtn.classList.remove("is-gone");
};

// ---------- start ----------
books.forEach((b) => gsap.set(b, { transformOrigin: "50% 100%" }));

// A direct visit to /book/<id> (or reduced motion): no intro, books already standing on the shelf.
const direct = !!document.querySelector("[data-open-book]");
// Arriving at /#about or /#contact (the menu on another page): no intro either, straight to that section.
let hashTarget: Element | null = null;
try { hashTarget = location.hash.length > 1 ? document.querySelector(location.hash) : null; } catch {}
// Finishes the loader and unlocks scrolling, so the menu's About / Contact links work at any moment.
let finishIntro = () => {};
if (reduced) {
  root.classList.add("intro-off");
  stage.classList.add("is-black", "is-open"); // is-open: the books are there (shelf.ts listens to the pointer)
  skipBtn.classList.add("is-gone");
  dropped = true;
  if (direct) markSeen();
} else {
  const below = seen || direct || !!hashTarget; // start at the shelf, under the film
  // The film always starts at the top: neither the browser nor ScrollTrigger may put a reloaded page back mid-way.
  ScrollTrigger.clearScrollMemory("manual");
  scrollTo(0, 0);
  size();
  if (!direct) books.forEach((b) => gsap.set(b, { y: -innerHeight }));
  const lenis = startLenis();
  if (below) {
    // the shelf is white from the first frame: no black lifting off it (.is-lifted)
    stage.classList.add("is-black", "is-open", "is-lifted");
    skipBtn.classList.add("is-gone");
    dropped = true;
  } else {
    lenis.stop();
    root.classList.add("is-loading");
  }
  const toTop = () => { if (!introDone && scrollY > 0) lenis.scrollTo(0, { immediate: true, force: true }); };
  if (!below) addEventListener("load", () => { toTop(); requestAnimationFrame(toTop); }, { once: true });

  const BACK = 0.06; // how far up counts as scrolling back; from the shelf (1) it is where the black ends (0.94)
  let peak = 0;
  let onShelf = false; // was the shelf on screen when the window changed size?
  const st: ScrollTrigger = ScrollTrigger.create({
    trigger: intro, start: "top top", end: () => `+=${innerHeight * 1.6}`,
    pin: stage, scrub: true, invalidateOnRefresh: true,
    onUpdate: (s) => {
      const p = s.progress;
      peak = Math.max(peak, p);
      // Scrolling back up (more than a stray nudge): straight to the top, and the film starts from the dot.
      if (introDone && p > 0 && p < peak - BACK) {
        peak = 0;
        lenis.scrollTo(0, { immediate: true, force: true });
        render(0);
      } else {
        if (p === 0) peak = 0;
        render(p);
      }
    },
    onRefresh: (s) => {
      size();
      if (onShelf) return; // a new window size: the listener below puts the page back on the shelf
      peak = s.progress;
      render(s.progress);
    },
  });
  // An open book always lies over the shelf, whatever happened to the window meanwhile: it closes back onto it.
  const bookOpen = () => document.querySelector<HTMLElement>("[data-reader]")?.hidden === false;
  document.addEventListener("book:closing", () => {
    if (Math.abs(scrollY - st.end) < 2 || (scrollY > st.end && scrollY < st.end * 1.2)) return;
    lenis.resize();
    lenis.scrollTo(st.end, { immediate: true, force: true });
    ScrollTrigger.update();
    peak = 1;
  });
  // A new window size moves the shelf up or down the page: whoever was looking at it stays exactly on it.
  ScrollTrigger.addEventListener("refreshInit", () => {
    onShelf = bookOpen() || introDone && dropped && scrollY > st.end - 2 && scrollY < st.end + st.end / 5; // or up to a third of a screen past it
  });
  ScrollTrigger.addEventListener("refresh", () => {
    if (!onShelf) return;
    onShelf = false;
    lenis.resize();
    lenis.scrollTo(st.end, { immediate: true, force: true });
    peak = 1;
  });

  if (below) {
    introDone = true;
    film.classList.add("is-scrub");
    lenis.scrollTo(st.end, { immediate: true, force: true });
    ScrollTrigger.update();
    if (direct) markSeen();
    else loaded.then(() => requestAnimationFrame(() => {
      drop(0.15);
      if (hashTarget) scrollToEl(hashTarget, true);
    }));
    // The window may have changed size under the loading cover: as it lifts, the page stands exactly on the shelf.
    if (!hashTarget) loaded.then(() => {
      if (scrollY >= st.end - 2) return;
      lenis.resize();
      lenis.scrollTo(st.end, { immediate: true, force: true });
      ScrollTrigger.update();
      peak = 1;
    });
    loaded.then(() => setTimeout(() => stage.classList.remove("is-lifted"), 1500));
  } else render(0);

  const loader = below ? { finish: () => {} } : runLoader(() => {
    toTop();
    root.classList.remove("is-loading");
    lenis.start();
    introDone = true;
    ScrollTrigger.refresh(); // the page's scrollbar has just appeared: measure the pinned stage without it
    film.classList.add("is-scrub");
    shown = -1;
    render(st.progress);
  });
  if (!below) {
    // Scrolling during the film works too: it gives way to the scroll frames.
    let touchY = 0;
    const go = () => { if (!introDone) loader.finish(); };
    addEventListener("wheel", (e) => { if (e.deltaY > 0) go(); }, { passive: true });
    addEventListener("touchstart", (e) => { touchY = e.touches[0].clientY; }, { passive: true });
    addEventListener("touchmove", (e) => { if (touchY - e.touches[0].clientY > 12) go(); }, { passive: true });
    addEventListener("keydown", (e) => {
      const typing = e.target instanceof Element && e.target.closest("button, a, input, textarea, select");
      if (["ArrowDown", "PageDown", "End"].includes(e.key) || (e.key === " " && !typing)) go();
    });
  }
  // "Scroll down" plays the scroll part of the intro for you (the square turns and grows → black → books).
  document.querySelector<HTMLButtonElement>("[data-scroll-down]")?.addEventListener("click", () => {
    loader.finish();
    lenis.start();
    lenis.scrollTo(st.end, { duration: 3.2, easing: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2) });
  });
  finishIntro = () => { loader.finish(); lenis.start(); };
  skipBtn.addEventListener("click", () => {
    markSeen();
    loader.finish();
    lenis.start();
    lenis.scrollTo(st.end, { immediate: true, force: true });
    ScrollTrigger.update();
  });
}

// The menu's About and Contact (/#about, /#contact) scroll within this page instead of reloading it.
document.addEventListener("click", (e) => {
  const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[href^="/#"]') : null;
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
  const el = document.querySelector(new URL(a.href).hash);
  if (!el) return;
  e.preventDefault();
  finishIntro();
  history.replaceState(null, "", a.getAttribute("href"));
  scrollToEl(el, reduced);
});

// ---------- act 1: the film plays ----------
function runLoader(done: () => void, again = false) {
  let ready = false, ended = false, finished = false;
  // Everything the shelf and the scroll need: fonts, spines, covers, scroll frames (capped so nothing waits forever).
  const imgs = again ? [] : [...document.querySelectorAll<HTMLLinkElement>('link[rel="preload"][as="image"]')].map((l) => {
    const im = new Image(); im.src = l.href; return im.decode().catch(() => {});
  });
  Promise.race([Promise.all([document.fonts.ready, ...imgs]), new Promise((r) => setTimeout(r, 5000))])
    .then(() => { ready = true; if (ended) end(); });
  if (again) ready = true; // everything is loaded already

  const over = () => { ended = true; if (ready) end(); };
  video.addEventListener("ended", over, { once: true });
  video.addEventListener("error", over, { once: true });
  video.currentTime = 0;
  const playing = video.play();
  if (playing) playing.catch(over); // autoplay refused: go straight to the resting frame

  function end() {
    if (finished) return;
    finished = true;
    video.pause();
    done();
  }
  return { finish: () => { ended = true; ready = true; end(); } };
}
