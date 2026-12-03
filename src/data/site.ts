// Site content pulled from the Framer project. Edit here to change the home/section pages.

const img = (file: string) => `/framer/images/${file}`;

export const email = "elinafaurgraphic@gmail.com";
export const instagram = "https://www.instagram.com/elina.faur/";

export const projects = [
  { href: "/mancini", label: "Mancini/Font design", image: img("d7IeofyqQsLaSK2ZNPSo362Kg3g.jpg"), alt: "Mancini typeface wordmark on cobalt" },
  { href: "/hana", label: "Hana/Language learning app and book", image: img("lfn3QbjHnSdR3lY5TLX2ZcNA4E.jpg"), alt: "Hana app screens" },
  { href: "/herbarium", label: "Book design/Sándor Márai/Herbarium", image: img("R84ePZyuipgqDiU34GrSPHTv4eg.jpg"), alt: "Herbarium book with marbled cover" },
  { href: "/mozi.m", label: "Mozi.m/Cinema app", image: img("hbjUcRNyBdRn7EpyowDC2NzT9A8.jpg"), alt: "Mozi.m cinema app screens" },
];

export const archive = [
  { title: "Mancini", type: "Font/Poster", image: img("ny4LMtbLdvbZANy3B0pT2iQ.jpg") },
  { title: "Haruki Murakami", type: "Poster", image: img("mtYglJNwD2QwmmjcSwN0Z2RsmI.jpg") },
  { title: "The Green Mile", type: "Movie/Poster", image: img("NmyAXDt8d44hUb9iDcL5zzn56MQ.jpg") },
  { title: "Yeol", type: "Font/Exhibition/Poster", image: img("W8FyqvFA7CmAYVwoPIyfwmVBE.jpg") },
  { title: "Cicaverzum", type: "Movie/Poster", image: img("cscM9FYi9UbLMtQKqbNKKWUCy44.jpg") },
  { title: "Corbusier", type: "Font/Poster", image: img("1jquL3TTu5CloZkuRgcgh4OvQcs.png") },
  { title: "Typezone", type: "Type/Poster", image: img("nbDuGM9AoyETZ9A5FX4p5EdUR4.jpg") },
  { title: "Trakta 2", type: "Exhibition/Poster", image: img("GTh0crmFNGY2xR7mvEgYS5WSJs.jpg") },
];

export const about = {
  portrait: img("TFu0zU9nlJjfslqzdhDK9eIqIpU.png"),
  paragraphs: [
    "Hi, I’m Elina, an independent designer and visual researcher with a soft spot for stories worth remembering.",
    "With roots in graphic and type design and a growing focus on product design, I work across identities, interfaces, book covers, branding, and typography, blending visual foundations with user-centered thinking.\nMy work often explores memory, meaning, and the things at risk of being forgotten. I love bringing the past into the present and transforming it into something relevant, lasting, and alive.",
    "When I’m not designing, I’m usually taking photos, writing, or reading. Right now, I’m rereading The Lord of the Rings—again!—and making my way through the entire Jujutsu Kaisen series.",
  ],
};
