// Shelf. The books stand as Elina drew them in her film "Spines", each with its own lean; two lie in a pile.
// Hovering (or focusing) a book straightens it (a lying one stands up), and it turns in 3D from its spine to its front
// cover without growing, while the others part around it. Where the window is too narrow the leaning ones stand up
// straighter to fit. Clicking hands the book to scripts/book.ts, which blacks out everything else.
// The turn is drawn, not modelled: spine, front, top and pages are flat pictures, each skewed to where that side of the
// book is at this point of the turn. The last three are cut from Elina's 3/4 drawing, so the turn ends in it exactly.
// Everything is worked out in film pixels (data/books.ts) and runs on critically damped springs (no overshoot) in
// one loop, the GSAP ticker that also drives Lenis, with dt clamped to 50ms; values land exactly on their targets.
//
// Touch screens: the first tap turns the book, a second tap opens it.

import gsap from "gsap";

type V = { x: number; y: number; lean: number; u: number }; // x, y: moved from its drawn place; u: turned to its front 0–1
type Book = {
  slot: HTMLElement; link: HTMLElement; lean: HTMLElement; spine: HTMLElement; sides: Record<"top" | "pages" | "front", HTMLElement>;
  px: number; py: number; w: number; h: number; open: number; // open: how wide it is, turned
  base: number;
  s: V; v: V; t: V;
};

const KEYS = ["x", "y", "lean", "u"] as const;
const PART = 44, GAP = 8; // room around the turned book: as drawn wide, and at the least
const STEP = 4;       // how the upper lying book leans once it has stepped down
const EDGE = 16;      // CSS px kept free at the sides of the window
// Critically damped (C = 2√K); opening is a touch slower than closing.
const K_IN = 170, K_OUT = 260;
const K_TURN_IN = 95, K_TURN_OUT = 150, K_TURN_CLICKED = 340; // the turn itself takes its time, unless a click is waiting for it
const PAD = 14;       // blank edge around the spine file
// Corners of the 3/4 drawing in its own pixels: front cover from (x, y), w × h; (dx, dy) goes from its front edge to its back.
const DRAWING = { x: 17.3, y: 75.8, w: 451.9, h: 693, dx: 89.8, dy: -58 };
// Turned, the whole drawing (front plus the pages above it) is exactly as tall as the spine: a book never grows on hover.
const TURNED = DRAWING.h / (DRAWING.h - DRAWING.dy);
const damp = (k: number) => 2 * Math.sqrt(k);

const row = document.querySelector<HTMLElement>("[data-row]");
if (row) init(row);

