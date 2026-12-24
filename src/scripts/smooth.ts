// One Lenis instance per page, driven by the GSAP ticker (the same loop as the shelf springs, the cursor,
// the floating portfolio and the hover reveals) and wired to ScrollTrigger. Shared by Home and Portfolio.

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger);

let lenis: Lenis | null = null;

export function startLenis() {
  if (lenis) return lenis;
  const l = new Lenis({ lerp: 0.1, wheelMultiplier: 0.9 });
  lenis = l;
  (window as unknown as { studioLenis: Lenis }).studioLenis = l;
  l.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((t) => l.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  return l;
}

export const getLenis = () => lenis;

/** Smooth-scroll to an element (or jump, under reduced motion / without Lenis). */
export function scrollToEl(el: Element, immediate = false) {
  lenis?.resize(); // the pinned intro makes the page longer: measure again, or the jump stops at the old end
  if (lenis) lenis.scrollTo(el as HTMLElement, { immediate, duration: 1.4, force: true });
  else el.scrollIntoView({ behavior: immediate ? "auto" : "smooth" });
}
