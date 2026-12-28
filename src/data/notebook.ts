// Elina's notebook (27 Dec 2026): six scanned spreads, on the landing page between the intro and About. The texts are her
// handwriting, typed out for screen readers and, on phones, to read under the notebook (\n: where she starts a new line). Pictures: public/assets/notebook/<n>l|r.webp (+ "-s", half size), straightened
// from her scans so that every page is the same rectangle; book.webp is what never moves: cover and page edges. Originals
// and the scripts that made them: artwork/notebook-2026-12-27.
export const PAGE = { w: 1240, h: 1793 };                              // one page
export const BOOK = { w: 2632, h: 1853, x: 66, y: 34 };                // book.webp, and where the left page starts in it

// Where the glued-in picture leads (Elina, 28 Dec 2026: "it should lead to the subpage for each title"): that title's projects in the
// Archive. `print`: the picture's place on the left page, in % (left, top, width, height).
export const spreads: { title: string; left: string; right: string; href?: string; print?: [number, number, number, number] }[] = [
  {
    title: "Font Design", href: "/archive#font-design", print: [23.3, 20.7, 51.7, 64.6],
    left: "Font Design, with a glued-in print of pencilled letters: n, H, o, U",
    right: "My love of font design grew out of reading and writing. I've always enjoyed writing by hand and copying my favourite quotes out of books. Calligraphy captivated me from the very first moment, and it's still one of the most calming techniques I know, and one of my favourites.\nSo far I've designed two fonts/typefaces, Yeol and Mancini, and you can find both among my projects.",
  },
  {
    title: "Editorial Design", href: "/archive#editorial", print: [23, 18.9, 52.7, 64.7],
    left: "Editorial Design, with a glued-in print of the spine and marbled cover of Sándor Márai's Füves könyv",
    right: "Alongside font and type design, this area of graphic design I can confidently call my favourite.\nBecause I love books so much, nothing excites me more than coming up with a new book design.\nThat's also why redesigning and illustrating Márai's Füves könyv/Herbarium for my bachelor's thesis drew me in completely.",
  },
  {
    title: "Product Design", href: "/archive#product-design", print: [24.3, 18.4, 52.3, 65],
    left: "Product Design, with a glued-in print of a flashcard in the Hana app: a pencil and its Korean name",
    right: "Product design is what goes beyond manual techniques, lifting off the surface of paper and coming to life in a virtual space.\nAlong with reading, writing and photography, language learning is my favourite hobby, so for my master's thesis I chose to design an app that teaches Korean, combining editorial design and product design.\nThat's how Hana, a language learning app was born.",
  },
  {
    title: "Photography", href: "/archive#photography", print: [22.7, 19.4, 52.7, 64.5],
    left: "Photography, with a glued-in photo of a pagoda-roofed building on the water",
    right: "Photography gives me a way to stop time, in a sense, and freeze certain moments of my life.\nAnalogue or digital, my photos are treasures to me, carving a path through the inevitable passing of time.",
  },
  {
    title: "Branding", href: "/archive#branding", print: [24.3, 18.9, 52, 64.7],
    left: "Branding, with a glued-in print of the Konoha logo",
    right: "For me, branding and coming up with an identity idea is a complex process, and a less personal one. It calls for precision and deep thinking at the same time. The challenge is not to impose my own aesthetic and visual language, but to think beyond them and outside the box.",
  },
  {
    title: "And beyond all of that…",
    left: "And beyond all of that…",
    right: "And beyond all of that, I am just someone who deeply loves books, photography and writing down my thoughts, using analogue techniques to capture the small and meaningful moments of life.",
  },
];
