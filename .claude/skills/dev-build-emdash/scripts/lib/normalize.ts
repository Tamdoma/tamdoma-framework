/**
 * Compare normalizer, narrow by design (verification 1a).
 * Only these six rules, nothing else:
 * 1 local and static origins swap to one placeholder
 * 2 mapped media URLs via caller map
 * 3 JSON-LD key order via parse and sorted re-serialize
 * 4 collapsible whitespace outside pre, code, script, style, textarea
 * 5 documented dev-only nodes (vite scripts, astro dev queries,
 * node_modules scripts, CSS-via-script, data-dev-only, dev-only comments)
 * 6 asset hashes via caller map where assets were verified equal
 * Tags, attributes, tag case and all other bytes are preserved exactly.
 * ponytail: data-dev-only container removal uses a non-greedy match, so a
 * nested same-tag element inside a dev-only block can leave a stray close
 * tag. Upgrade path is a real parser pass if fixtures ever nest same tags.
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

export function stripDevNodes(html: string): string {
  let out = html;
  out = out.replace(/<script\b[^>]*\bsrc\s*=\s*["'][^"']*(?:\/@vite\/|\/@id\/|__vite)[^"']*["'][^>]*\/\s*>/gi, "");
  out = out.replace(/<script\b[^>]*\bsrc\s*=\s*["'][^"']*(?:\/@vite\/|\/@id\/|__vite)[^"']*["'][^>]*>\s*<\/script\s*>/gi, "");
  // U6r dev-only: astro dev query (?astro&type=) observed as
  // .../admin.astro?astro&type=style&index=0&lang.css and
  // .../BaseLayout.astro?astro&type=script&index=0&lang.ts in the live
  // render; production bundles carry no such query.
  out = out.replace(/<script\b[^>]*\bsrc\s*=\s*["'][^"']*\?astro&type=[^"']*["'][^>]*\/\s*>/gi, "");
  out = out.replace(/<script\b[^>]*\bsrc\s*=\s*["'][^"']*\?astro&type=[^"']*["'][^>]*>\s*<\/script\s*>/gi, "");
  // U6r dev-only: vite dev serves node_modules directly, observed as
  // /node_modules/@emdash-cms/admin/dist/styles.css?url and
  // /node_modules/emdash/src/astro/routes/admin.astro?astro&type=style...;
  // production bundles never serve /node_modules/.
  out = out.replace(/<script\b[^>]*\bsrc\s*=\s*["'][^"']*\/node_modules\/[^"']*["'][^>]*\/\s*>/gi, "");
  out = out.replace(/<script\b[^>]*\bsrc\s*=\s*["'][^"']*\/node_modules\/[^"']*["'][^>]*>\s*<\/script\s*>/gi, "");
  // U6r dev-only: vite dev injects CSS via <script>, observed as
  // <script type="module" src="/src/styles/app.css"></script>; real
  // stylesheets use <link>, never <script>.
  out = out.replace(/<script\b[^>]*\bsrc\s*=\s*["'][^"']*\.css["'][^>]*\/\s*>/gi, "");
  out = out.replace(/<script\b[^>]*\bsrc\s*=\s*["'][^"']*\.css["'][^>]*>\s*<\/script\s*>/gi, "");
  out = out.replace(/<([a-z][a-z0-9-]*)\b[^>]*\bdata-dev-only\b[^>]*\/\s*>/gi, "");
  out = out.replace(/<([a-z][a-z0-9-]*)\b[^>]*\bdata-dev-only\b[^>]*>[\s\S]*?<\/\1\s*>/gi, "");
  out = out.replace(/<!--[\s\S]*?dev-only[\s\S]*?-->/gi, "");
  return out;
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

export function normalizeHtml(html: string, options?: NormalizeOptions): string {
  let out = html;
  out = swapOrigins(out, options === undefined || options.origins === undefined ? [] : options.origins);
  out = applyReplacements(out, options === undefined ? undefined : options.mediaMap);
  out = applyReplacements(out, options === undefined ? undefined : options.assetMap);
  out = normalizeJsonLd(out);
  out = stripDevNodes(out);
  out = collapseWhitespace(out);
  return out;
}
