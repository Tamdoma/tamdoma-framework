/**
 * Label catalog loading for EmDash collections, blocks and fields.
 * Loads kit emdash labels by html lang with fallback to en.
 * Pure except for file reads in load functions.
 */

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export type LabelCatalog = Record<string, string>;

export function humanizeLabel(key: string): string {
  const spaced = key.replace(/([a-z0-9])([A-Z])/g, "$1 $2");
  const parts = spaced.split(/[-_\s]+/);
  const words: string[] = [];
  for (const part of parts) {
    if (part.length === 0) continue;
    words.push(part.slice(0, 1).toUpperCase() + part.slice(1).toLowerCase());
  }
  return words.join(" ");
}

export function extractHtmlLang(html: string): string | null {
  const match = html.match(/<html\b[^>]*\blang\s*=\s*["']([^"']+)["']/i);
  if (match === null || match[1] === undefined) return null;
  const lang = match[1].trim();
  return lang.length === 0 ? null : lang;
}

export function normalizeLang(lang: string | null | undefined): string {
  if (lang === null || lang === undefined) return "en";
  const trimmed = lang.trim().toLowerCase();
  if (trimmed.length === 0) return "en";
  const base = trimmed.split(/[-_]/)[0];
  if (base === undefined || base.length === 0) return "en";
  return base;
}

function defaultLabelsDir(): string {
  return join(import.meta.dir, "..", "..", "..", "dev-build-astro", "kit", "emdash", "labels");
}

function readCatalogFile(path: string): LabelCatalog {
  const raw = readFileSync(path, "utf8");
  return JSON.parse(raw) as LabelCatalog;
}

export function loadLabelCatalog(lang: string, dir?: string): LabelCatalog {
  const base = dir === undefined ? defaultLabelsDir() : dir;
  const wanted = normalizeLang(lang);
  const wantedPath = join(base, wanted + ".json");
  if (existsSync(wantedPath)) {
    return readCatalogFile(wantedPath);
  }
  const fallbackPath = join(base, "en.json");
  if (existsSync(fallbackPath)) {
    return readCatalogFile(fallbackPath);
  }
  throw new Error("LABELS_MISSING: no catalog for " + JSON.stringify(wanted) + " and no en fallback in " + JSON.stringify(base));
}

export function loadLabelsForHtml(html: string, dir?: string): LabelCatalog {
  return loadLabelCatalog(normalizeLang(extractHtmlLang(html)), dir);
}

export function resolveLabel(catalog: LabelCatalog, key: string, fallback?: string): string {
  const hit = catalog[key];
  if (hit !== undefined) return hit;
  if (fallback !== undefined) return fallback;
  return humanizeLabel(key);
}
