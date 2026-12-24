// About page motion (brief §5). Small and vanilla.
// 1. The statement types itself out: "Szia" types, holds and deletes, "Hi, I'm Elina" types, then every following
//    line types character by character with one travelling pixel cursor, which ends after "worth remembering.".
//    Any scroll, key or tap finishes the typing at once, so the motion never stands between a reader and the page.
// 2. "What I do" words (40ms apart, set in the markup) and the record entries (60ms apart) step in once on scroll.
// The email marquee is CSS only. Under prefers-reduced-motion everything shows in its final state at once.

import { loaded } from "./loading";

const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

const statement = document.querySelector<HTMLElement>(".statement");
const hello = statement?.querySelector<HTMLElement>(".ln-hello");
const greet = statement?.querySelector<HTMLElement>("[data-greet]");
const lines = statement ? [...statement.querySelectorAll<HTMLElement>(".ln:not(.ln-hello)")] : [];

// The greeting is typed as plain text; once it reads "Hi, I'm Elina" its words get the same hover spans as the
// other lines (.wd: PP Playground on hover). The script face is fetched now so the first hover doesn't flash.
const wrapGreeting = () => {
  if (!greet) return;
  const words = (greet.textContent ?? "").split(" ");
  greet.replaceChildren(...words.flatMap((w, i) => {
    const span = document.createElement("span");
    span.className = "wd";
    span.textContent = w;
    return i < words.length - 1 ? [span, " "] : [span];
  }));
};
document.fonts?.load('300 100px "PP Playground"').catch(() => {});

// Hover a word: it changes to PP Playground. Its LegoBit width is kept while it does (styles/about-page.css).
if (statement && matchMedia("(hover: hover) and (min-width: 720px)").matches) {
  let word: HTMLElement | null = null;
  const swap = (next: HTMLElement | null) => {
    if (next === word) return;
    word?.classList.remove("is-script");
    word = next;
    if (!word) return;
    word.style.setProperty("--w", `${word.getBoundingClientRect().width}px`);
    word.classList.add("is-script");
  };
  statement.addEventListener("pointerover", (e) => swap((e.target as Element).closest<HTMLElement>(".wd")));
  statement.addEventListener("pointerleave", () => swap(null));
}

if (statement && hello && greet && !reduce) {
  let rush = false; // set by the reader's first scroll, key or tap: finish everything now
  const wait = (ms: number) => (rush ? Promise.resolve() : new Promise<void>((r) => setTimeout(r, ms)));
  const finishNow = () => { rush = true; };
  for (const ev of ["wheel", "keydown", "pointerdown", "touchstart"]) addEventListener(ev, finishNow, { once: true, passive: true });

  const final = greet.textContent ?? "";
  greet.textContent = "";
  greet.dataset.typing = "";
  statement.dataset.run = "";
  hello.classList.add("is-current");

  // the travelling cursor: zero width, so moving it never shifts a letter
  const caret = document.createElement("span");
  caret.className = "caret caret-float";
  caret.setAttribute("aria-hidden", "true");
  caret.textContent = "_";

  const type = async (text: string) => { for (const ch of text) { greet.textContent += ch; await wait(60); } };

  (async () => {
    await loaded;
    await wait(450);
    hello.classList.add("is-typing");
    await type("Szia");
    hello.classList.remove("is-typing");
    await wait(800);
    hello.classList.add("is-typing");
    while (greet.textContent && !rush) { greet.textContent = greet.textContent.slice(0, -1); await wait(45); }
    greet.textContent = "";
    await wait(220);
    await type(final);
    wrapGreeting();
    hello.classList.remove("is-typing");
    await wait(500);
    hello.classList.remove("is-current");

    for (const ln of lines) {
      caret.classList.add("is-typing");
      for (const ch of ln.querySelectorAll<HTMLElement>(".ch")) {
        ch.classList.add("on");
        ch.after(caret);
        await wait(ch.textContent === " " ? 16 : 34);
      }
      caret.classList.remove("is-typing");
      await wait(160);
    }
  })();
} else {
  wrapGreeting();
}

// 2. Words and entries step in once.
const targets = document.querySelectorAll<HTMLElement>("[data-words], [data-rise-in]");
if (reduce || !("IntersectionObserver" in window)) {
  targets.forEach((el) => el.classList.add("is-in"));
} else {
  const io = new IntersectionObserver((entries) => {
    let i = 0;
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      const el = e.target as HTMLElement;
      if (el.hasAttribute("data-rise-in")) el.style.setProperty("--d", `${i++ * 60}ms`);
      el.classList.add("is-in");
      io.unobserve(el);
    }
  }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
  targets.forEach((el) => io.observe(el));
}
