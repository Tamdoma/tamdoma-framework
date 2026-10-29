#!/usr/bin/env bun

// Purpose: fail-closed cross-site chrome repeat check for network comparison
// (chrome-copy plan D12; brief criterion 6; short-label-variety). Reads each
// payload site's 04-content/chrome.json and halts when a label field repeats
// across a site pair at any word count, or a prose string of four or more
// words repeats, read-only peers included.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  AuditHalt,
  inferSiteRootFromPayloadPath,
  type Payload
} from './audit-core';
import {
  ChromeCopyHalt,
  chromeStrings,
  normalizeChromeString,
  parseChromeJson,
  type ChromeJson
} from '../../_shared/libraries/chrome-copy';
import { hasSitePackage } from '../../_shared/libraries/site-design';

export interface ChromeRepeatHit {
  leftField: string;
  rightField: string;
  value: string;
}

// Field-aware repeat rule (short-label-variety): label fields — every
// nav_labels:<route> entry and not_found.return_link — count as cross-site
// repeats at any word count; every other field keeps the MIN_REPEAT_WORDS
// floor. menu_label stays a prose field (chart Off route). Words are counted
// on the normalized string so the count mirrors normalizeChromeString
// (lowercase, punctuation to space, collapsed).
const MIN_REPEAT_WORDS = 4;

const isLabelField = (field: string): boolean =>
  field.startsWith("nav_labels:") || field === "not_found.return_link";

export const isRepeatable = (entry: { field: string; value: string }): boolean =>
  isLabelField(entry.field) ||
  normalizeChromeString(entry.value).split(" ").length >= MIN_REPEAT_WORDS;

// Pure compare over flattened chromeStrings multisets; a hit names both field
// paths (they may differ) and the raw offending string. A normalized match
// counts when either side's field is a repeat candidate: the refusal is on
// the repeated string, so a label value repeating a peer's short prose field
// (or a peer's label value matching this site's short prose) still repeats.
export function compareChromeStrings(
  left: { field: string; value: string }[],
  right: { field: string; value: string }[]
): ChromeRepeatHit | null {
  const rightByNormalized = new Map<string, { field: string; value: string }>();
  for (const entry of right) {
    const normalized: string = normalizeChromeString(entry.value);
    if (isRepeatable(entry) || !rightByNormalized.has(normalized)) {
      rightByNormalized.set(normalized, entry);
    }
  }
  for (const entry of left) {
    const match = rightByNormalized.get(normalizeChromeString(entry.value));
    if (match !== undefined && (isRepeatable(entry) || isRepeatable(match))) {
      return { leftField: entry.field, rightField: match.field, value: entry.value };
    }
  }
  return null;
}

function siteChrome(siteRoot: string, siteId: string): ChromeJson {
  const chromePath = join(siteRoot, '04-content', 'chrome.json');
  let raw: string;
  try {
    raw = readFileSync(chromePath, 'utf8');
  } catch (error) {
    throw new AuditHalt('CHROME_COPY_UNREADABLE', siteId + ': ' + chromePath + ': ' + (error instanceof Error ? error.message : String(error)));
  }
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    throw new AuditHalt('CHROME_COPY_UNREADABLE', siteId + ': ' + chromePath + ': unparseable JSON');
  }
  try {
    return parseChromeJson(value, siteId);
  } catch (error) {
    if (error instanceof ChromeCopyHalt) throw new AuditHalt('CHROME_COPY_UNREADABLE', siteId + ': ' + error.message);
    throw error;
  }
}

export function checkChromeRepeat(payloadPaths: string[], payloads: Payload[]): void {
  // renderer-package-cutover: package sites author their own chrome strings;
  // there is no chrome.json to read and the rendered review judges the copy.
  const sites = payloads.flatMap((payload, index) => {
    const siteRoot = inferSiteRootFromPayloadPath(payloadPaths[index]);
    if (hasSitePackage(siteRoot)) return [];
    return [{
      siteId: payload.site_id,
      strings: chromeStrings(siteChrome(siteRoot, payload.site_id))
    }];
  });
  for (const [leftIndex, left] of sites.entries()) {
    for (const right of sites.slice(leftIndex + 1)) {
      const hit = compareChromeStrings(left.strings, right.strings);
      if (hit !== null) {
        throw new AuditHalt('CHROME_COPY_REPEAT',
          left.siteId + ':' + hit.leftField + ' = ' + right.siteId + ':' + hit.rightField + ': ' + JSON.stringify(hit.value));
      }
    }
  }
}
