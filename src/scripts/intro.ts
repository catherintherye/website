// Home intro, in three acts, from Elina's film "Sequence_01_Sharp" (10 fps, 2816 × 1756; 22 Dec 2026,
// the sharper version of "Untitled_Artwork"; the files from before are in artwork/intro-before-2026-12-22):
//  1. Loading: the film plays in a loop: a dot grows into a hand-drawn square, turns, and goes back to the dot, over and
//     over (Elina, 28 Dec 2026: "always loop back to the circle"; artwork/dot-loop-2026-12-28), and "Everything starts from a
//     dot." and then "-Kandinsky" type themselves underneath in Catcher, like a typewriter; they are complete as the
//     first dot comes back, as in Figma. The page can be scrolled from then on, or earlier: "Scroll down" is there from the first moment (Elina, 22 Dec 2026) and becomes
//     "Skip intro" once the visitor scrolls. The film loops until then.
//  2. Scroll steps through 15 drawings, one at a time: the dot becomes the square (if the film is not there already), the phrase erases, the square turns and grows
//     until the screen is black. Scrolling back up is not a rewind: it returns to the top and the film starts
//     again from the dot.
//  3. On the black Elina's loading square plays from the dot to the square and back to the dot, white, "Hi, I'm Elina / I design things worth remembering."
//     types itself under it as the phrase did, and then the notebook opens (timed, not scrubbed; Elina, 27 and 28 Dec
//     2026). The page waits there; "Skip intro" or another scroll down goes straight to the notebook.
// Returning visitors (sessionStorage) and links to a section start below the intro, at the notebook (or the
// section): the film is still there above them, and scrolling up plays it from the dot (Elina, 22 Dec 2026).
// Reduced motion gets the notebook as it is, without the film.

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { startLenis, scrollToEl } from "./smooth";
import { loaded } from "./loading";

gsap.registerPlugin(ScrollTrigger);

const SEEN = "ef-intro-seen";
const FRAMES = 15;          // /assets/intro/frames/00–14.jpg: 0–3 the dot, 4 the square, 5–14 it turns and grows (film frames 69–85)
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
const letters = [...film.querySelectorAll(".film-text .lt")];
const greetLetters = [...stage.querySelectorAll(".nb-load .lt")];
const skipBtn = document.querySelector<HTMLButtonElement>("[data-skip]")!;
const firstSpread = [...document.querySelectorAll<HTMLImageElement>('.notebook img[loading="eager"]')];

const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
let seen = false;
try { seen = sessionStorage.getItem(SEEN) === "1"; } catch {}
const markSeen = () => { try { sessionStorage.setItem(SEEN, "1"); } catch {} };

// ---------- the scroll frames ----------
// They start where the film sits in Figma (the same box as .film-play: --f and --mid in styles/home.css) and grow to
// cover the screen by drawing 11, before the square reaches the film's edge.
const FULL_AT = 11, GROW_AT = 2;
const frames = Array.from({ length: FRAMES }, (_, i) => {
  const im = new Image();
  im.decoding = "async";
  im.src = `/assets/intro/frames/${String(i).padStart(2, "0")}.jpg`;
  return im;
});
let shown = -1;
let dpr = 1;
const size = () => {
  dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(film.clientWidth * dpr);
  canvas.height = Math.round(film.clientHeight * dpr);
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
  const wide = innerWidth >= 768, nav = parseFloat(getComputedStyle(root).getPropertyValue("--nav-h")) * dpr;
  const g = Math.pow(clamp((k - GROW_AT) / (FULL_AT - GROW_AT)), 1.6);
  const s0 = wide ? Math.min((innerWidth * dpr * 0.6861) / FILM_W, ((Hc - nav) * 0.7404) / FILM_H) : (Hc * 0.4397) / FILM_H;
  const s = s0 + (cover - s0) * g, cy = Hc / 2 + (wide ? nav / 2 + 5 * dpr - 37 * s0 : 0) * (1 - g);
  const w = FILM_W * s, h = FILM_H * s;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, W, Hc);
  ctx.drawImage(im, (W - w) / 2, cy - h / 2, w, h);
  shown = k;
};
frames.forEach((im, i) => im.addEventListener("load", () => { const k = Math.max(want, from); if (i <= k) { shown = -1; draw(k); } }));

