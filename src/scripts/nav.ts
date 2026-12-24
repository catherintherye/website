// On the reading pages (projects, archive, about) the menu steps aside while the visitor scrolls down, so it never lies
// over the text, and comes back with the first scroll up, at the top of the page, or with keyboard focus.
const nav = document.querySelector<HTMLElement>(".nav");
if (nav && document.querySelector(".work, .archive, .ab")) {
  let last = scrollY;
  addEventListener("scroll", () => {
    const y = Math.max(0, scrollY);
    if (y < 120) nav.classList.remove("is-away");
    else if (Math.abs(y - last) < 6) return; // a trembling finger is not a direction
    else nav.classList.toggle("is-away", y > last);
    last = y;
  }, { passive: true });
  nav.addEventListener("focusin", () => nav.classList.remove("is-away"));
}
