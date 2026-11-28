/**
 * Compare normalizer, narrow by design (verification 1a).
 * Only these six rules, nothing else:
 * 1 local and static origins swap to one placeholder
 * 2 mapped media URLs via caller map
 * 3 JSON-LD key order via parse and sorted re-serialize
 * 4 collapsible whitespace outside pre, code, script, style, textarea
 * 5 asset hashes via caller map where assets were verified equal
 * 6 astro-island uid attributes stripped
 * Rule 6 lives here because the uid is per-build random noise even for
 * identical inputs (proven: 13jBp4 vs 17AvFO), it correlates the island
 * with nothing compared (loader scripts are inline and identical), and
 * normalizeHtml is the canonicalization layer every compare aspect reads.
 * Props/opts JSON, SSR'd inner HTML and the deterministic
 * component-export/client/ssr attributes are never touched.
 * Tags, attributes, tag case and all other bytes are preserved exactly.
 */

export const NORMALIZED_ORIGIN = "https://normalized.test";

export interface NormalizeOptions {
  origins?: readonly string[];
  mediaMap?: Readonly<Record<string, string>>;
  assetMap?: Readonly<Record<string, string>>;
}

function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(function (item: unknown): unknown {
      return sortKeys(item);
    });
  }
  if (typeof value === "object" && value !== null) {
    const record = value as Record<string, unknown>;
    const keys = Object.keys(record).sort();
    const out: Record<string, unknown> = {};
    for (const key of keys) {
      out[key] = sortKeys(record[key]);
    }
    return out;
  }
  return value;
}

export function swapOrigins(html: string, origins: readonly string[]): string {
  const sorted = origins.slice().sort(function (a: string, b: string): number {
    return b.length - a.length;
  });
  let out = html;
  for (const origin of sorted) {
    if (origin.length === 0) continue;
    out = out.split(origin).join(NORMALIZED_ORIGIN);
  }
  return out;
}

export function applyReplacements(html: string, map: Readonly<Record<string, string>> | undefined): string {
  if (map === undefined) return html;
  const keys = Object.keys(map).sort(function (a: string, b: string): number {
    return b.length - a.length;
  });
  let out = html;
  for (const from of keys) {
    if (from.length === 0) continue;
    const to = map[from] as string;
    out = out.split(from).join(to);
  }
  return out;
}

export function normalizeJsonLd(html: string): string {
  const pattern = /(<script\b[^>]*\btype\s*=\s*["']application\/ld\+json["'][^>]*>)([\s\S]*?)(<\/script\s*>)/gi;
  return html.replace(pattern, function (match: string, open: string, body: string, close: string): string {
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(body) as unknown;
    } catch {
      return match;
    }
    return open + JSON.stringify(sortKeys(parsed)) + close;
  });
}

export function collapseWhitespace(html: string): string {
  const preserved = /(<(?:pre|code|script|style|textarea)\b[^>]*>[\s\S]*?<\/(?:pre|code|script|style|textarea)\s*>)/gi;
  const parts = html.split(preserved);
  const tagSplit = /(<\!--[\s\S]*?-->|<[^>]*>)/g;
  const outParts: string[] = [];
  for (const part of parts) {
    if (part.length === 0) {
      outParts.push(part);
      continue;
    }
    preserved.lastIndex = 0;
    const isPreserved = preserved.test(part);
    preserved.lastIndex = 0;
    if (isPreserved) {
      outParts.push(part);
      continue;
    }
    const subs = part.split(tagSplit);
    const collapsed: string[] = [];
    for (const sub of subs) {
      if (sub.length === 0) {
        collapsed.push(sub);
        continue;
      }
      if (sub.charAt(0) === "<" && sub.charAt(sub.length - 1) === ">") {
        collapsed.push(sub);
        continue;
      }
      collapsed.push(sub.replace(/\s+/g, " "));
    }
    outParts.push(collapsed.join(""));
  }
  return outParts.join("");
}

export function stripIslandUids(html: string): string {
  return html.replace(/<astro-island\b[^>]*>/gi, function (tag: string): string {
    return tag.replace(/\s+uid=(?:"[^"]*"|'[^']*')/, "");
  });
}

export function normalizeHtml(html: string, options?: NormalizeOptions): string {
  let out = html;
  out = swapOrigins(out, options === undefined || options.origins === undefined ? [] : options.origins);
  out = applyReplacements(out, options === undefined ? undefined : options.mediaMap);
  out = applyReplacements(out, options === undefined ? undefined : options.assetMap);
  out = normalizeJsonLd(out);
  out = collapseWhitespace(out);
  out = stripIslandUids(out);
  return out;
}