// ---------- the phrase, then who said it ----------
const WRITE_AT = 2.4, PER_LETTER = 0.1, PAUSE = 0.45; // seconds into the film: once the square stands still; the rest before "-Kandinsky"
const PHRASE = film.querySelectorAll(".film-text p:first-child .lt").length;
const typed = (t: number) => {
  const n = Math.floor((t - WRITE_AT) / PER_LETTER) + 1;
  return n <= PHRASE ? n : Math.max(PHRASE, Math.floor((t - WRITE_AT - PAUSE) / PER_LETTER) + 1);
};
const ERASED = (5 / FRAMES) * LAST;      // scroll progress at which the square starts to turn: the phrase is gone by then
let written = -1;
const write = (n: number) => {
  n = Math.round(clamp(n, 0, letters.length));
  if (n === written) return;
  written = n;
  letters.forEach((l, i) => l.classList.toggle("on", i < n));
};
const erase = (p: number) => write(Math.ceil(letters.length * (1 - p / ERASED)));

// ---------- act 2: the scrubbed frames ----------
let opened = false, want = 0, at = 0, introDone = false;
let rolling = false;  // the film is on screen
let from = 0;         // the drawing the film was left at: the scroll goes on from there, never back to a smaller dot
const render = (p: number) => {
  at = p;
  want = Math.min(FRAMES - 1, Math.floor(clamp(p / LAST) * FRAMES));
  if (introDone && !rolling) { draw(Math.max(want, from)); erase(p); }
  stage.classList.toggle("is-black", p >= 0.94);
  intro.classList.toggle("at-top", p < 0.03);
  if (p >= 0.995 && !opened) open();
  else if (p < 0.94 && opened) close();
  // The film gives way to the scroll frames as soon as the visitor scrolls down. Back at the top after scrolling away
  // it plays again from the dot.
  if (p > 0.04) { away = true; if (introDone) leaveFilm(); }
  else if (p < 0.003 && away && introDone && !rolling) { away = false; playFilm(); }
};
let away = false;

// ---------- the film ----------
// Its loop (10 fps, 73 frames): 0–35 dot → square, one turn, at rest; 36–68 the same backwards; 69–72 the dot.
const LOOP = 7.3;
const drawingAt = (t: number) => {
  const n = Math.floor(t * 10), f = n < 36 ? n : n < 69 ? 70 - n : 0;
  return f < 2 ? 0 : f < 4 ? 1 : f < 5 ? 2 : f < 7 ? 3 : 4;
};
let roll = 0;
function playFilm(onLoop?: () => void) { // onLoop: the dot is back for the first time, or the film cannot play
  const mine = ++roll, t0 = performance.now();
  let loops = 0, last = 0, still = false;
  rolling = true;
  from = 0;
  film.classList.remove("is-scrub");
  video.loop = true;
  video.currentTime = 0;
  write(0);
  const over = () => { onLoop?.(); onLoop = undefined; };
  const type = () => {
    if (mine !== roll) return;
    const now = video.currentTime;
    if (now < last - 1) loops++;
    last = now;
    const t = still ? (performance.now() - t0) / 1000 : loops * LOOP + now;
    write(typed(t));
    if (t >= LOOP) over();
    requestAnimationFrame(type);
  };
  requestAnimationFrame(type);
  // Autoplay refused, or no film: the dot stands still and the phrase types itself all the same.
  video.addEventListener("error", () => { still = true; }, { once: true });
  video.play()?.catch(() => { if (mine === roll) still = true; });
}
function leaveFilm() {
  if (!rolling) return;
  rolling = false;
  roll++;
  video.pause();
  from = drawingAt(video.currentTime);
  film.classList.add("is-scrub");
  shown = -1;
  draw(Math.max(want, from));
  erase(at);
}

