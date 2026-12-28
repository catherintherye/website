// The lines in Elina's handwriting that type themselves on the landing page: "Everything starts from a dot." under the
// film's square, and "Hi, I'm Elina / I design things worth remembering." under her loading square on the black after it.
// Everything is in the film's own pixels (2816 × 1756), so both have the same size and the same place under their square.
// Sizes are Elina's, from Figma (28 Dec 2026): capitals 18px tall on a 1440 screen, the phrase on one line there.
import hand from "./handwriting.json";

const WIDE = 0.1999, PHONE = 0.2044; // scale of the letters (200 units = a capital)
const MID = 1408, FIRST = 1111, NEXT = 81; // centre, first baseline, distance to the next line
type Key = keyof typeof hand;
const w = (k: Key) => hand[k].w;
const at = (x: number, y: number, s: number) => `translate(${x.toFixed(1)}px, ${y}px) scale(${s})`;
const mid = (k: Key, line: number) => at(MID - (w(k) * PHONE) / 2, FIRST + NEXT * line, PHONE);
/** two pieces side by side on one centred line, `gap` apart */
const pair = (a: Key, b: Key, gap: number, line: number) => {
  const x = MID - (w(a) * WIDE + gap + w(b) * WIDE) / 2;
  return [at(x, FIRST + NEXT * line, WIDE), at(x + w(a) * WIDE + gap, FIRST + NEXT * line, WIDE)];
};
const [p1, p2] = pair("[intro 1]", "[intro 2]", 16, 0);
const [h2, h3] = pair("[hello 2]", "[hello 3]", 26, 1);

export interface Line { d: string[]; wide: string; phone: string }
export const phrase: Line[] = [
  { d: hand["[intro 1]"].d, wide: p1, phone: mid("[intro 1]", 0) },
  { d: hand["[intro 2]"].d, wide: p2, phone: mid("[intro 2]", 1) },
];
export const hello: Line[] = [
  { d: hand["[hello 1]"].d, wide: at(MID - (w("[hello 1]") * WIDE) / 2, FIRST, WIDE), phone: mid("[hello 1]", 0) },
  { d: hand["[hello 2]"].d, wide: h2, phone: mid("[hello 2]", 1) },
  { d: hand["[hello 3]"].d, wide: h3, phone: mid("[hello 3]", 2) },
];
