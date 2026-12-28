// About statement, after Elina's notes on the Figma frame: hovering "Product Designer" / "experiment with type," / "interfaces" / "in between."
// shows the Hana app in a hand / her white hand lettering / the mozi.m screens / the "corbusier building_01" model as a picture that flows up under the
// pointer: the frame opens from the bottom while the picture rises and settles inside it, then it trails the pointer.
// Leaving wipes it up and out.
// Fine pointers only for the hover; a tap shows the picture for a moment on touch screens.
// Everything runs on the GSAP ticker (the same loop as Lenis and the cursor).

import gsap from "gsap";

const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

const box = document.querySelector<HTMLElement>("[data-peek-box]");
const frame = document.querySelector<HTMLElement>("[data-peek-frame]");
const words = [...document.querySelectorAll<HTMLElement>("[data-peek]")];
if (box && frame && words.length) {
  const imgs = new Map([...box.querySelectorAll<HTMLImageElement>("[data-peek-img]")].map((im) => [im.dataset.peekImg!, im]));
  // The pictures are small; fetch them, and Catcher Light, as soon as the page is idle so the first hover is instant.
  const warm = () => { document.fonts.load("300 100px Catcher").catch(() => {}); imgs.forEach((im) => { im.loading = "eager"; im.decode().catch(() => {}); }); };
  ("requestIdleCallback" in window ? requestIdleCallback : setTimeout)(warm as () => void);

  const pos = { x: 0, y: 0 }, aim = { x: 0, y: 0 };
  let active: string | null = null, word: HTMLElement | null = null, bw = 0, bh = 0, touchTimer = 0;

  const show = (key: string, el: HTMLElement, x: number, y: number) => {
    if (active === key) return;
    const fresh = !active;
    active = key; word = el;
    aim.x = x; aim.y = y;
    if (fresh) { pos.x = x; pos.y = y; }
    box.dataset.key = key;
    imgs.forEach((im, k) => im.classList.toggle("is-on", k === key));
    box.classList.add("is-on");
    bw = box.offsetWidth; bh = box.offsetHeight;
    const img = imgs.get(key)!;
    gsap.killTweensOf([frame, ...imgs.values()]);
    if (reduced) { gsap.set(frame, { clipPath: "inset(0% 0% 0% 0%)" }); gsap.set(img, { yPercent: 0, scale: 1 }); return; }
    gsap.fromTo(frame, { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.75, ease: "expo.out" });
    gsap.fromTo(img, { yPercent: 24, scale: 1.14 }, { yPercent: 0, scale: 1, duration: 1.05, ease: "expo.out" });
  };
  const hide = () => {
    if (!active) return;
    const img = imgs.get(active)!;
    active = null; word = null;
    gsap.killTweensOf([frame, img]);
    if (reduced) { box.classList.remove("is-on"); return; }
    gsap.to(frame, { clipPath: "inset(0% 0% 100% 0%)", duration: 0.5, ease: "power3.in", onComplete: () => { if (!active) box.classList.remove("is-on"); } });
    gsap.to(img, { yPercent: -14, duration: 0.5, ease: "power3.in" });
  };

  words.forEach((el) => {
    el.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse" || e.pointerType === "pen") show(el.dataset.peek!, el, e.clientX, e.clientY); });
    el.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse" || e.pointerType === "pen") hide(); });
    // Touch: a tap shows the picture for a moment.
    el.addEventListener("pointerup", (e) => {
      if (e.pointerType !== "touch") return;
      clearTimeout(touchTimer);
      if (active === el.dataset.peek) { hide(); return; }
      if (active) { active = null; }
      show(el.dataset.peek!, el, e.clientX, e.clientY);
      touchTimer = window.setTimeout(hide, 1800);
    });
  });
  addEventListener("pointermove", (e) => { if (active && e.pointerType !== "touch") { aim.x = e.clientX; aim.y = e.clientY; } }, { passive: true });
  addEventListener("resize", () => { if (active) { bw = box.offsetWidth; bh = box.offsetHeight; } });
  addEventListener("scroll", () => { if (active && touchTimer) { clearTimeout(touchTimer); touchTimer = 0; hide(); } }, { passive: true });
  addEventListener("blur", hide);

  gsap.ticker.add((_t, dt) => {
    if (!box.classList.contains("is-on")) return;
    // The page can scroll under a still pointer: once the pointer is no longer over the word, let go.
    if (active && word && !touchTimer) {
      const under = document.elementFromPoint(aim.x, aim.y);
      if (!under || under.closest("[data-peek]") !== word) hide();
    }
    const k = reduced ? 1 : 1 - Math.exp(-Math.min(dt, 50) / 1000 * 11);
    pos.x += (aim.x - pos.x) * k; pos.y += (aim.y - pos.y) * k;
    // Centred on the pointer, kept inside the window.
    const m = 16;
    const x = Math.min(innerWidth - bw - m, Math.max(m, pos.x - bw / 2));
    let y = Math.min(innerHeight - bh - m, Math.max(m, pos.y - bh / 2));
    // All but the building lie in front of the words: under their line (or over it, low on the screen), so the word stays in view.
    if (box.dataset.key !== "corbusier") {
      const r = words.find((w) => w.dataset.peek === box.dataset.key)!.getBoundingClientRect();
      y = r.bottom + 8 + bh < innerHeight - m ? r.bottom + 8 : Math.max(m, r.top - bh - 8);
    }
    box.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
  });
}