// ---------- act 3: the loading square, then the notebook ----------
const GREET_AT = 1700, GREET_PER = 90; // ms: the square is in place; per letter
const GREET_ALL = 6500;                // the square is the dot again (mark-loop in base.css)
let round = 0;
let endGreeting: (() => void) | null = null; // set while the greeting plays
let hold = () => {}, release = () => {};     // the page stands still meanwhile (set below, with the smooth scroll)
const show = () => { stage.classList.remove("is-covered"); stage.classList.add("is-ready"); skipBtn.classList.add("is-gone"); markSeen(); };
const greet = () => new Promise<void>((done) => {
  const t0 = performance.now(), total = Math.max(GREET_ALL, GREET_AT + GREET_PER * greetLetters.length + 900);
  let over = false;
  const end = () => { if (over) return; over = true; endGreeting = null; done(); };
  endGreeting = end;
  const tick = () => {
    if (over) return;
    const t = performance.now() - t0, n = Math.floor((t - GREET_AT) / GREET_PER) + 1;
    greetLetters.forEach((l, i) => l.classList.toggle("on", i < n));
    if (t >= total) end(); else requestAnimationFrame(tick);
  };
  tick();
});
const open = () => {
  opened = true;
  const mine = ++round;
  stage.classList.add("is-open");
  hold();
  const pictures = Promise.all(firstSpread.map((im) => im.decode().catch(() => {})));
  Promise.all([Promise.race([pictures, new Promise((r) => setTimeout(r, 6000))]), greet()])
    .then(() => { if (opened && mine === round) { show(); setTimeout(() => { if (mine === round) release(); }, 600); } });
};
const close = () => {
  opened = false;
  round++;
  endGreeting?.();
  release();
  stage.classList.remove("is-open", "is-ready", "is-covered");
  skipBtn.classList.remove("is-gone");
};

