// Portfolio: the pictures float around as solid objects and knock each other away.
//  · Every picture is a body with a hitbox (its own box plus a little air). It wanders on a slowly turning random
//    heading; when two boxes meet they bounce apart with a random kick, a random turn and a small tilt.
//  · Pick one up (mouse, pen or touch) and it shoves the others out of its way; let go and it is thrown.
//    The one you touch comes to the front. A click still opens the project.
//  · A picture under the pointer, or with keyboard focus, slows down so it is easy to catch.
//  · Keyboard: focus a picture and move it with the arrow keys (Shift for bigger steps); it pushes too.
//  · On load the pictures rise into place one after another, then start to move.
// Layers per picture: figure (position) > .float-drift (tilt) > .float-in (entrance) > img (hover scale, CSS).
// Reduced motion: nothing moves by itself; a dragged picture still pushes the others aside, without bounce or throw.

import gsap from "gsap";
import { Draggable } from "gsap/Draggable";
import { startLenis } from "./smooth";
import { loaded } from "./loading";

gsap.registerPlugin(Draggable);

/** The feel of the field. Distances and speeds are px (per second) at 1400 wide and shrink with the page. */
const FEEL = {
  air: 14,             // space kept around every picture: the hitbox is this much bigger, shared between two
  cruise: [34, 62],    // wandering speed, random per picture
  turn: 0.9,           // how restlessly the heading changes (radians per second)
  bounce: 0.9,         // speed kept in a collision
  kick: [70, 170],     // extra random push apart when two pictures touch
  scatter: 0.6,        // random change of direction in a collision (radians, either way)
  tilt: 2.2,           // most a picture tilts when it is hit (degrees)
  spread: 9,           // faint push between all pictures, so they never gather in one corner
  throwMax: 1700,      // fastest throw
  squeeze: 1100,       // how fast an overlap opens up
};

const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
const root = document.documentElement;
const canvas = document.querySelector<HTMLElement>("[data-canvas]");
const { random: rand, clamp } = gsap.utils;

interface Body {
  el: HTMLElement; tilt: HTMLElement;
  bx: number; by: number; w: number; h: number; // place in the layout, and size
  x: number; y: number;                         // top left corner in the field
  vx: number; vy: number;
  heading: number; cruise: number; turn: number;
  r: number; vr: number;                        // tilt and its speed
  held: boolean; calm: boolean;
}

