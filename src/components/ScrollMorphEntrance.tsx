// Port of the Framer code override `ScrollMorphEntrance` (original kept in framer/code/).
// A dot grows, becomes a triangle, then a square that turns cobalt and fills the screen
// while the visitor scrolls through a tall section, then the overlay fades away.
import { useEffect, useRef } from "react";
import { motion, useMotionValue, useTransform } from "motion/react";

const mono = '"Roboto Mono", "Courier New", monospace';
const center = { position: "absolute", left: "50%", top: "50%", x: "-50%", y: "-50%", pointerEvents: "none" } as const;

export default function ScrollMorphEntrance() {
  const sectionRef = useRef<HTMLElement>(null);
  const progress = useMotionValue(0);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0, last = 0, smoothed = 0;
    const update = (time: number) => {
      const section = sectionRef.current;
      if (section) {
        const rect = section.getBoundingClientRect();
        const distance = Math.max(1, rect.height - window.innerHeight);
        const target = Math.min(1, Math.max(0, -rect.top / distance));
        if (reduced.matches) {
          smoothed = target;
        } else {
          const dt = last > 0 ? Math.min(0.064, (time - last) / 1000) : 1 / 60;
          smoothed += (target - smoothed) * (1 - Math.exp(-9 * dt));
          if (Math.abs(target - smoothed) < 0.0009) smoothed = target;
        }
        last = time;
        progress.set(reduced.matches ? smoothed : 1 - Math.pow(1 - smoothed, 1.2));
      }
      frame = requestAnimationFrame(update);
    };
    frame = requestAnimationFrame(update);
    return () => cancelAnimationFrame(frame);
  }, [progress]);

  const overlayOpacity = useTransform(progress, (v) => {
    if (v <= 0.94) return 1;
    const t = Math.min(1, (v - 0.94) / 0.06);
    return Math.pow(1 - t, 3);
  });
  const overlayVisibility = useTransform(overlayOpacity, (o) => (o <= 0.001 ? "hidden" : "visible"));
  const arrowOpacity = useTransform(progress, [0, 0.025, 1], [1, 0, 0]);
  const circleSize = useTransform(progress, [0, 0.15, 1], ["60px", "150px", "150px"]);
  const circleOpacity = useTransform(progress, [0, 0.38, 0.52, 1], [1, 1, 0, 0]);
  const triangleOpacity = useTransform(progress, [0, 0.38, 0.52, 0.64, 1], [0, 0, 1, 0, 0]);
  const squareOpacity = useTransform(progress, [0, 0.52, 0.64, 1], [0, 0, 1, 1]);
  const squareColor = useTransform(progress, [0, 0.64, 0.72, 1], ["#000000", "#000000", "#1800F3", "#1800F3"]);
  const squareSize = useTransform(progress, [0, 0.72, 0.78, 0.84, 0.9, 0.95, 1], ["150px", "150px", "350px", "550px", "900px", "180vmax", "260vmax"]);
  const squareRotate = useTransform(progress, [0, 0.72, 0.8, 0.88, 1], [0, 0, 45, 20, 0]);
  const quoteOpacity = useTransform(progress, [0, 0.24, 0.32, 0.56, 0.64, 1], [0, 0, 1, 1, 0, 0]);
  const quoteY = useTransform(progress, [0, 0.24, 0.32, 0.56, 0.64, 1], [121, 121, 111, 111, 119, 119]);
  const authorOpacity = useTransform(progress, [0, 0.44, 0.52, 0.56, 0.64, 1], [0, 0, 1, 1, 0, 0]);
  const authorY = useTransform(progress, [0, 0.44, 0.52, 0.56, 0.64, 1], [159, 159, 149, 149, 157, 157]);

  const text = { fontFamily: mono, fontSize: 20, lineHeight: 1.2, whiteSpace: "nowrap", color: "#000" } as const;

  return (
    <section ref={sectionRef} style={{ height: "450vh", background: "#fff", position: "relative" }} aria-label="Intro: everything starts from a dot. Wassily Kandinsky">
      <motion.div style={{ position: "fixed", inset: 0, zIndex: 9, pointerEvents: "none", background: "#fff", opacity: overlayOpacity, visibility: overlayVisibility }}>
        <motion.div style={{ position: "absolute", left: "50%", top: "calc(50% + 70px)", x: "-50%", opacity: arrowOpacity }}>
          <motion.svg width={67} height={74} viewBox="0 0 74 67" animate={{ y: [0, 8, 0] }} transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }} style={{ rotate: 90 }}>
            <path fill="#1800F3" d="M37.3261 0L43.6093 0L43.6093 3.12861C43.6093 18.0956 55.8428 30.2786 70.8717 30.2786L74 30.2786L74 36.5358L70.8584 36.5358C55.8295 36.5358 43.596 48.7984 43.596 63.8846L43.596 67.0133L37.3128 67.0133L37.3128 63.8846C37.3128 52.6296 42.8771 42.6339 51.3833 36.5358L0 36.5358L0 30.2786L51.3434 30.2786C42.8638 24.207 37.3261 14.3041 37.3261 3.12861L37.3261 0Z" />
          </motion.svg>
        </motion.div>
        <motion.div style={{ ...center, width: circleSize, height: circleSize, borderRadius: "50%", background: "#000", opacity: circleOpacity }} />
        <motion.div style={{ ...center, width: 150, height: 150, background: "#000", clipPath: "polygon(50% 0%, 100% 100%, 0% 100%)", opacity: triangleOpacity }} />
        <motion.div style={{ ...center, width: squareSize, height: squareSize, backgroundColor: squareColor, opacity: squareOpacity, rotate: squareRotate }} />
        <motion.div style={{ ...center, y: quoteY, opacity: quoteOpacity, ...text, textTransform: "uppercase" }}>Everything starts from a dot</motion.div>
        <motion.div style={{ ...center, y: authorY, opacity: authorOpacity, ...text }}>— Wassily Kandinsky</motion.div>
      </motion.div>
    </section>
  );
}
