// The books on the shelf. The spines are Elina's hand-drawn ones from her film "Spines" (22 Dec 2026), traced to
// vectors, with the titles of her earlier spines set on them (public/assets/books/<id>/spine.svg). The book
// in 3/4 view (book.svg) is her drawing "3d" in its narrower version, with the lettering of her cover exports set on it. Her flat "Cover"
// drawing with the same lettering is in artwork/flat-covers-2026-12-22 (not in use since the books turn in 3D). Her exports from before are kept in artwork/books-before-2026-12-22.
// White books with black outlines and lettering; a hovered or opened book is the same drawing inverted (.is-on in
// home.css, .opening img in book.css).
// Copy and images are added per book in phase 4; anything unknown stays a visible [MISSING: …] note.

export type Spine = {
  id: string;
  w: number; h: number;        // the spine, standing upright, in film pixels (1408 × 850)
  x: number; y: number;        // the middle of its foot in the film
  lean: number;                // degrees, + = top to the right; 90 = lying down, foot to the left
  drop: number;                // place in the falling order (as the books arrive in the film)
};
export type Book = Spine & { title: string; on?: string }; // on: the lying book it lies on

// Every book is the same size (Elina, 22 Dec 2026). The leans and the pile are as in her film; the places are re-spaced so
// the equal books touch as the drawn ones did.
const SIZE = { w: 118, h: 646 };

// Left to right, as drawn; the two lying ones from the top down.
export const books: Book[] = [
  { id: "editorial", title: "Editorial Design", w: SIZE.w, h: SIZE.h, x: 172, y: 770, lean: 0.04, drop: 0 },
  { id: "posters", title: "Posters", w: SIZE.w, h: SIZE.h, x: 386, y: 761, lean: -8.62, drop: 1 },
  { id: "font-design", title: "Font Design", w: SIZE.w, h: SIZE.h, x: 508, y: 763.5, lean: 6.31, drop: 2 },
  { id: "product-design", title: "Product Design", w: SIZE.w, h: SIZE.h, x: 598, y: 591, lean: 90.33, drop: 5, on: "branding" },
  { id: "branding", title: "Branding", w: SIZE.w, h: SIZE.h, x: 598, y: 711, lean: 90.19, drop: 3 },
  { id: "photography", title: "Photography", w: SIZE.w, h: SIZE.h, x: 1307, y: 770, lean: -0.13, drop: 4 },
];

// The part of the film the books fill; its middle is centred on the page.
export const ROW = { x: 100, y: 65, w: 1268, h: 711 };
// Blank edge around each spine file, so the wobbly line isn't cut off.
export const SPINE_PAD = 14;

export const spineSrc = (id: string) => `/assets/books/${id}/spine.svg`;
// The drawn book in 3/4 view, front cover out; scripts/shelf.ts (DRAWING) knows where its corners are.
export const bookSrc = (id: string) => `/assets/books/${id}/book.svg`;
