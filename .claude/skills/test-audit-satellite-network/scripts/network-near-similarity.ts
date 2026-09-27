#!/usr/bin/env bun

// Purpose: advisory near-similarity metric over normalized DOM tag shingles
// (satellite-review plan D17, design "Metric"). Chrome (header, nav, footer)
// and main are scored separately per like page kind. Results land in the
// network comparison's advisory_near_similarity list, outside the pass/fail
// pairwise set; they never change pass or fail. Payloads without tag_shingles
// (schema 2.0.0, 3.0.0) contribute no advisory rows.
// Halt codes: none; advisory rows carry no status.
// Fixtures: run-fixtures advisory cases plus fixture-network rendered pairs.

import { createHash } from "node:crypto";
import { HTMLElement, parse } from "node-html-parser";
import type { PageKind } from "../../../workspaces/seo/satellite-network/lib/satellite-vocabulary";
import type { ReviewRegion } from "../../_shared/libraries/satellite-review-records";
import type { Payload } from "./audit-core";

export type SimilarityMethod = "jaccard" | "containment";

export interface TagShinglePage {
  page_slug: string;
  page_kind: PageKind;
  region: ReviewRegion;
  shingle_hashes: string[];
}

export interface AdvisoryResult {
  left_site_id: string;
  right_site_id: string;
  page_kind: PageKind;
  region: ReviewRegion;
  jaccard: number;
  containment: number;
}

// Shingle width written into payload tag_shingles. Candidates (method plus
// shingle size) are compared by calibrate-similarity.ts on labelled raw tag
// sequences; this stored width is revisited only by a later operator decision.
export const TAG_SHINGLE_SIZE = 3;

const CHROME_TAGS = new Set(["header", "nav", "footer"]);

const sha256 = (input: string): string =>
  createHash("sha256").update(input).digest("hex");

const round6 = (value: number): number => Number(value.toFixed(6));

// Jaccard is |A n B| / |A u B|; containment is |A n B| / min(|A|, |B|), the
// same containment the exact content-overlap check uses. Empty pair scores 0.
export function nearSimilarity(
  leftShingles: string[],
  rightShingles: string[],
  method: SimilarityMethod,
  shingleSize: number,
): number {
  const left = shingleSet(leftShingles, shingleSize);
  const right = shingleSet(rightShingles, shingleSize);
  const intersection = [...left].filter((token) => right.has(token)).length;
  const denominator =
    method === "jaccard"
      ? new Set([...left, ...right]).size
      : Math.min(left.size, right.size);
  return denominator === 0 ? 0 : round6(intersection / denominator);
}

// Windows tokens into shingles; stored payload hashes arrive with size 1 so a
// hash compares as itself.
function shingleSet(tokens: string[], shingleSize: number): Set<string> {
  if (shingleSize <= 1) return new Set(tokens);
  const shingles = Array.from(
    { length: Math.max(0, tokens.length - shingleSize + 1) },
    (_, index) => tokens.slice(index, index + shingleSize).join(" "),
  );
  return new Set(shingles);
}

// Lowercased tag names in document order, split by region. Every descendant of
// a header, nav or footer lands in chrome; the rest (including html, head and
// body) lands in main.
export function tagRegions(html: string): Record<ReviewRegion, string[]> {
  const chrome: string[] = [];
  const main: string[] = [];
  const walk = (node: HTMLElement, inChrome: boolean): void => {
    for (const child of node.childNodes) {
      if (!(child instanceof HTMLElement)) continue;
      const tag = child.tagName.toLowerCase();
      const chromeChild = inChrome || CHROME_TAGS.has(tag);
      (chromeChild ? chrome : main).push(tag);
      walk(child, chromeChild);
    }
  };
  walk(parse(html), false);
  return { chrome, main };
}

// Sorted unique shingle hashes for one region of one rendered page.
export function tagShinglesFromHtml(
  html: string,
  region: ReviewRegion,
): string[] {
  const tokens = tagRegions(html)[region];
  return [...shingleSet(tokens, TAG_SHINGLE_SIZE)]
    .map((token) => sha256(token).slice(0, 16))
    .sort();
}

// One advisory row per site pair per like page kind per region. Stored
// shingle hashes are sets already, so they compare at shingle size 1.
export function advisoryPairs(payloads: Payload[]): AdvisoryResult[] {
  const results: AdvisoryResult[] = [];
  for (const [leftIndex, left] of payloads.entries()) {
    for (const right of payloads.slice(leftIndex + 1)) {
      if (left.tag_shingles === undefined || right.tag_shingles === undefined)
        continue;
      const leftPages = left.tag_shingles;
      const rightPages = right.tag_shingles;
      const keys = [...new Set(leftPages.map((page) => page.page_kind))]
        .filter((kind) =>
          rightPages.some((page) => page.page_kind === kind),
        )
        .sort();
      for (const pageKind of keys) {
        for (const region of ["chrome", "main"] as const) {
          const leftSet = mergedShingles(left, pageKind, region);
          const rightSet = mergedShingles(right, pageKind, region);
          results.push({
            left_site_id: left.site_id,
            right_site_id: right.site_id,
            page_kind: pageKind,
            region,
            jaccard: nearSimilarity(leftSet, rightSet, "jaccard", 1),
            containment: nearSimilarity(leftSet, rightSet, "containment", 1),
          });
        }
      }
    }
  }
  return results;
}

function mergedShingles(
  payload: Payload,
  pageKind: PageKind,
  region: ReviewRegion,
): string[] {
  return [
    ...new Set(
      payload.tag_shingles
        ?.filter(
          (page) => page.page_kind === pageKind && page.region === region,
        )
        .flatMap((page) => page.shingle_hashes) ?? [],
    ),
  ].sort();
}
