// Opening a book. By the time it is clicked a book has already turned to its front (scripts/shelf.ts). Then:
//  1. The other books fade into the white, only this book stays.
//  2. The same drawing, exactly where it stood, zooms in to the middle, to 80% of the screen at most (MAX).
//  3. The book dissolves into the white pages and their lines rise through masks.
// Closing (button, Esc, browser Back) plays it in reverse and puts the book back on the shelf,
// with focus returned to it. Opening pushes /book/<id>; loading /book/<id> directly shows the book already open.
// Motion: Web Animations API on transform and opacity only, one easing family.

import { ScrollTrigger } from "gsap/ScrollTrigger";

const EASE_IO = "cubic-bezier(.76,0,.18,1)";
const EASE_UI = "cubic-bezier(.2,.8,.2,1)";
// The zoomed book is never more than 80% of the screen's height, nor 80% of its width where that is the tighter limit
// (phones), so it can't touch the edge of any window (Elina, 22 Dec 2026).
const MAX = 0.8;
const INK = { w: 0.952, h: 0.964 }; // the drawn book inside its file, which has a blank edge all round
type Open = { id: string; link: HTMLAnchorElement; slot: HTMLElement; layer: HTMLElement; veil: HTMLElement; img: HTMLImageElement };

const main = document.querySelector<HTMLElement>("[data-open-book]") ?? document.querySelector<HTMLElement>("main");
const reader = document.querySelector<HTMLElement>("[data-reader]");
if (main && reader) init(reader);

