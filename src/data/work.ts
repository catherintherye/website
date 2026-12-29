// The projects inside the six books. One entry = one page at /work/<slug>, one line under its
// book in the archive (/archive).
//  · Order, sizes and crops of the pictures: Elina's Figma page "Website — Built Site", as she edited it (24 Dec 2026).
//    A page is its blocks from top to bottom, the opening picture included.
//  · Pictures: src/data/work-images.json (sizes and alt texts), public/work/<slug>/NN.jpg (+ NN-s.jpg, the small
//    version). Numbers count from 1. Pictures she took off a page are still in the folder.
//  · Copy: only Elina's own. Mancini, Hana, The Herbarium and mozi.m are her written case studies (Framer site, July
//    2026); the Concrete text is printed in that book. Future? and 36 Days photobook are translated by Claude from the
//    Hungarian notes she left in Figma (marked below, for her to confirm). Years only where the work itself shows one.
import images from "./work-images.json";

export type Pic = { src: string; alt: string; w: number; h: number };
export type Crop = [width: number, x: number, height: number, y: number]; // the part that shows, as shares of the picture
export type Cell = number | [slug: string, n: number] | { n: number; crop: Crop }; // own picture, another project's, or a detail
export type Block =
  | { t: "row"; n: Cell[]; tall?: boolean }                            // side by side, same height, no taller than the window; tall: up to the full limit, the gap not counted
  | { t: "full"; n: Cell; whole?: boolean; tight?: boolean; airy?: boolean; apart?: boolean } // edge to edge; whole: at its full height; tight: touches the next; airy: room under it; apart: room above and under
  | { t: "grid"; n: number[]; cols: number; phone: number; even?: boolean } // many small pictures; even: cropped to the tallest of their line
  | { t: "beside"; n: Cell; at: "center" | "end"; paras: string[] }  // a picture with the text next to it
  | { t: "film"; src: string; poster: string; w: number; h: number; label: string }
  | { t: "lead"; text: string; paras?: string[] }                      // paras: the text next to the lead
  | { t: "text"; heading?: string; paras: string[]; apart?: boolean }  // apart: full room above, also after another text
  | { t: "list"; heading: string; items: string[] }
  | { t: "quote"; text: string; by?: string; narrow?: boolean };
export type Project = {
  slug: string; book: string; title: string; kind: string; year?: string;
  cover: number;                 // the picture that stands for the project: archive, next project
  fit?: number;                  // for titles wider or narrower than their number of letters: how many letters to count
  dark?: boolean;                // black pages, for work that lives on black
  blocks: Block[]; credits?: [string, string][];
};

const row = (...n: Cell[]): Block => ({ t: "row", n });
const full = (n: Cell, o: { whole?: boolean; tight?: boolean; airy?: boolean; apart?: boolean } = {}): Block => ({ t: "full", n, ...o });
const crop = (n: number, ...c: Crop): Cell => ({ n, crop: c });
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const text = (heading: string | undefined, ...paras: string[]): Block => ({ t: "text", heading, paras });