if (canvas) {
  if (!reduced) startLenis();
  const items = [...canvas.querySelectorAll<HTMLElement>("[data-float]")];
  let W = 0, H = 0, s = 1;

  const bodies: Body[] = items.map((el) => ({
    el, tilt: el.querySelector<HTMLElement>(".float-drift")!,
    bx: 0, by: 0, w: 0, h: 0, x: 0, y: 0, vx: 0, vy: 0,
    heading: rand(0, Math.PI * 2), cruise: rand(FEEL.cruise[0], FEEL.cruise[1]), turn: 0,
    r: 0, vr: 0, held: false, calm: false,
  }));

  const measure = () => {
    const w = canvas.clientWidth, wasPhone = W > 0 && W < 768;
    const ratio = W ? w / W : 1, relayout = W > 0 && wasPhone !== w < 768;
    W = w; H = canvas.clientHeight; s = clamp(0.42, 1.2, W / 1400);
    for (const b of bodies) {
      const dx = relayout ? 0 : (b.x - b.bx) * ratio, dy = relayout ? 0 : (b.y - b.by) * ratio;
      b.bx = b.el.offsetLeft; b.by = b.el.offsetTop; b.w = b.el.offsetWidth; b.h = b.el.offsetHeight;
      b.x = clamp(0, W - b.w, b.bx + dx); b.y = clamp(0, H - b.h, b.by + dy);
    }
  };
  const place = (b: Body) => gsap.set(b.el, { x: b.x - b.bx, y: b.y - b.by });
  const mass = (b: Body) => b.w * b.h;

  /** Moves a free picture by (dx, dy), stopping at the field's edge. */
  const shift = (b: Body, dx: number, dy: number) => {
    b.x = clamp(0, W - b.w, b.x + dx); b.y = clamp(0, H - b.h, b.y + dy);
  };

  /** A held picture against a free one: the free one leaves by the nearest side that has room for it. */
  const shove = (a: Body, b: Body, air: number, reach: number) => {
    const ways: [number, number][] = [
      [a.x - air - b.w - b.x, 0], [a.x + a.w + air - b.x, 0], [0, a.y - air - b.h - b.y], [0, a.y + a.h + air - b.y],
    ];
    const open = ways.filter(([dx, dy]) => b.x + dx >= 0 && b.x + dx <= W - b.w && b.y + dy >= 0 && b.y + dy <= H - b.h);
    const [dx, dy] = (open.length ? open : ways).reduce((m, v) => (Math.hypot(...v) < Math.hypot(...m) ? v : m));
    const d = Math.hypot(dx, dy);
    if (!d) return;
    const nx = dx / d, ny = dy / d, go = Math.min(d, reach);
    shift(b, nx * go, ny * go);
    if (reduced) return;
    const want = Math.max(0, a.vx * nx + a.vy * ny) + rand(FEEL.kick[0], FEEL.kick[1]) * s;
    const has = b.vx * nx + b.vy * ny;
    if (has < want * 0.6) hit(b, nx * (want - has), ny * (want - has), nx ? b.y + b.h / 2 - a.y - a.h / 2 : a.x + a.w / 2 - b.x - b.w / 2);
  };

  /** Adds a push, turned by a random angle, and tilts the picture. */
  const hit = (b: Body, ix: number, iy: number, lever: number) => {
    const t = rand(-FEEL.scatter, FEEL.scatter), c = Math.cos(t), n = Math.sin(t);
    b.vx += ix * c - iy * n; b.vy += ix * n + iy * c;
    const v = Math.hypot(b.vx, b.vy), most = FEEL.throwMax * s;
    if (v > most) { b.vx *= most / v; b.vy *= most / v; }
    b.heading = Math.atan2(b.vy, b.vx);
    b.vr += (Math.sign(lever) || 1) * rand(6, 16);
  };

  const collide = (a: Body, b: Body, air: number, reach: number) => {
    const dx = b.x + b.w / 2 - a.x - a.w / 2, dy = b.y + b.h / 2 - a.y - a.h / 2;
    const ox = (a.w + b.w) / 2 + air - Math.abs(dx), oy = (a.h + b.h) / 2 + air - Math.abs(dy);
    if (ox <= 0 || oy <= 0 || (a.held && b.held)) return;
    if (a.held) return shove(a, b, air, reach);
    if (b.held) return shove(b, a, air, reach);
    // two free pictures: part along the shallower side, the lighter one gives way more
    const nx = ox < oy ? Math.sign(dx) || 1 : 0, ny = nx ? 0 : Math.sign(dy) || 1;
    const depth = Math.min(ox, oy, reach), ma = mass(a), mb = mass(b), ka = mb / (ma + mb), kb = 1 - ka;
    const ax = a.x, ay = a.y, cx = b.x, cy = b.y;
    shift(a, -nx * depth * ka, -ny * depth * ka);
    shift(b, nx * depth * kb, ny * depth * kb);
    // whatever the edge of the field stopped, the other one takes over
    const left = depth - (Math.abs(a.x - ax) + Math.abs(a.y - ay) + Math.abs(b.x - cx) + Math.abs(b.y - cy));
    if (left > 0.01) { shift(a, -nx * left, -ny * left); shift(b, nx * left, ny * left); }
    if (reduced) return;
    const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
    if (closing <= 0) return; // already parting
    const j = closing * (1 + FEEL.bounce) + rand(FEEL.kick[0], FEEL.kick[1]) * s;
    const lever = nx ? dy : -dx;
    hit(a, -nx * j * ka, -ny * j * ka, lever);
    hit(b, nx * j * kb, ny * j * kb, lever);
  };

  /** Wandering, walls and the faint spread. warm eases the motion in after the entrance. */
  const wander = (b: Body, dt: number, warm: number) => {
    b.turn += (rand(-1, 1) * FEEL.turn * 6 - b.turn) * Math.min(1, dt * 2);
    b.heading += b.turn * dt;
    const goal = b.calm ? 0 : b.cruise * s * warm, v = Math.hypot(b.vx, b.vy);
    const ease = 1 - Math.exp(-dt * (0.9 + v / (420 * s) + (b.calm ? 3 : 0)));
    b.vx += (Math.cos(b.heading) * goal - b.vx) * ease;
    b.vy += (Math.sin(b.heading) * goal - b.vy) * ease;
    if (!b.calm) for (const o of bodies) {
      if (o === b) continue;
      const dx = b.x + b.w / 2 - o.x - o.w / 2, dy = b.y + b.h / 2 - o.y - o.h / 2, d = Math.hypot(dx, dy) || 1;
      const f = Math.max(0, 1 - d / (W * 0.6)) * FEEL.spread * s * warm * dt;
      b.vx += (dx / d) * f; b.vy += (dy / d) * f;
    }
    b.x += b.vx * dt; b.y += b.vy * dt;
    // the field's edges; the top one leaves room for the menu
    const edge = 12 * s, top = 84 * s + 12, sideX = b.x < edge ? 1 : b.x > W - b.w - edge ? -1 : 0;
    const sideY = b.y < top ? 1 : b.y > H - b.h - edge ? -1 : 0;
    if (sideX && b.vx * sideX < 0) { b.vx *= -FEEL.bounce; b.heading = Math.atan2(b.vy, b.vx); }
    if (sideY && b.vy * sideY < 0) { b.vy *= -FEEL.bounce; b.heading = Math.atan2(b.vy, b.vx); }
    shift(b, sideX * 60 * s * dt, sideY * 60 * s * dt);
    // tilt: a soft spring back to straight
    b.vr += (-b.r * 9 - b.vr * 2.4) * dt;
    b.r = clamp(-FEEL.tilt, FEEL.tilt, b.r + b.vr * dt);
  };

  let warm = reduced ? 1 : 0;
  const step = (_t: number, ms: number) => {
    const dt = Math.min(ms / 1000, 1 / 30);
    if (!dt) return;
    const held = bodies.filter((b) => b.held);
    // follow the hand in small steps, so a fast drag pushes pictures instead of jumping over them
    let far = 0;
    const goals = held.map((b) => {
      const x = b.bx + Number(gsap.getProperty(b.el, "x")), y = b.by + Number(gsap.getProperty(b.el, "y"));
      far = Math.max(far, Math.hypot(x - b.x, y - b.y));
      return { x, y, fx: b.x, fy: b.y };
    });
    const n = Math.min(24, Math.max(1, Math.ceil(far / (18 * s)))), h = dt / n;
    held.forEach((b, i) => {
      const k = 1 - Math.exp(-dt * 18);
      b.vx += ((goals[i].x - b.x) / dt - b.vx) * k; b.vy += ((goals[i].y - b.y) / dt - b.vy) * k;
      b.r += -b.r * Math.min(1, dt * 8); b.vr = 0;
    });
    const air = FEEL.air * s, reach = far / n + FEEL.squeeze * s * h;
    for (let i = 1; i <= n; i++) {
      held.forEach((b, j) => { const g = goals[j]; b.x = g.fx + ((g.x - g.fx) * i) / n; b.y = g.fy + ((g.y - g.fy) * i) / n; });
      if (!reduced) for (const b of bodies) if (!b.held) wander(b, h, warm);
      for (let pass = 0; pass < 3; pass++)
        for (let p = 0; p < bodies.length; p++) for (let q = p + 1; q < bodies.length; q++) collide(bodies[p], bodies[q], air, reach);
    }
    for (const b of bodies) {
      if (!b.held) place(b);
      if (!reduced) gsap.set(b.tilt, { rotation: b.r });
    }
  };

  measure();
  if (reduced) gsap.ticker.add(step);
  else {
    const rise = gsap.from(items.map((el) => el.querySelector(".float-in")), {
      yPercent: 28, autoAlpha: 0, duration: 1.3, ease: "expo.out", stagger: 0.09, delay: 0.15, paused: true,
    });
    loaded.then(() => {
      measure();
      rise.play();
      gsap.ticker.add(step);
      gsap.to({ v: 0 }, { v: 1, duration: 2, delay: 0.5, ease: "sine.inOut", onUpdate() { warm = (this.targets()[0] as { v: number }).v; } });
    });
  }

  let z = items.length;
  const front = (el: HTMLElement) => { el.style.zIndex = String(++z); };
  const letGo = (b: Body, thrown: boolean) => {
    b.held = false;
    if (reduced || !thrown) { b.vx = b.vy = 0; return; }
    const v = Math.hypot(b.vx, b.vy), most = FEEL.throwMax * s;
    if (v > most) { b.vx *= most / v; b.vy *= most / v; }
    if (v > 1) b.heading = Math.atan2(b.vy, b.vx);
  };

  let dragged = false;
  Draggable.create(items, {
    type: "x,y",
    bounds: canvas,
    edgeResistance: 1,
    zIndexBoost: false,
    // the custom cursor (fine pointers) stands in for grab / grabbing
    cursor: fine ? "none" : "grab",
    activeCursor: fine ? "none" : "grabbing",
    minimumMovement: 3,
    onPress() {
      const b = bodies[items.indexOf(this.target as HTMLElement)];
      gsap.killTweensOf(b.el);
      b.held = true; b.vx = b.vy = 0; dragged = false;
      front(b.el);
    },
    onDragStart() { dragged = true; (this.target as HTMLElement).classList.add("is-held"); root.classList.add("is-dragging"); },
    onRelease() {
      (this.target as HTMLElement).classList.remove("is-held"); root.classList.remove("is-dragging");
      letGo(bodies[items.indexOf(this.target as HTMLElement)], dragged);
    },
  });

  bodies.forEach((b) => {
    const { el } = b;
    const settle = () => { b.calm = (fine && el.matches(":hover")) || el.matches(":focus-visible"); };
    for (const type of ["pointerenter", "pointerleave", "focus", "blur"]) el.addEventListener(type, settle);
    let goal: { x: number; y: number } | null = null;
    el.addEventListener("keydown", (e) => {
      const far = e.shiftKey ? 80 : 24;
      const dir: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
      const v = dir[e.key];
      if (!v) return;
      e.preventDefault();
      front(el);
      const from = b.held && goal ? goal : { x: b.x, y: b.y };
      goal = { x: clamp(0, W - b.w, from.x + v[0] * far), y: clamp(0, H - b.h, from.y + v[1] * far) };
      b.held = true;
      gsap.to(el, {
        x: goal.x - b.bx, y: goal.y - b.by, duration: reduced ? 0.01 : 0.35, ease: "power3.out", overwrite: true,
        onComplete: () => gsap.delayedCall(0.05, () => { if (!gsap.isTweening(el)) letGo(b, false); }),
      });
    });
  });

  // A new window width: the pictures keep their places as a share of the page (phones have their own layout).
  let t = 0;
  addEventListener("resize", () => {
    clearTimeout(t);
    t = window.setTimeout(() => { if (canvas.clientWidth === W) return; measure(); bodies.forEach(place); }, 150);
  });

  if (import.meta.env.DEV) (window as unknown as { folio: unknown }).folio = { bodies, step };
}