function init(reader: HTMLElement) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const t = (ms: number) => (reduced ? 0 : ms);
  const closeBtn = reader.querySelector<HTMLButtonElement>("[data-close]")!;
  const rTitle = reader.querySelector<HTMLElement>("[data-r-title]")!;
  const homeTitle = document.title.replace(/^.* — /, "");
  const lenis = () => (window as unknown as { studioLenis?: { stop(): void; start(): void } }).studioLenis;

  let current: Open | null = null;
  let busy = false;
  let pushed = false; // true when this page put /book/<id> on the history stack

  const play = (el: Element, frames: Keyframe[], ms: number, easing = EASE_IO, delay = 0) =>
    el.animate(frames, { duration: t(ms), easing, delay: t(delay), fill: "forwards" }).finished;

  // The drawing is laid out zoomed in, in the middle of the screen (so it is sharp there); the first keyframe puts it
  // back where the turned book stands on the shelf.
  const place = (slot: HTMLElement, img: HTMLImageElement): Keyframe[] => {
    const at = slot.querySelector<HTMLElement>(".side-front")!.getBoundingClientRect(); // the whole drawing's box
    const k = MAX * Math.min(innerHeight / (at.height * INK.h), innerWidth / (at.width * INK.w)), w = at.width * k, h = at.height * k;
    const left = (innerWidth - w) / 2, top = (innerHeight - h) / 2;
    Object.assign(img.style, { left: `${left}px`, top: `${top}px`, width: `${w}px`, height: `${h}px` });
    return [{ transform: `translate(${at.left - left}px, ${at.top - top}px) scale(${1 / k})` }, { transform: "translate(0px, 0px) scale(1)" }];
  };
  const makeLayer = (slot: HTMLElement) => {
    const layer = document.createElement("div"), veil = document.createElement("div");
    layer.className = "opening"; veil.className = "opening-veil";
    layer.setAttribute("aria-hidden", "true");
    const img = new Image();
    img.src = slot.dataset.drawing!; img.alt = ""; img.decoding = "sync";
    layer.append(veil, img);
    return { layer, veil, img };
  };
  const fill = (slot: HTMLElement) => {
    const id = slot.querySelector<HTMLElement>("[data-book]")!.dataset.book;
    reader.querySelectorAll<HTMLElement>("[data-r-book]").forEach((el) => { el.hidden = el.dataset.rBook !== id; });
    rTitle.textContent = slot.dataset.title ?? "";
    document.title = `${slot.dataset.title} — ${homeTitle}`;
  };

  async function open(id: string, link: HTMLAnchorElement, { push = true, instant = false } = {}) {
    if (busy || current) return;
    busy = true;
    const slot = link.closest<HTMLElement>(".slot")!;
    const { layer, veil, img } = makeLayer(slot);
    current = { id, link, slot, layer, veil, img };
    fill(slot);
    lenis()?.stop();
    document.dispatchEvent(new CustomEvent("book:opened", { detail: { id } }));
    if (push) { history.pushState({ book: id }, "", `/book/${id}`); pushed = true; }

    reader.hidden = false;
    reader.scrollTop = 0;
    const move = place(slot, img);
    if (instant) {
      document.body.append(layer);
      slot.classList.add("is-out");
      reader.classList.add("is-in");
    } else {
      veil.style.opacity = "0";
      reader.style.opacity = "0";
      img.style.transform = String(move[0].transform);
      await img.decode().catch(() => {});
      document.body.append(layer);
      slot.classList.add("is-out");
      const cleared = play(veil, [{ opacity: 0 }, { opacity: 1 }], 220, "ease-out");
      const go = play(img, move, 520, EASE_UI);
      const white = play(reader, [{ opacity: 0 }, { opacity: 1 }], 420, "ease-in-out", 480);
      setTimeout(() => { if (current?.id === id) reader.classList.add("is-in"); }, t(860)); // once the white has come up, so the text never lies over the cover
      await Promise.all([cleared, go, white]);
      reader.style.opacity = "";
      reader.getAnimations().forEach((a) => a.cancel());
    }
    closeBtn.focus({ preventScroll: true });
    busy = false;
  }

  async function close({ fromHistory = false } = {}) {
    if (busy || !current) return;
    if (!fromHistory && pushed) { history.back(); return; } // popstate comes back here
    if (!fromHistory) history.replaceState(null, "", "/");   // opened straight from a /book URL
    busy = true;
    pushed = false;
    const { id, link, slot, layer, veil, img } = current;
    document.dispatchEvent(new CustomEvent("book:closing")); // the shelf has to be on screen (intro.ts)
    // Measured again: the page may have scrolled to the shelf (direct link) or been resized since it opened.
    const move = place(slot, img);
    reader.classList.remove("is-in");
    // The pages dissolve back into the zoomed book, which returns to its place on the shelf.
    await play(reader, [{ opacity: 1 }, { opacity: 0 }], 240, "ease-in-out");
    await Promise.all([
      play(img, [...move].reverse(), 440, EASE_IO),
      play(veil, [{ opacity: 1 }, { opacity: 0 }], 240, "ease-in-out", 200),
    ]);
    reader.hidden = true;
    reader.getAnimations().forEach((a) => a.cancel());
    slot.classList.remove("is-out");
    layer.remove();
    current = null;
    document.title = homeTitle;
    lenis()?.start();
    ScrollTrigger.refresh(); // the scrollbar is back: measure the pinned shelf with it
    document.dispatchEvent(new CustomEvent("book:closed", { detail: { id } }));
    // Focus goes back to the book without its outline; the outline returns with the next Tab.
    link.classList.add("no-ring");
    link.focus({ preventScroll: true });
    busy = false;
  }

  document.addEventListener("book:open", ((e: CustomEvent<{ id: string; link: HTMLAnchorElement }>) => {
    open(e.detail.id, e.detail.link);
  }) as EventListener);
  closeBtn.addEventListener("click", () => close());
  addEventListener("keydown", (e) => {
    if (e.key === "Tab" && !current) document.querySelectorAll(".book.no-ring").forEach((b) => b.classList.remove("no-ring"));
    if (!current) return;
    if (e.key === "Escape") { e.preventDefault(); close(); }
    if (e.key === "Tab") { // focus stays in the dialog
      const stops = [closeBtn, ...reader.querySelectorAll<HTMLElement>(".reader-list:not([hidden]) a")];
      const i = stops.indexOf(document.activeElement as HTMLElement), n = stops.length;
      e.preventDefault();
      stops[i < 0 ? 0 : (i + (e.shiftKey ? n - 1 : 1)) % n].focus();
    }
  });
  addEventListener("popstate", (e) => {
    const id = (e.state as { book?: string } | null)?.book;
    if (current && !id) close({ fromHistory: true });
    else if (!current && id) {
      const link = document.querySelector<HTMLAnchorElement>(`[data-book="${id}"]`);
      if (link) open(id, link, { push: false });
    }
  });

  // Direct visit to /book/<id>: open at once, with that book pulled out underneath.
  const direct = document.querySelector<HTMLElement>("[data-open-book]")?.dataset.openBook;
  if (direct) {
    const link = document.querySelector<HTMLAnchorElement>(`[data-book="${direct}"]`);
    if (link) {
      history.replaceState({ book: direct }, "", location.pathname);
      document.dispatchEvent(new CustomEvent("book:pull", { detail: { id: direct } }));
      requestAnimationFrame(() => open(direct, link, { push: false, instant: true }));
    }
  }
}
