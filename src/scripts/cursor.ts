// Cursor, fine pointers only (mouse / trackpad): Elina's Figma cursor, a small pixel arrow, over everything on the site
// (Elina, 22 Dec 2026). It sits exactly on the pointer, tip first, with no trailing. Only text fields keep the browser's
// own text cursor.

const fine = matchMedia("(hover: hover) and (pointer: fine)");
const arrow = document.querySelector<HTMLElement>(".cursor-arrow");

if (arrow && fine.matches) {
  const root = document.documentElement;
  root.classList.add("has-cursor");
  let seen = false;
  // capture: a dragged picture may keep its pointer events to itself
  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
    arrow.style.transform = `translate3d(${e.clientX - 1}px, ${e.clientY - 1}px, 0)`;
    arrow.dataset.state = e.target instanceof Element && e.target.closest("input, textarea, select") ? "text" : "";
    if (!seen) { seen = true; root.classList.add("cursor-on"); }
  }, { passive: true, capture: true });
  document.addEventListener("pointerleave", () => root.classList.remove("cursor-on"));
  document.addEventListener("pointerenter", () => { if (seen) root.classList.add("cursor-on"); });
}

// The logo replays the whole intro: forget that it was seen, then let the link load "/" as usual.
document.querySelector(".nav-mark")?.addEventListener("click", () => {
  try { sessionStorage.removeItem("ef-intro-seen"); } catch {}
});
