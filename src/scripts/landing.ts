// Motion for the new landing page (/new): preloader, smooth scroll, reveals, menu, cursor and hover previews.
import Lenis from "lenis";

const root = document.querySelector<HTMLElement>(".landing");
if (root) init(root);

function init(root: HTMLElement) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(pointer: fine)").matches;

  // ---- Smooth scroll ----
  const lenis = reduced ? null : new Lenis({ lerp: 0.085, wheelMultiplier: 0.9 });
  const scrollTo = (target: string | number) => {
    if (lenis) lenis.scrollTo(target as any, { duration: 1.6 });
    else if (typeof target === "number") scrollTo_(target);
    else document.querySelector(target)?.scrollIntoView();
  };
  const scrollTo_ = (y: number) => window.scrollTo({ top: y });

  // ---- Preloader: count to 100 while fonts and images load ----
  const loader = root.querySelector<HTMLElement>("[data-loader]")!;
  const countEl = root.querySelector<HTMLElement>("[data-count]")!;
  let loaded = false;
  Promise.all([
    document.fonts.ready,
    new Promise((r) => (document.readyState === "complete" ? r(0) : addEventListener("load", r, { once: true }))),
  ]).then(() => (loaded = true));
  setTimeout(() => (loaded = true), 4000); // never hold the page hostage

  const reveal = () => {
    loader.classList.add("is-done");
    root.classList.add("is-ready");
    lenis?.start();
    sessionStorage.setItem("ef-loader-seen", "1");
  };
  // The counter plays once per visit; coming back to this page in the same tab skips it.
  if (reduced || sessionStorage.getItem("ef-loader-seen")) {
    loader.style.display = "none";
    requestAnimationFrame(reveal);
  } else {
    lenis?.stop();
    const start = performance.now();
    let shown = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 1800);
      const target = loaded ? 100 * (1 - Math.pow(1 - t, 3)) : Math.min(90, 100 * (1 - Math.pow(1 - t, 3)));
      shown += (target - shown) * 0.18;
      const n = Math.round(shown);
      countEl.textContent = String(n);
      if (n >= 100) setTimeout(reveal, 250);
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  // ---- Scroll reveals ----
  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => e.isIntersecting && (e.target.classList.add("is-in"), io.unobserve(e.target))),
    { rootMargin: "0px 0px -8% 0px" },
  );
  root.querySelectorAll("[data-reveal]").forEach((el) => io.observe(el));

  // ---- Parallax on the statement + hide the small print over the contact section ----
  const speedEls = [...root.querySelectorAll<HTMLElement>("[data-speed]")];
  const infobar = root.querySelector<HTMLElement>(".infobar");
  const outro = root.querySelector<HTMLElement>(".outro");
  const header = root.querySelector<HTMLElement>(".top");
  const onScroll = () => {
    const y = scrollY;
    if (!reduced) for (const el of speedEls) el.style.transform = `translate3d(0, ${y * (1 - Number(el.dataset.speed))}px, 0)`;
    if (infobar && outro) infobar.classList.toggle("is-hidden", outro.getBoundingClientRect().top < innerHeight * 0.9);
    if (header && outro) header.classList.toggle("on-blue", outro.getBoundingClientRect().top < 40);
  };
  lenis ? lenis.on("scroll", onScroll) : addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // ---- Anchor links + back to top ----
  root.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((a) =>
    a.addEventListener("click", (e) => {
      e.preventDefault();
      closeMenu();
      scrollTo(a.getAttribute("href")!);
    }),
  );
  root.querySelector("[data-top]")?.addEventListener("click", () => scrollTo(0));

  // ---- Menu ----
  const menu = root.querySelector<HTMLElement>("[data-menu]")!;
  const openBtn = root.querySelector<HTMLButtonElement>("[data-menu-open]")!;
  function openMenu() {
    menu.classList.add("is-open");
    menu.setAttribute("aria-hidden", "false");
    openBtn.setAttribute("aria-expanded", "true");
    lenis?.stop();
    menu.querySelector<HTMLElement>("[data-menu-close]")?.focus();
  }
  function closeMenu() {
    if (!menu.classList.contains("is-open")) return;
    menu.classList.remove("is-open");
    menu.setAttribute("aria-hidden", "true");
    openBtn.setAttribute("aria-expanded", "false");
    lenis?.start();
    openBtn.focus();
  }
  openBtn.addEventListener("click", openMenu);
  menu.querySelector("[data-menu-close]")?.addEventListener("click", closeMenu);
  addEventListener("keydown", (e) => e.key === "Escape" && closeMenu());

  // ---- Custom cursor + image preview that trails the pointer ----
  if (finePointer && !reduced) {
    const cursor = root.querySelector<HTMLElement>("[data-cursor]")!;
    const box = root.querySelector<HTMLElement>("[data-preview-box]")!;
    const img = box.querySelector("img")!;
    let mx = innerWidth / 2, my = innerHeight / 2, cx = mx, cy = my, px = mx, py = my;

    addEventListener("pointermove", (e) => {
      mx = e.clientX; my = e.clientY;
      cursor.classList.add("is-on");
      const link = (e.target as Element).closest("a, button");
      cursor.classList.toggle("is-link", !!link && !link.closest("[data-preview]"));
    });
    document.addEventListener("pointerleave", () => cursor.classList.remove("is-on"));
    addEventListener("pointerdown", () => cursor.classList.add("is-down"));
    addEventListener("pointerup", () => cursor.classList.remove("is-down"));

    root.querySelectorAll<HTMLElement>("[data-preview]").forEach((el) => {
      const src = el.dataset.preview;
      if (!src) return;
      el.addEventListener("pointerenter", () => {
        if (img.getAttribute("src") !== src) img.src = src;
        box.classList.toggle("is-cutout", src.endsWith(".png"));
        box.classList.add("is-on");
      });
      el.addEventListener("pointerleave", () => box.classList.remove("is-on"));
    });

    const loop = () => {
      cx += (mx - cx) * 0.35; cy += (my - cy) * 0.35;
      px += (mx - px) * 0.12; py += (my - py) * 0.12;
      cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      const tilt = Math.max(-8, Math.min(8, (mx - px) * 0.08));
      box.style.transform = `translate3d(${px}px, ${py}px, 0) translate(32px, -55%) rotate(${tilt}deg)`;
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  // ---- Lenis frame loop ----
  if (lenis) {
    const raf = (t: number) => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  }
}