// ---------- start ----------
// Arriving at /#about or /#contact (the menu on another page): no intro either, straight to that section.
let hashTarget: Element | null = null;
try { hashTarget = location.hash.length > 1 ? document.querySelector(location.hash) : null; } catch {}
// Finishes the loader and unlocks scrolling, so the menu's About / Contact links work at any moment.
let finishIntro = () => {};
if (reduced) {
  root.classList.add("intro-off");
  stage.classList.add("is-black", "is-open", "is-ready");
  skipBtn.classList.add("is-gone");
  opened = true;
} else {
  const below = seen || !!hashTarget; // start at the notebook, under the film
  // The film always starts at the top: neither the browser nor ScrollTrigger may put a reloaded page back mid-way.
  ScrollTrigger.clearScrollMemory("manual");
  scrollTo(0, 0);
  size();
  const lenis = startLenis();
  if (below) {
    stage.classList.add("is-black", "is-open", "is-covered"); // the page's own loading cover shows the square here
    skipBtn.classList.add("is-gone");
    opened = true;
  } else {
    lenis.stop();
    root.classList.add("is-loading");
  }
  const toTop = () => { if (!introDone && scrollY > 0) lenis.scrollTo(0, { immediate: true, force: true }); };
  if (!below) addEventListener("load", () => { toTop(); requestAnimationFrame(toTop); }, { once: true });

  const BACK = 0.06; // how far up counts as scrolling back; from the notebook (1) it is where the black ends (0.94)
  let peak = 0;
  let onBook = false; // was the notebook on screen when the window changed size?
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
      if (onBook) return; // a new window size: the listener below puts the page back on the notebook
      peak = s.progress;
      render(s.progress);
    },
  });
  // A new window size moves the notebook up or down the page: whoever was looking at it stays exactly on it.
  ScrollTrigger.addEventListener("refreshInit", () => {
    onBook = introDone && opened && scrollY > st.end - 2 && scrollY < st.end + st.end / 5; // or up to a third of a screen past it
  });
  ScrollTrigger.addEventListener("refresh", () => {
    if (!onBook) return;
    onBook = false;
    lenis.resize();
    lenis.scrollTo(st.end, { immediate: true, force: true });
    peak = 1;
  });

  // While the greeting plays the page stands on the black. Scrolling back up lets go of it (the film plays again); a new
  // scroll down (not the last one still running out) goes on to the notebook.
  let held = false, heldAt = 0, lastWheel = 0;
  hold = () => {
    held = true; heldAt = performance.now();
    requestAnimationFrame(() => { if (held) { lenis.scrollTo(st.end, { immediate: true, force: true }); lenis.stop(); } });
  };
  release = () => { if (held) { held = false; lenis.start(); } };
  const onward = (down: boolean) => { if (!held || !endGreeting) return; if (down) endGreeting(); else release(); };
  addEventListener("wheel", (e) => {
    const now = performance.now(), fresh = now - lastWheel > 200 && now - heldAt > 500;
    lastWheel = now;
    if (e.deltaY < 0 || fresh) onward(e.deltaY > 0);
  }, { passive: true });
  let holdY = 0, moved = true;
  addEventListener("touchstart", (e) => { holdY = e.touches[0].clientY; moved = !held; }, { passive: true });
  addEventListener("touchmove", (e) => {
    const d = holdY - e.touches[0].clientY;
    if (!moved && Math.abs(d) > 12) { moved = true; onward(d > 0); }
  }, { passive: true });
  addEventListener("keydown", (e) => {
    if (!held || !endGreeting || (e.target instanceof Element && e.target.closest("button, a"))) return;
    if (["ArrowDown", "PageDown", "End", " "].includes(e.key)) { e.preventDefault(); onward(true); }
    else if (["ArrowUp", "PageUp", "Home"].includes(e.key)) onward(false);
  });

  if (below) {
    introDone = true;
    film.classList.add("is-scrub");
    lenis.resize();
    lenis.scrollTo(st.end, { immediate: true, force: true });
    ScrollTrigger.update();
    loaded.then(() => requestAnimationFrame(() => {
      if (hashTarget) { show(); scrollToEl(hashTarget, true); }
      else setTimeout(() => { if (opened) show(); }, 350); // once the loading cover, with its own square, has faded
    }));
    // The window may have changed size under the loading cover: as it lifts, the page stands exactly on the notebook.
    if (!hashTarget) loaded.then(() => {
      if (scrollY >= st.end - 2) return;
      lenis.resize();
      lenis.scrollTo(st.end, { immediate: true, force: true });
      ScrollTrigger.update();
      peak = 1;
    });
  } else render(0);

  const loader = below ? { finish: () => {} } : runLoader(() => {
    toTop();
    root.classList.remove("is-loading");
    lenis.start();
    introDone = true;
    ScrollTrigger.refresh(); // the page's scrollbar has just appeared: measure the pinned stage without it
    lenis.resize();
    render(st.progress); // the film goes on until the visitor scrolls
  });
  if (!below) {
    // Scrolling during the film's first round works too.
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
  // "Scroll down" plays the scroll part of the intro for you (the square turns and grows → black → notebook).
  document.querySelector<HTMLButtonElement>("[data-scroll-down]")?.addEventListener("click", () => {
    loader.finish();
    lenis.start();
    lenis.resize(); // the pinned stage makes the page longer: measure again, or the scroll stops at the old end
    lenis.scrollTo(st.end, { duration: 3.2, easing: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2) });
  });
  finishIntro = () => { loader.finish(); endGreeting?.(); held = false; lenis.start(); };
  skipBtn.addEventListener("click", () => {
    if (endGreeting) { endGreeting(); return; }
    markSeen();
    loader.finish();
    lenis.start();
    lenis.resize();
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
// `done` unlocks the page: once the film is back at the dot and everything the scroll needs is there, or at once (finish).
function runLoader(done: () => void) {
  let ready = false, ended = false, finished = false;
  const end = () => { if (!finished) { finished = true; done(); } };
  // Everything the scroll needs: fonts, scroll frames (capped so nothing waits forever).
  const imgs = [...document.querySelectorAll<HTMLLinkElement>('link[rel="preload"][as="image"]')].map((l) => {
    const im = new Image(); im.src = l.href; return im.decode().catch(() => {});
  });
  Promise.race([Promise.all([document.fonts.ready, ...imgs]), new Promise((r) => setTimeout(r, 5000))])
    .then(() => { ready = true; if (ended) end(); });
  playFilm(() => { ended = true; if (ready) end(); });
  return { finish: end };
}
