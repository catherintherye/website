// Archive: the picture of the project under the pointer (or the keyboard focus) floats beside it.
import gsap from "gsap";
import { startLenis } from "./smooth";

const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
if (!reduced) startLenis();
const box = document.querySelector<HTMLElement>("[data-peek-box]");
if (box && matchMedia("(hover: hover) and (pointer: fine)").matches) {
  const img = new Image();
  img.alt = "";
  box.append(img);
  const dur = reduced ? 0 : 0.5;
  const x = gsap.quickTo(box, "x", { duration: dur, ease: "power3" }), y = gsap.quickTo(box, "y", { duration: dur, ease: "power3" });
  // beside the pointer, always inside the window
  const at = (px: number, py: number) => {
    const w = box.offsetWidth, h = box.offsetHeight;
    x(px + 32 + w > innerWidth ? px - 32 - w : px + 32);
    y(gsap.utils.clamp(12, Math.max(12, innerHeight - h - 12), py - h / 2));
  };
  document.querySelectorAll<HTMLAnchorElement>("[data-peek]").forEach((row) => {
    const show = () => { if (img.getAttribute("src") !== row.dataset.peek) img.src = row.dataset.peek!; box.classList.add("is-on"); };
    const hide = () => box.classList.remove("is-on");
    row.addEventListener("pointerenter", show);
    row.addEventListener("pointermove", (e) => at(e.clientX, e.clientY));
    row.addEventListener("pointerleave", hide);
    row.addEventListener("focus", () => { if (!row.matches(":focus-visible")) return; show(); const r = row.getBoundingClientRect(); at(r.left + r.width * 0.6, r.top + r.height / 2); });
    row.addEventListener("blur", hide);
  });
}
