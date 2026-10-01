/**
 * Redirect split for approved-redirect-map-v1 entries (seo-surfaces 2a).
 * Pure: file-like sources and off-site targets go to the Worker table,
 * on-site non-file-like redirect and merged rows go to the seed list.
 * live-route and excluded rows are skipped.
 * Fails on loops, chains and duplicate sources.
 */

export const FILE_LIKE_SOURCE_PATTERN = /\.\w{1,10}$/;

export type RedirectDisposition =
  | "live-route"
  | "redirect"
  | "merged"
  | "external"
  | "excluded";

export interface RedirectEntry {
  source: string;
  disposition: RedirectDisposition;
  target?: string;
}

export interface RedirectSplit {
  seed: RedirectEntry[];
  worker: RedirectEntry[];
}

export function isFileLikeSource(source: string): boolean {
  return FILE_LIKE_SOURCE_PATTERN.test(source);
}

export function isOffSiteTarget(target: string | undefined): boolean {
  if (target === undefined) return false;
  return /^https?:\/\//.test(target);
}

function isRedirectRow(disposition: RedirectDisposition): boolean {
  return disposition === "redirect" || disposition === "merged" || disposition === "external";
}

export function splitRedirects(entries: readonly RedirectEntry[]): RedirectSplit {
  const seen = new Set<string>();
  for (const entry of entries) {
    if (seen.has(entry.source)) {
      throw new Error("REDIRECT_DUPLICATE_SOURCE: source " + JSON.stringify(entry.source) + " appears more than once");
    }
    seen.add(entry.source);
  }

  const targets = new Map<string, string>();
  for (const entry of entries) {
    if (isRedirectRow(entry.disposition) && entry.target !== undefined) {
      targets.set(entry.source, entry.target);
    }
  }

  for (const entry of entries) {
    if (!isRedirectRow(entry.disposition) || entry.target === undefined) continue;
    if (entry.source === entry.target) {
      throw new Error("REDIRECT_LOOP: source " + JSON.stringify(entry.source) + " targets itself");
    }
  }

  for (const start of targets.keys()) {
    const visited = new Set<string>([start]);
    let current: string | undefined = start;
    while (current !== undefined) {
      const next = targets.get(current);
      if (next === undefined) break;
      if (visited.has(next)) {
        throw new Error("REDIRECT_LOOP: redirect cycle through " + JSON.stringify(next));
      }
      visited.add(next);
      current = next;
    }
  }

  for (const pair of targets) {
    const source = pair[0];
    const target = pair[1];
    if (target !== source && targets.has(target)) {
      throw new Error("REDIRECT_CHAIN: target " + JSON.stringify(target) + " of " + JSON.stringify(source) + " is itself a redirect source");
    }
  }

  const seed: RedirectEntry[] = [];
  const worker: RedirectEntry[] = [];
  for (const entry of entries) {
    if (entry.disposition === "live-route" || entry.disposition === "excluded") continue;
    if (!isRedirectRow(entry.disposition)) {
      throw new Error("REDIRECT_DISPOSITION_UNKNOWN: source " + JSON.stringify(entry.source) + " has disposition " + JSON.stringify(entry.disposition));
    }
    if (isFileLikeSource(entry.source) || isOffSiteTarget(entry.target)) {
      worker.push(entry);
    } else {
      seed.push(entry);
    }
  }
  return { seed: seed, worker: worker };
}
