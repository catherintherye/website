// Films on the project pages (components/Film.astro): they play while they are on screen and stop when they are not.
// A film the visitor paused stays paused.
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

document.querySelectorAll<HTMLElement>("[data-film]").forEach((box) => {
  const video = box.querySelector("video")!, btn = box.querySelector<HTMLButtonElement>("[data-film-btn]")!;
  let wanted = !reduced;
  const say = () => { btn.textContent = video.paused ? "Play" : "Pause"; };
  const start = () => { video.play().catch(say); }; // refused (battery saver): the button still offers "Play"
  video.addEventListener("play", say);
  video.addEventListener("pause", say);
  btn.addEventListener("click", () => {
    wanted = video.paused;
    if (wanted) start(); else video.pause();
  });
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && wanted) start();
    else if (!e.isIntersecting) video.pause();
  }, { threshold: 0.25 }).observe(box);
});
