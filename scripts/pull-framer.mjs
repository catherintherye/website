#!/usr/bin/env node
// Pulls the published Framer site into this repo as source material for the Astro rebuild.
//
//   npm run pull                      # all pages
//   npm run pull -- /about /hana      # only some pages
//
// For each page it writes framer/snapshot/<page>/{rendered.html, content.json, desktop.png, phone.png}
// and downloads every image and font it finds into public/framer/{images,fonts}/.
// framer/assets.json maps each original framerusercontent.com URL to its local path.
//
// Publish the Framer project first: this reads the live published site, not the editor.

import { chromium } from "playwright";
import { mkdir, writeFile, readFile, access } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";

const SITE = process.env.FRAMER_SITE ?? "https://elinafaur.framer.website";
const ROOT = path.resolve(import.meta.dirname, "..");
const SNAP = path.join(ROOT, "framer", "snapshot");
const PUB = path.join(ROOT, "public", "framer");

const ALL_PAGES = ["/", "/about", "/projects", "/contact", "/archive", "/mancini", "/hana", "/herbarium", "/mozi.m"];
const pages = process.argv.slice(2).length ? process.argv.slice(2) : ALL_PAGES;

const VIEWPORTS = { desktop: { width: 1440, height: 900 }, phone: { width: 390, height: 844 } };

const slug = (p) => (p === "/" ? "home" : p.replace(/^\//, "").replace(/[^a-z0-9.-]/gi, "-"));
const exists = (f) => access(f).then(() => true, () => false);

async function autoScroll(page) {
  // Framer lazy-loads images and runs scroll effects, so walk the whole page.
  await page.evaluate(async () => {
    const step = window.innerHeight * 0.8;
    for (let y = 0; y < document.body.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 120));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(800);
}

async function extract(page) {
  return page.evaluate(() => {
    const main = document.querySelector("#main") ?? document.body;
    const visible = (el) => {
      const s = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return s.display !== "none" && s.visibility !== "hidden" && r.width > 0 && r.height > 0;
    };
    const texts = [];
    for (const el of main.querySelectorAll("h1,h2,h3,h4,h5,h6,p,a,label,button,li")) {
      if (!visible(el) || el.closest("p,h1,h2,h3,h4,h5,h6") !== el && el.tagName !== "A") continue;
      const t = el.innerText.trim();
      if (!t) continue;
      const s = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      texts.push({
        tag: el.tagName.toLowerCase(), text: t, href: el.getAttribute("href") ?? undefined,
        font: s.fontFamily, size: s.fontSize, weight: s.fontWeight, color: s.color,
        y: Math.round(r.top + scrollY), x: Math.round(r.left), w: Math.round(r.width), h: Math.round(r.height),
      });
    }
    const images = [];
    for (const el of main.querySelectorAll("img")) {
      const r = el.getBoundingClientRect();
      images.push({ src: el.currentSrc || el.src, alt: el.alt, w: Math.round(r.width), h: Math.round(r.height), y: Math.round(r.top + scrollY), x: Math.round(r.left) });
    }
    const links = [...new Set([...document.querySelectorAll("a[href]")].map((a) => a.getAttribute("href")))];
    return { title: document.title, description: document.querySelector('meta[name="description"]')?.content, texts, images, links };
  });
}

const assetMapPath = path.join(ROOT, "framer", "assets.json");
const assetMap = (await exists(assetMapPath)) ? JSON.parse(await readFile(assetMapPath, "utf8")) : {};

async function download(url, kind) {
  const clean = url.split("?")[0];
  if (assetMap[clean]) return assetMap[clean];
  const ext = path.extname(new URL(clean).pathname) || ".bin";
  const name = path.basename(new URL(clean).pathname, ext) || createHash("sha1").update(clean).digest("hex").slice(0, 12);
  const rel = `/framer/${kind}/${name}${ext}`;
  const dest = path.join(ROOT, "public", rel);
  if (!(await exists(dest))) {
    // Framer's CDN can resize on the fly; originals are often 6000px+ and far too heavy for the web.
    const res = await fetch(kind === "images" && /\.(jpe?g|png|webp)$/i.test(clean) ? `${clean}?scale-down-to=2048` : clean);
    if (!res.ok) { console.warn(`  ! ${res.status} ${clean}`); return null; }
    await mkdir(path.dirname(dest), { recursive: true });
    await writeFile(dest, Buffer.from(await res.arrayBuffer()));
  }
  assetMap[clean] = rel;
  return rel;
}

const browser = await chromium.launch();
const seenAssets = new Set();

for (const p of pages) {
  const dir = path.join(SNAP, slug(p));
  await mkdir(dir, { recursive: true });
  console.log(`→ ${p}`);
  let content;
  for (const [vp, size] of Object.entries(VIEWPORTS)) {
    const ctx = await browser.newContext({ viewport: size, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    page.on("response", (r) => {
      const u = r.url();
      if (/framerusercontent\.com\/(images|assets)\//.test(u)) seenAssets.add(u.split("?")[0]);
    });
    await page.goto(SITE + p, { waitUntil: "networkidle" });
    await autoScroll(page);
    await page.screenshot({ path: path.join(dir, `${vp}.png`), fullPage: true });
    if (vp === "desktop") {
      content = await extract(page);
      const html = await page.content();
      await writeFile(path.join(dir, "rendered.html"), html);
      // Fonts declared in @font-face but not used on this page are never requested; grab them too.
      for (const m of html.matchAll(/https:\/\/framerusercontent\.com\/assets\/[A-Za-z0-9_-]+\.woff2/g)) seenAssets.add(m[0]);
    } else {
      content.phone = await extract(page);
    }
    await ctx.close();
  }
  await writeFile(path.join(dir, "content.json"), JSON.stringify(content, null, 2));
}
await browser.close();

console.log(`Downloading ${seenAssets.size} assets…`);
for (const u of seenAssets) {
  const kind = /\.(woff2?|ttf|otf)$/.test(u) ? "fonts" : "images";
  await download(u, kind);
}
await mkdir(path.dirname(assetMapPath), { recursive: true });
await writeFile(assetMapPath, JSON.stringify(assetMap, null, 2));
console.log("Done. See framer/snapshot/ and public/framer/.");
