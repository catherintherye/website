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

// The greeting is typed as plain text; once it reads "Hi, I'm Elina" its words get the same spans as the other lines
// (.wd: the same word in Catcher on hover, CSS only), with the three words from the <template>.
const greetHand = statement?.querySelector<HTMLTemplateElement>("[data-greet-hand]")?.content.children;
const wrapGreeting = () => {
  if (!greet) return;
  const words = (greet.textContent ?? "").split(" ");
  greet.replaceChildren(...words.flatMap((w, i) => {
    const span = document.createElement("span");
    span.className = "wd";
    const text = document.createElement("span");
    text.className = "wd-text";
    text.textContent = w;
    span.append(text);
    if (greetHand?.[i]) span.append(greetHand[i].cloneNode(true));
    return i < words.length - 1 ? [span, " "] : [span];
  }));
};

if (statement && hello && greet && !reduce) {
  let rush = false; // set by the reader's first scroll, key or tap: finish everything now
  const wait = (ms: number) => (rush ? Promise.resolve() : new Promise<void>((r) => setTimeout(r, ms)));
  const finishNow = () => { rush = true; };
  for (const ev of ["wheel", "keydown", "pointerdown", "touchstart"]) addEventListener(ev, finishNow, { once: true, passive: true });

  const final = greet.textContent ?? "";
  greet.textContent = "";
  greet.dataset.typing = "";
  statement.dataset.run = "typing"; // a word answers the pointer once all its letters stand (about-page.css)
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
    statement.dataset.run = "done";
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
