#!/usr/bin/env bun

// Purpose: fail-closed cross-site chrome repeat check for network comparison
// (chrome-copy plan D12; brief criterion 6). Reads each payload site's
// 04-content/chrome.json and halts when any normalized string repeats across
// a site pair, read-only peers included.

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

export interface ChromeRepeatHit {
  leftField: string;
  rightField: string;
  value: string;
}

// Brief-8 gate: cross-site uniqueness applies only to strings of
// MIN_REPEAT_WORDS or more; short conventional labels ("Menu", "Page not
// found") are exempt. Words are counted on the normalized string so the count
// mirrors normalizeChromeString (lowercase, punctuation to space, collapsed).
const MIN_REPEAT_WORDS = 4;

const isRepeatable = (value: string): boolean =>
  normalizeChromeString(value).split(" ").length >= MIN_REPEAT_WORDS;

// Pure compare over flattened chromeStrings multisets; a hit names both field
// paths (they may differ) and the raw offending string.
export function compareChromeStrings(
  left: { field: string; value: string }[],
  right: { field: string; value: string }[]
): ChromeRepeatHit | null {
  const rightByNormalized = new Map(
    right.filter((entry) => isRepeatable(entry.value))
      .map((entry) => [normalizeChromeString(entry.value), entry])
  );
  for (const entry of left) {
    if (!isRepeatable(entry.value)) continue;
    const match = rightByNormalized.get(normalizeChromeString(entry.value));
    if (match !== undefined) return { leftField: entry.field, rightField: match.field, value: entry.value };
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
  const sites = payloads.map((payload, index) => ({
    siteId: payload.site_id,
    strings: chromeStrings(siteChrome(inferSiteRootFromPayloadPath(payloadPaths[index]), payload.site_id))
  }));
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