function init(row: HTMLElement) {
  const root = document.documentElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const noHover = matchMedia("(hover: none)");
  const caption = document.querySelector<HTMLElement>(".caption")!;
  const capText = document.querySelector<HTMLElement>("[data-caption]")!;
  const zero = (): V => ({ x: 0, y: 0, lean: 0, u: 0 });
  const rad = (deg: number) => (deg * Math.PI) / 180;

  const books: Book[] = [...row.querySelectorAll<HTMLElement>(".slot")].map((slot) => {
    const css = getComputedStyle(slot);
    const num = (n: string) => parseFloat(css.getPropertyValue(n));
    const base = parseFloat(slot.dataset.lean || "0");
    const b: Book = {
      slot,
      link: slot.querySelector<HTMLElement>(".book")!,
      lean: slot.querySelector(".lean")!,
      spine: slot.querySelector(".face-spine")!,
      sides: { top: slot.querySelector(".side-top")!, pages: slot.querySelector(".side-pages")!, front: slot.querySelector(".side-front")! },
      px: num("--x"), py: num("--y"),
      w: num("--w"), h: num("--h"), open: (num("--h") / DRAWING.h) * (DRAWING.w + DRAWING.dx) * TURNED, base,
      s: zero(), v: zero(), t: zero(),
    };
    b.s.lean = b.t.lean = base;
    return b;
  });

  const ROW_W = parseFloat(row.style.getPropertyValue("--rw"));
  let U = row.offsetWidth / ROW_W; // one film pixel in CSS px
  addEventListener("resize", () => { U = row.offsetWidth / ROW_W; aim(); books.forEach(draw); });

  // ---- targets ----
  let active = -1;
  let locked = false; // a book is open: the shelf ignores the pointer
  let opening = false; // a book was clicked and is finishing its turn: moving the pointer away doesn't cancel it
  const rider = books.find((b) => b.slot.dataset.on)!;        // the book lying on top of …
  const lying = books.find((b) => b.link.dataset.book === rider.slot.dataset.on)!; // … the one lying on the shelf
  const inRow = books.filter((b) => b !== rider);             // everything that stands or lies on the shelf itself
  // How far a book reaches left and right of its foot at a given lean (or, turned to its front, from where its spine was).
  const reach = (b: Book, lean: number, open = false) => {
    if (open) return { l: -b.w / 2, r: -b.w / 2 + b.open };
    const c = (Math.abs(Math.cos(rad(lean))) * b.w) / 2, top = b.h * Math.sin(rad(lean));
    return { l: Math.min(0, top) - c, r: Math.max(0, top) + c };
  };
  // The two lying books count as one pile.
  const pile = (() => {
    const l = reach(lying, lying.base), r = reach(rider, rider.base), d = rider.px - lying.px;
    return { l: Math.min(l.l, d + r.l), r: Math.max(l.r, d + r.r) };
  })();
  const span = (b: Book, lean: number, open = false) => (b === lying && !open ? pile : reach(b, lean, open));
  const sink = (b: Book, lean: number) => (b.w / 2) * Math.sin(rad(Math.abs(lean))); // foot's middle above what it stands on
  const rest = inRow.map((b) => { const r = span(b, b.base); return { l: b.px + r.l, r: b.px + r.r }; });
  const middle = (Math.min(...rest.map((r) => r.l)) + Math.max(...rest.map((r) => r.r))) / 2;
  const shift = ROW_W / 2 - middle; // centre the drawn row

  // Lay the row out again around the open book. `q` is how much of their lean the other books keep.
  const layout = (a: Book, q: number) => {
    const part = GAP + (PART - GAP) * Math.max(0, 2 * q - 1);
    const out: { b: Book; x: number; lean: number }[] = [];
    let right = 0;
    const put = (b: Book, lean: number, gap: number) => {
      const r = span(b, lean, b === a);
      const x = right + gap - r.l;
      out.push({ b, x, lean });
      right = x + r.r;
    };
    inRow.forEach((b, i) => {
      const lean = b === a ? 0 : b === lying || Math.abs(b.base) < 3 ? b.base : b.base * q;
      let gap = i ? rest[i].l - rest[i - 1].r : 0;
      if (gap < 0) gap *= q; // a leaning book hangs over its neighbour, less so as it stands up
      if (i && (b === a || inRow[i - 1] === a)) gap = Math.max(gap, part);
      put(b, lean, gap);
      // The lower book is pulled out and stands up: the one on top of it steps down beside it.
      if (b === lying && b === a) put(rider, STEP, part);
    });
    return { out, width: right };
  };

  function aim() {
    const a = active >= 0 ? books[active] : null;
    books.forEach((b, i) => {
      Object.assign(b.t, zero(), { x: shift, lean: b.base });
      b.slot.style.zIndex = i === active ? "5" : "";
      b.slot.classList.toggle("is-on", i === active); // white book → black (home.css)
    });
    if (a === rider) {
      // The upper book stands up where it is, on the book under it; the others stay put.
      const free = pile.r - pile.l - rider.open;
      const x = lying.px + pile.l + free * 0.62 + rider.w / 2;
      Object.assign(rider.t, { x: shift + x - rider.px, y: rider.py - (lying.py + lying.w / 2), lean: 0, u: 1 });
    } else if (a) {
      const room = (root.clientWidth - 2 * EDGE) / U;
      let q = 1, l = layout(a, q);
      while (l.width > room && q > 0) { q = Math.max(0, q - 0.05); l = layout(a, q); }
      const from = ROW_W / 2 - l.width / 2;
      for (const { b, x, lean } of l.out)
        Object.assign(b.t, { x: from + x - b.px, y: sink(b, b.base) - sink(b, lean), lean, u: b === a ? 1 : 0 });
      if (a === lying) rider.t.y = rider.py - (lying.py - sink(lying, lying.base)) - sink(rider, STEP); // down to the shelf
      else rider.t.x = lying.t.x;
    }
    wake();
  }

  // ---- one loop ----
  let awake = false;
  const wake = () => { awake = true; };
  const draw = (b: Book) => {
    const s = b.s;
    b.lean.style.transform = `translate3d(${(s.x * U).toFixed(2)}px, ${(s.y * U).toFixed(2)}px, 0) rotate(${s.lean.toFixed(3)}deg)`;
    turn(b);
  };
  const turn = (b: Book) => {
    // A lying book stands up first, then turns.
    const u = Math.min(1, Math.max(0, b.s.u)) * Math.max(0, 1 - Math.abs(b.s.lean) / 90);
    const { spine, sides } = b;
    if (u < 0.002) {
      spine.style.transform = ""; spine.style.visibility = "";
      for (const el of Object.values(sides)) el.style.visibility = "";
      return;
    }
    // Everything below is in CSS px, measured from the top left of the upright spine.
    const D = DRAWING, s = (b.h * U) / D.h, w = b.w * U, h = b.h * U;
    const a = (u * Math.PI) / 2, sin = Math.sin(a), cos = Math.cos(a);
    const tilt = 0.04 * Math.sin(2 * a); // the cover's slope while it swings round
    const k = D.h / (D.h - D.dy * sin + D.w * sin * tilt); // the highest corner stays at the spine's height
    // The fold (spine and front share it) travels from the spine's right side to its left.
    const fx = w * (1 - u), fy = h - h * k;
    // Front cover, fold to free edge; and depth, fold to the back of the book. Seen slightly from above.
    const cx = D.w * s * sin * k, cy = -D.w * s * sin * tilt * k;
    const dx = (-w * cos + D.dx * s * sin ** 4) * k, dy = D.dy * s * sin * k;
    const set = (el: HTMLElement, m: number[]) => {
      el.style.transform = `matrix(${m.map((v) => v.toFixed(4)).join(",")})`;
      el.style.visibility = "visible";
    };
    // Lays a side so that the drawing's point (px, py) lands on (x, y), with its two directions going to (a, b) and (c, d).
    const lay = (el: HTMLElement, px: number, py: number, x: number, y: number, a: number, b: number, c: number, d: number) =>
      set(el, [a, b, c, d, x - (px * a + py * c) * s, y - (px * b + py * d) * s]);
    const ax = cx / (D.w * s), ay = cy / (D.w * s);
    lay(sides.front, D.x, D.y, fx, fy, ax, ay, 0, k);
    lay(sides.top, D.x, D.y, fx, fy, ax, ay, (dx / s - D.dx * ax) / D.dy, (dy / s - D.dx * ay) / D.dy);
    if (dx > 0) lay(sides.pages, D.x + D.w, D.y, fx + cx, fy + cy, dx / (D.dx * s), (dy / s - D.dy * k) / D.dx, 0, k);
    else sides.pages.style.visibility = "";
    // The spine, until it has turned away.
    if (dx < 0) {
      const m = -dx / w, n = -dy / w, p = PAD * U;
      // the file starts a blank edge outside the spine, and so does its box
      set(spine, [m, n, 0, k, fx + dx + p - p * m, fy + dy + p - p * n - p * k]);
    } else spine.style.visibility = "hidden";
  };
  gsap.ticker.add((_time, deltaMs) => {
    if (!awake) return;
    const dt = Math.min(deltaMs, 50) / 1000;
    let moving = false;
    for (const b of books) {
      for (const k of KEYS) {
        const k0 = k === "u" ? (b.t.u ? (opening ? K_TURN_CLICKED : K_TURN_IN) : K_TURN_OUT) : active >= 0 ? K_IN : K_OUT;
        if (reduced) { b.s[k] = b.t[k]; b.v[k] = 0; continue; }
        const acc = k0 * (b.t[k] - b.s[k]) - damp(k0) * b.v[k];
        b.v[k] += acc * dt;
        b.s[k] += b.v[k] * dt;
        const near = k === "u" ? 0.0005 : 0.01;
        if (Math.abs(b.t[k] - b.s[k]) > near || Math.abs(b.v[k]) > near) moving = true;
        else { b.s[k] = b.t[k]; b.v[k] = 0; }
      }
      draw(b);
    }
    awake = moving;
  });
  aim();
  for (const b of books) { Object.assign(b.s, b.t); draw(b); }

  // ---- caption (masked, aria-live) ----
  let capTimer = 0;
  const showCaption = (i: number) => {
    clearTimeout(capTimer);
    caption.classList.remove("is-in");
    capTimer = window.setTimeout(() => {
      if (i < 0) { capText.textContent = ""; return; }
      const s = books[i].slot;
      capText.innerHTML = `<span data-n>${s.dataset.n}</span>${s.dataset.title}`;
      caption.classList.add("is-in");
    }, reduced ? 0 : 180);
  };

  const setActive = (i: number) => {
    if (i === active || locked || opening) return; // while a book is being read its place stays open for it to land in
    active = i;
    showCaption(i);
    aim();
  };

  // ---- hit zones ----
  // Hover is worked out from stable zones (where each book is heading, leaning as it leans), never from the moving
  // artwork, so a book can't lose the pointer mid-move and flicker. The turned book's zone is its whole front,
  // and also the place it was taken from.
  const over = (b: Book, at: V, px: number, py: number, pad = 5) => {
    const r = b.slot.getBoundingClientRect(), t = rad(at.lean);
    const dx = (px - (r.left + r.width / 2)) / U - at.x, dy = (py - r.bottom) / U - at.y;
    const x = dx * Math.cos(t) + dy * Math.sin(t), y = dx * Math.sin(t) - dy * Math.cos(t); // y up the spine
    return x >= -b.w / 2 - pad && x <= b.w / 2 + (at.u ? b.open - b.w : 0) + pad && y >= -pad && y <= b.h + pad;
  };
  const drawn = (b: Book): V => ({ x: shift, y: 0, lean: b.base, u: 0 });
  const stage = row.closest<HTMLElement>(".stage");
  const hit = (x: number, y: number) => {
    if (locked || (stage && !stage.classList.contains("is-open"))) return null; // book open / shelf not shown
    if (active >= 0 && (over(books[active], books[active].t, x, y) || over(books[active], drawn(books[active]), x, y))) return active;
    const i = books.findIndex((b) => over(b, b.t, x, y));
    return i < 0 ? null : i;
  };
  // Right beside the open book (the small gaps to its neighbours) it stays open.
  const between = (x: number, y: number) => active >= 0 && over(books[active], books[active].t, x, y, 30);

  // ---- while a book is open the shelf ignores the pointer ----
  document.addEventListener("book:opened", () => { locked = true; root.classList.remove("over-book"); });
  document.addEventListener("book:closed", ((e: CustomEvent<{ id: string }>) => {
    locked = false;
    const i = books.findIndex((b) => b.link.dataset.book === e.detail.id);
    // the closed book lands front out, then turns back onto the shelf
    if (i >= 0) { setActive(i); setTimeout(() => { if (!root.classList.contains("over-book")) setActive(-1); }, 500); }
  }) as EventListener);
  // Opening straight from a /book/<id> URL: that book is opened underneath the reader.
  document.addEventListener("book:pull", ((e: CustomEvent<{ id: string }>) => {
    const i = books.findIndex((b) => b.link.dataset.book === e.detail.id);
    if (i >= 0) { setActive(i); books.forEach((b) => { for (const k of KEYS) { b.s[k] = b.t[k]; b.v[k] = 0; } draw(b); }); }
  }) as EventListener);

  // ---- pointer ----
  let leaveTimer = 0;
  const overBook = (on: boolean) => root.classList.toggle("over-book", on);
  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
    const i = hit(e.clientX, e.clientY);
    overBook(i !== null);
    if (i === null) {
      if (between(e.clientX, e.clientY)) { clearTimeout(leaveTimer); leaveTimer = 0; return; }
      if (active >= 0 && !leaveTimer) leaveTimer = window.setTimeout(() => { leaveTimer = 0; setActive(-1); }, 140);
      return;
    }
    clearTimeout(leaveTimer); leaveTimer = 0;
    setActive(i);
  }, { passive: true });
  document.addEventListener("pointerleave", () => { overBook(false); setActive(-1); });

  // ---- keyboard ----
  books.forEach((b, i) => {
    b.link.addEventListener("focus", () => setActive(i));
    b.link.addEventListener("blur", () => { if (!root.classList.contains("over-book")) setActive(-1); });
  });
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && active >= 0 && !locked) { (document.activeElement as HTMLElement)?.blur(); setActive(-1); }
  });

  // ---- click / tap ----
  // The book is handed over once it stands still and is fully turned (the drawing takes over from exactly there).
  const open = (i: number) => {
    if (opening) return;
    setActive(i);
    opening = true;
    const b = books[i], since = performance.now();
    const ready = () => {
      const off = Math.max(Math.abs(b.s.lean), Math.abs(b.s.x - b.t.x) / 3, Math.abs(b.s.y - b.t.y) / 3, (1 - b.s.u) * 60);
      if (off > 0.3 && performance.now() - since < 1500) { requestAnimationFrame(ready); return; }
      opening = false;
      document.dispatchEvent(new CustomEvent("book:open", { detail: { id: b.link.dataset.book, link: b.link } }));
    };
    ready();
  };
  books.forEach((b, i) => b.link.addEventListener("click", (e) => { e.preventDefault(); if (e.detail === 0) open(i); }));
  document.addEventListener("click", (e) => {
    if (locked) return;
    const i = hit(e.clientX, e.clientY);
    if (i === null) { if (noHover.matches) setActive(-1); return; }
    e.preventDefault();
    if (noHover.matches && active !== i) { setActive(i); return; } // touch: first tap opens the cover
    open(i);
  });
}
