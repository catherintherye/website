#!/usr/bin/env node
// Turns the pulled Framer snapshots of the case-study pages into editable content files:
//   framer/snapshot/<slug>/content.json  →  src/content/case-studies/<slug>.json
//
//   npm run case-studies               # all case studies
//   npm run case-studies -- hana       # one
//
// The output is a starting point you own: edit the JSON by hand afterwards. Re-running this
// script overwrites it, so only re-run it after pulling a new version from Framer on purpose.

import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const SLUGS = process.argv.slice(2).length ? process.argv.slice(2) : ["mancini", "hana", "herbarium", "mozi.m"];
const assets = JSON.parse(await readFile(path.join(ROOT, "framer", "assets.json"), "utf8"));
const local = (src) => assets[src.split("?")[0]] ?? src;

const NAV = new Set(["PROJECTS", "ABOUT", "CONTACT", "ARCHIVE"]);
const SPLIT_X = 700; // Framer's desktop layout uses a left column at ~180px and a right column at ~756px.

function kind(t) {
  const px = parseFloat(t.size);
  if (t.tag === "h1") return "title";
  if (t.tag === "h2" || px >= 40) return "heading";
  if (px >= 20) return "lead";
  if (px <= 12 && t.text === t.text.toUpperCase()) return "label";
  if (px <= 12) return "caption";
  return "body";
}

for (const slug of SLUGS) {
  const c = JSON.parse(await readFile(path.join(ROOT, "framer", "snapshot", slug, "content.json"), "utf8"));
  const end = c.texts.find((t) => /^Let's/.test(t.text))?.y ?? Infinity;

  let items = [
    ...c.texts
      .filter((t) => t.tag !== "a" && !NAV.has(t.text) && t.y < end)
      .map((t) => ({ type: kind(t), text: t.text, x: t.x, y: t.y, w: t.w, h: t.h, color: t.color })),
    ...c.images
      .filter((i) => i.y < end && i.w > 40 && !i.src.startsWith("data:"))
      .map((i) => ({ type: "image", src: local(i.src), alt: i.alt, x: i.x, y: i.y, w: i.w, h: i.h })),
  ].sort((a, b) => a.y - b.y || a.x - b.x);

  // Hero: the first full-width image plus the small labels laid over its bottom corners.
  const heroImg = items.find((i) => i.type === "image" && i.w > 1000);
  const heroBottom = heroImg ? heroImg.y + heroImg.h + 60 : 0;
  const heroLabels = items.filter((i) => i !== heroImg && i.y < heroBottom && i.type !== "image");
  items = items.filter((i) => i !== heroImg && !heroLabels.includes(i));

  // Group into rows: a new row starts when an item begins below everything in the current row.
  const rows = [];
  let row = null, bottom = -Infinity;
  for (const it of items) {
    const full = it.w > 900;
    if (!row || it.y > bottom + 40 || full || row.full) {
      row = { full, items: [] };
      rows.push(row);
      bottom = -Infinity;
    }
    row.items.push(it);
    bottom = Math.max(bottom, it.y + it.h);
  }

  const strip = ({ x, y, w, h, color, ...rest }) => (rest.type === "image" ? { ...rest, width: w, height: h } : rest);
  const out = {
    title: c.title,
    description: c.description,
    hero: heroImg && {
      image: heroImg.src, alt: heroImg.alt,
      labels: {
        left: heroLabels.filter((l) => l.x < SPLIT_X).map((l) => l.text),
        right: heroLabels.filter((l) => l.x >= SPLIT_X).map((l) => l.text),
      },
    },
    rows: rows.map((r) =>
      r.full
        ? { layout: "full", blocks: r.items.map(strip) }
        : {
            layout: "split",
            left: r.items.filter((i) => i.x < SPLIT_X - (i.type === "image" ? 300 : 0)).map(strip),
            right: r.items.filter((i) => i.x >= SPLIT_X - (i.type === "image" ? 300 : 0)).map(strip),
          },
    ),
  };

  const dest = path.join(ROOT, "src", "content", "case-studies", `${slug}.json`);
  await mkdir(path.dirname(dest), { recursive: true });
  await writeFile(dest, JSON.stringify(out, null, 2) + "\n");
  console.log(`✓ ${slug}: ${out.rows.length} rows`);
}