export const projects: Project[] = [
  // ---------------------------------------------------------------- Editorial Design
  {
    slug: "herbarium", book: "editorial", title: "The Herbarium", kind: "Füves könyv by Sándor Márai, diploma project", year: "2023", cover: 20,
    blocks: [
      full(20),
      { t: "lead", text: "A book about life — interpreted through gesture, rhythm and the physical act of reading.", paras: [
        "Füves Könyv is my diploma book project based on Sándor Márai’s collection of 202 reflections on life and the people living it.",
        "While reading the book repeatedly, I became interested in how much imagery was already contained within the language itself. I wanted the visual system to emerge from the emotions and sensations I experienced while reading.",
        "This led me to calligraphy and suminagashi: two processes in which movement, gesture and unpredictability become visible. Through them, the book developed a second language alongside the written text — one that is experienced through form, ink and material."] },
      full(1, { tight: true }), full(2),
      text("Ink, gesture and the flow of life",
        "Calligraphy became my starting point because of its direct relationship with gesture. A handwritten stroke records movement, pressure and hesitation, allowing the act of drawing to carry some of the emotion I experienced while reading Márai.",
        "I began by experimenting with Fraktur, first drawing complete characters and later reducing them into fragments, strokes and isolated lines. As legibility disappeared, the forms began to exist somewhere between language and image.",
        "I then combined these calligraphic studies with suminagashi. The floating ink introduced an element I could guide but never completely control. Its movement became a metaphor for the continuous flow of life running through Márai’s writing."),
      row(3, 5, 6), row(4, 7),
      text("About the book",
        "The edition I worked from did not contain a table of contents. Whenever I wanted to return to a particular passage, finding it again was difficult. That became an editorial problem as well as a visual one.",
        "I reorganised Márai’s 202 writings into seven thematic groups, creating landmarks within a book that can otherwise be entered from almost anywhere."),
      { t: "list", heading: "The 7 themes of the book", items: ["Humans, Life, Death and War", "God and Work", "Nature", "Travel", "Your Country", "Reading and Writing", "The Writer, Creation and Masterpieces"] },
      row(8, 9), row(10, 11),
      text("An image within an image",
        "One of the calligraphic illustrations was vectorised and transformed into a laser-cut pattern for the slipcase.",
        "The opening deliberately reveals parts of the book cover underneath. Instead of simply containing the object, the slipcase becomes another layer through which the reader encounters it."),
      { t: "text", apart: true, heading: "A series of books", paras: [
        "I wanted the diploma project to exist as the beginning of a broader philosophical book series rather than as a single isolated object. I therefore created two additional editions: Tao Te Ching and Meditations.",
        "For Tao Te Ching, the composition refers to the wheel of life, using a cylindrical movement to suggest continuity and repetition. For Meditations, the ink becomes a representation of human thought and reflection — fluid, layered and constantly shifting."] },
      full(14), row(15, 16), row(17, 18),
      text("A book is more than the words inside it",
        "Calligraphy translates reading into gesture. Suminagashi introduces movement and unpredictability. Typography establishes rhythm. Tracing paper controls what is revealed and what remains hidden. Binding makes the construction of the object visible.",
        "The final book does not attempt to illustrate Márai literally. Instead, it creates a parallel visual language shaped by the same things I found throughout the text: life, movement, memory and human experience."),
      full(19),
    ],
    credits: [["Design", "Elina Faur"], ["Supervisor", "Zoltán Csordás"], ["Consultant", "Anna Oroszy"], ["Year", "2023, diploma project, Budapest Metropolitan University"], ["Disciplines", "Book design, editorial design, calligraphy, illustration, bookbinding"]],
  },
  {
    slug: "semmi", book: "editorial", title: "Semmi", kind: "Janne Teller book redesign", cover: 6,
    blocks: [
      full(6), row(1, 5),
      { t: "film", src: "/work/semmi/film.mp4", poster: "/work/semmi/film.jpg", w: 1280, h: 720, label: "Animated film for Semmi: a black bag drawn in charcoal" },
      row(2, 3), row(10, 11, 12, 13), row(8, 9),
    ],
  },
  {
    slug: "petofi-200", book: "editorial", title: "Petőfi 200", kind: "OTP bank cards and leaflets", cover: 2,
    blocks: [full(2), full(3), row(1, 7), row(4, 5), full(crop(12, 1, 0, 0.68, 0.1)), row(11, 10), row(6), row(8, 9)],
  },
  {
    slug: "concrete", book: "editorial", title: "Concrete", kind: "Le Corbusier book", cover: 4,
    blocks: [
      full(2), row(1, 3),
      { t: "quote", text: "On every page you can find elements that can be popped out. There is a pictogram that represents an already assembled building. Put your glasses on and see what kind of a power they grant you! Because becoming an architect is possible for anyone. Your task is to find the elements that belong together and experiment with putting them together!", by: "Printed in the book", narrow: true },
      full(21),
      row(crop(11, 0.66, 0.17, 0.66, 0.14), crop(12, 0.67, 0.14, 0.67, 0.16)),
      row(crop(14, 0.69, 0.13, 0.69, 0.13), crop(15, 0.66, 0.17, 0.66, 0.17), crop(16, 0.71, 0.15, 0.71, 0.15)),
      row(17, 20, 23), full(18), row(26, 27), row(28, 29), full(8), row(5, 25),
    ],
  },
  {
    slug: "future", book: "editorial", title: "Future?", kind: "Gallery exhibition, Most", year: "2023", cover: 5, dark: true,
    blocks: [
      row(5),
      // DRAFT for Elina to confirm: translated by Claude from her Hungarian note in Figma (24 Dec 2026).
      text(undefined, "I made this project before the AI boom, when ChatGPT’s abilities were still in their infancy. In essence, the aim was to show how I imagine the time when we no longer read even a single book, but only ask AI for a summary of it."),
      row(9), row(7, 8), row(3, 4),
      // Elina's note in Figma: "Replace with the video of the book that i will upload later". When it is here, swap this
      // picture for { t: "film", src: "/work/future/film.mp4", poster: "/work/future/05.jpg", w: …, h: …, label: … }.
      row(5),
      row(1, 6), row(11, 12),
    ],
  },
  {
    slug: "36-days-photobook", book: "editorial", title: "36 Days photobook", kind: "36 Days of Type, photobook", cover: 7, fit: 16.07,
    blocks: [
      // DRAFT for Elina to confirm: translated by Claude from her Hungarian note in Figma (24 Dec 2026).
      { t: "beside", n: crop(37, 1, 0, 0.953, 0.023), at: "center", paras: ["The project itself is an experiment with analog photography and lettering, in which I combined 36 frames of film with the 36-day type design challenge."] },
      { t: "grid", n: range(1, 36), cols: 6, phone: 3 },
    ],
  },
  {
    slug: "36-days-of-type", book: "editorial", title: "36 Days of Type", kind: "Letters and numerals", cover: 1, dark: true,
    blocks: [row(1), row(2, 3), row(4, 5), row(6), row(7, 8), row(9, 10), row(11), row(12, 13), row(14, 15), row(16, 17, 18)],
  },
  {
    slug: "sketchbook", book: "editorial", title: "Sketchbook", kind: "Bookbinding and lettering", cover: 4, dark: true,
    blocks: [full(4), full(crop(7, 1, 0, 0.948, 0.026), { whole: true, apart: true }), row(1, 2), full(crop(6, 1, 0, 0.51, 0.41)), full(8)],
  },
  // ---------------------------------------------------------------- Posters
  {
    slug: "posters", book: "posters", title: "Posters", kind: "Film, exhibition and type posters", cover: 1,
    blocks: [row(1, 2), row(3, 4), row(5, 8), row(["future", 11], ["future", 12]), row(9, 10, 11)],
  },
  // ---------------------------------------------------------------- Font Design
  {
    slug: "mancini", book: "font-design", title: "Mancini", kind: "Display typeface", year: "2025", cover: 7,
    blocks: [
      full(9),
      { t: "beside", n: 7, at: "end", paras: [
        "Rather than translating his music literally, I explored how its sense of refinement, movement and unexpected personality could exist within letterforms. Classical serif structures are interrupted by exaggerated circular gestures, open counters and unconventional details, creating a typeface that shifts between restraint and playfulness.",
        "The project began through hand-drawn studies before developing into a complete display system and finally being tested through editorial and poster applications."] },
      text("From music to letterform",
        "The project began with Henry Mancini’s musical identity rather than with a particular historical typeface. I was interested in the tension within his work: elegance without stiffness, memorable structure combined with wit, and sophistication that could still feel immediate and accessible.",
        "Mancini became the starting point for translating these contrasts from sound into shape."),
      full(3),
      text("Rhythm through contrast",
        "Mancini is a high-contrast display serif built around a dialogue between discipline and interruption. Its underlying structure is classical: tall proportions, controlled vertical strokes, pronounced contrast and sharp serif details create an elegant and composed foundation.",
        "Against this structure sit deliberately exaggerated geometric gestures. Circular characters become particularly expressive. Forms such as C, O, G and Q expand into large, almost graphic loops, interrupting the rhythm created by the narrower serif characters around them.",
        "Instead of treating every glyph with identical logic, individual characters are allowed to develop their own personality. The result is a deliberately uneven rhythm: narrow → wide → structured → circular → structured again."),
      full(4),
      { t: "quote", text: "For me, this became the typographic equivalent of Mancini’s balance between polish and playfulness: a controlled system that still leaves space for character." },
      text("Drawing before digitising",
        "The typeface began on paper. Before refining the forms digitally, I repeatedly redrew individual characters to understand their proportions, weight and internal relationships.",
        "The sketches show the process of negotiating between consistency and individuality: widening one character, narrowing another, adjusting bowls and serifs, and testing how far a form could be distorted before it stopped belonging to the same family.",
        "Rather than removing these imperfections immediately, drawing by hand allowed unexpected solutions to emerge. The final digital forms preserve some of this tension between constructed geometry and human decision-making."),
      row(5, 6),
      text("From alphabet to image",
        "A typeface only fully reveals its personality once it begins to carry content. To test Mancini outside the specimen sheet, I created a fictional film-poster application titled Un Limoncello per Favore.",
        "The composition places the typeface in a cinematic context, pairing its high-contrast letterforms with a saturated blue field and photographic lemon branches. The poster allowed the typeface’s exaggerated circular characters to become part of the image rather than functioning only as text."),
      full(10),
    ],
    credits: [["Design", "Elina Faur"], ["Year", "2025"], ["Disciplines", "Type design, typeface development, editorial and poster design"]],
  },
  {
    slug: "yeol", book: "font-design", title: "Yeol", kind: "Typeface and exhibition for Oh Se-Yeol", year: "2024", cover: 1, dark: true,
    blocks: [full(3), row(4, 5), full(7), row(10), full(8), full(11), row(1, 2)],
  },
  {
    slug: "type-experiments", book: "font-design", title: "Type experiments", kind: "Hand-drawn lettering", cover: 1, dark: true,
    blocks: [row(1), row(2)],
  },
  {
    // Added at Elina's note in Figma ("Add the corbusier font here as well"), from her "Concrete Font Presentation" sheets.
    slug: "concrete-unicase", book: "font-design", title: "Concrete Unicase", kind: "Typeface inspired by Le Corbusier", cover: 1,
    blocks: [full(2, { whole: true, airy: true }), full(3, { whole: true, airy: true }), full(4, { whole: true })],
  },
  // ---------------------------------------------------------------- Product Design
  {
    slug: "hana", book: "product-design", title: "Hana", kind: "Korean learning app and textbook", year: "2025", cover: 4,
    blocks: [
      full(4),
      { t: "lead", text: "Hana is a concept for a Korean language-learning app designed to help users create and review custom flashcard decks through spaced repetition, while supporting long-term retention with reminders, simple progress tracking and a companion grammar-focused textbook." },
      full(1),
      text(undefined,
        "The project was developed in response to a clear gap in existing study tools. Many language-learning apps are either too generic, too gamified, too rigid, or place essential learning features behind paywalls. Hana proposes a more focused alternative: a learning experience tailored specifically to Korean learners, combining structured repetition with accessible, user-led study.",
        "Alongside the app, I designed a visual textbook system that supports grammar, vocabulary and writing, allowing Hana to function as a broader educational ecosystem rather than a standalone product."),
      row(6, 7), full(2),
      text("A calmer, more focused way to study Korean",
        "Hana brings together the project’s main ideas into one learning product: custom flashcard deck creation, folder organisation, spaced repetition review, reminder-based study prompts, grammar modules and progress support. Rather than competing through gamification alone, Hana focuses on continuity, clarity and retention."),
      row(8, 9, 10, 11),
      text("From interface to learning ecosystem",
        "Hana was never intended to function as an isolated app. The project expanded into a companion beginner Korean textbook designed to support grammar, writing and vocabulary through a more structured editorial format.",
        "This extension turned the project into a broader learning system. The app helps users build habits and review material over time, while the book provides a stable, visually guided environment for deeper understanding and reference."),
      full(13, { whole: true }), full(21, { whole: true }), full(12), row(17, 19), row(18, 20),
      text("Approachable, modern and memorable",
        "Across both the digital and print parts of the project, the visual language balances playfulness with clarity. Bright geometric forms, structured compositions and calm negative space create a distinct identity without making the learning experience feel childish. This consistency ties research, interface, study tools and printed learning content into one coherent product world."),
      row(22, 23, crop(24, 1, 0, 0.966, 0.017), 25),
      { t: "list", heading: "Key takeaways", items: ["Language learning design needs to account for memory, motivation and routine.", "A useful educational product often works as part of a broader system, not just a standalone interface.", "Research, product structure and visual clarity are deeply connected.", "Hana connects UX thinking with editorial design as one learning practice."] },
    ],
    credits: [["Design", "Elina Faur"], ["Consultant", "Balázs Kétyi"], ["Year", "2025, diploma project, Budapest Metropolitan University"], ["Disciplines", "UX research, product design, UI design, editorial design"]],
  },
  {
    slug: "mozi-m", book: "product-design", title: "mozi.m", kind: "Cinema companion app", year: "2026", cover: 1, dark: true,
    blocks: [
      full(1),
      { t: "lead", text: "mozi.m began with a question: how can independent cinemas stay relevant when streaming has become the easiest default?" },
      full(12),
      text(undefined,
        "Our research showed that people still value cinema for its atmosphere, ritual and sense of community. The problem was often everything surrounding the film itself: screenings were scattered across different websites, information was fragmented, tickets lived in emails, and finding someone with the same film interests could be difficult.",
        "We designed mozi.m as a mobile companion that brings these parts of the cinema journey together — from discovering a film to finding a screening, managing a ticket and sharing the experience with others."),
      row(2), row(3),
      text("The cinema, in your pocket",
        "A mobile-first experience for discovering screenings, keeping tickets close and coordinating cinema visits wherever you are."),
      row(4, 5, 6, 7), row(8),
      text("An experience worth leaving home for",
        "Our interviews revealed something important: people had not stopped valuing cinema. What they valued was precisely what streaming could not recreate — the atmosphere, the shared experience and the sense of occasion.",
        "The friction happened around that experience. Users had to search multiple cinema websites, research films separately, keep track of premieres themselves and often struggled to find people with the same interests.",
        "mozi.m was designed to remove those barriers without removing what makes cinema special."),
      row(9, 10, 11), full(13),
      { t: "list", heading: "Key takeaways", items: [
        "Research changed the problem. The interviews showed that many people already wanted the cinema experience — the larger opportunity was making the journey around it easier.",
        "Convenience does not require sameness. A cinema product can be intuitive without looking or behaving like another streaming service.",
        "Testing interpretation matters. Usability testing revealed problems not only in individual features, but in how users understood labels and navigation — particularly Groups, ticket selection and the Tickets tab.",
        "Product and atmosphere can work together. The final interface combines practical functionality with a visual system designed to preserve some of cinema’s cultural and emotional character.",
      ] },
    ],
    credits: [["Design", "Elina Faur and Jade Reidl Kovacs"], ["Consultant", "Balázs Kétyi"], ["Year", "2026, MOME ID"], ["Disciplines", "UX research, product design, UI design"]],
  },
  // ---------------------------------------------------------------- Branding
  {
    slug: "konoha", book: "branding", title: "Konoha", kind: "Town identity and wayfinding", cover: 5,
    // Rebuilt 29 Dec 2026 as a case study, with the mockups, the line grid and the logo film made that day. The copy is
    // by Claude, from Elina's own brochure text and designs, for her to confirm. Off the page but still in the folder: the
    // flat brochure (1, 2) and signs (3, 4), which the mockups now show, the logo on black (5), still the cover, and the
    // line grid as a still (19), now a film.
    blocks: [
      full(10),
      { t: "lead", text: "A brand for the Village Hidden in the Leaves, drawn from a single leaf.", paras: [
        "Konoha is the ninja village in Naruto. I treated it as a real town and designed what a town needs: a logo, signs for its clans, a map, wayfinding, a brochure and business cards.",
        "This is an unofficial fan project."] },
      { t: "film", src: "/work/konoha/film.mp4", poster: "/work/konoha/film.jpg", w: 1920, h: 1080, label: "The character for leaf turns into an arrow, then into the K, then into the Konoha logo" },
      text("A leaf hidden in the K",
        "The mark comes from 葉, the character for leaf and the “ha” in Konoha. Its lower part is 木, tree. Turned on its side, the tree is already a K. Take away the stem and it is an arrow.",
        "The other letters are tall and narrow, drawn with one line weight. The crossbar of the K runs past the letter: it can stop short, reach out, or start at the edge of the page."),
      row(6),
      { t: "film", src: "/work/konoha/lockup-film.mp4", poster: "/work/konoha/lockup-film.jpg", w: 1920, h: 1080, label: "The Konoha logo draws a square grid around itself, and seven clan signs appear in it and move" },
      text("Eight clans, one grid",
        "Each clan has a sign built from the same square, circle and line weight. Small cuts separate the parts, so the signs stay open and readable when they shrink to fit the map."),
      row(8), full(11),
      text("A town inside a circle",
        "Konoha stands in a forest, so its plan is a circle. I worked partly from existing maps, but the places, streets and layout are fictional.",
        "Orange lines are streets, black signs are clans, and place names appear in English and Japanese."),
      row(7), full(12),
      text("The K points the way",
        "The arrow on the signs is the shape that made the K. One sign lists places, the other lists clans."),
      full(13),
      text("Lines that cross the fold",
        "The brochure has three panels. On the cover, the bar of the K leaves the logo, crosses the fold and carries on over the white page. On the other side, the first stroke of 葉 climbs to the top edge.",
        "Inside are the history of the village, its places, the map and the clans."),
      row(14, 15), full(16), row(9), full(17), full(18),
    ],
    credits: [["Design", "Elina Faur"], ["Disciplines", "Brand identity, pictograms, wayfinding, editorial design"], ["Note", "Unofficial fan project. Naruto is by Masashi Kishimoto."]],
  },
  // ---------------------------------------------------------------- Photography
  {
    slug: "film-photographs", book: "photography", title: "Film photographs", kind: "Black-and-white film", cover: 9, dark: true,
    blocks: [{ t: "row", n: [6, 8], tall: true }, { t: "grid", n: range(1, 36), cols: 4, phone: 2, even: true }],
  },
];

const all = images as Record<string, Pic[]>;
export const pic = (p: Project, c: Cell): { pic: Pic; crop?: Crop; ar: number } => {
  const [slug, n] = Array.isArray(c) ? c : [p.slug, typeof c === "number" ? c : c.n];
  const one = all[slug][n - 1];
  const crop = typeof c === "object" && !Array.isArray(c) ? c.crop : undefined;
  return { pic: one, crop, ar: (one.w * (crop?.[0] ?? 1)) / (one.h * (crop?.[2] ?? 1)) };
};
export const coverOf = (p: Project) => pic(p, p.cover).pic;
export const inBook = (id: string) => projects.filter((p) => p.book === id);
export const nextOf = (p: Project) => projects[(projects.indexOf(p) + 1) % projects.length];
export const workHref = (p: Project) => `/work/${p.slug}`;
export const bySlug = (slug: string) => projects.find((p) => p.slug === slug)!;
