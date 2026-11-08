#!/usr/bin/env bun
/**
 * patch-social-tags.ts — one-shot fixture patcher for the social-preview-card
 * leaf. Inserts one og:image + one twitter:image tag (same-site, absolute,
 * default /og-image.jpg URL under the fixture's recorded site+base) into every
 * dist HTML page except 404.html, and writes a real 1200x630 JPEG + a page-
 * specific PNG helper at each fixture dist root. Skips a fixture whose
 * dist/.build-origin.json is absent or unreadable.
 *
 * Usage: bun patch-social-tags.ts [--dist <fixture dist dir>]...
 * With no args, patches every sibling fixture dir.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const OG_JPEG = "og-image.jpg";
const PAGE_PNG = "page-card.png";

async function ogJpegBytes(): Promise<Buffer> {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#985304"/><text x="80" y="330" font-family="DejaVu Sans" font-size="72" fill="#FFFFFF">Fixture Card</text></svg>`;
  return sharp(Buffer.from(svg)).jpeg({ quality: 82 }).toBuffer();
}

async function pagePngBytes(): Promise<Buffer> {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#1D4ED8"/><text x="80" y="330" font-family="DejaVu Sans" font-size="72" fill="#FFFFFF">Page Card</text></svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
}

function htmlFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const rel = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...htmlFiles(rel));
    else if (entry.name.endsWith(".html") && entry.name !== "404.html") out.push(rel);
  }
  return out;
}

export async function patchDist(distDir: string): Promise<{ patched: string[]; images: string[] } | null> {
  const originPath = path.join(distDir, ".build-origin.json");
  if (!existsSync(originPath)) return null;
  let site: string;
  let base: string;
  try {
    const record = JSON.parse(readFileSync(originPath, "utf8")) as { site?: string; base?: string };
    if (typeof record.site !== "string" || typeof record.base !== "string") return null;
    site = record.site.replace(/\/+$/, "");
    base = record.base === "/" ? "" : record.base.replace(/\/+$/, "");
  } catch {
    return null;
  }
  const url = site + base + "/" + OG_JPEG;
  const tag = `<meta property="og:image" content="${url}"><meta name="twitter:image" content="${url}">`;
  const patched: string[] = [];
  for (const file of htmlFiles(distDir)) {
    const html = readFileSync(file, "utf8");
    if (html.includes('property="og:image"')) continue;
    if (!html.includes("</head>")) continue;
    writeFileSync(file, html.replace("</head>", tag + "</head>"));
    patched.push(file);
  }
  const images: string[] = [];
  const jpg = path.join(distDir, OG_JPEG);
  if (!existsSync(jpg)) {
    writeFileSync(jpg, await ogJpegBytes());
    images.push(jpg);
  }
  return { patched, images };
}

if (import.meta.main) {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const args = process.argv.slice(2);
  const dists: string[] = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--dist" && args[i + 1] !== undefined) {
      dists.push(path.resolve(args[i + 1] as string));
      i++;
    }
  }
  const targets = dists.length > 0
    ? dists
    : readdirSync(here, { withFileTypes: true })
        .filter((d) => d.isDirectory())
        .map((d) => path.join(here, d.name, "dist"));
  for (const dist of targets) {
    const result = await patchDist(dist);
    console.log(dist + ": " + (result === null ? "skip" : `${result.patched.length} patched ${result.images.length} images`));
  }
  // page-specific PNG only for the explicit page-image fixture.
  const png = path.join(here, "social-page-image-pass", "dist", PAGE_PNG);
  if (existsSync(path.dirname(png))) {
    writeFileSync(png, await pagePngBytes());
    console.log(png + ": written");
  }
}
