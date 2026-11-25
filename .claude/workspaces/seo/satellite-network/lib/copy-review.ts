// Copy-review record reader (copy-review-record plan D2). The seal command
// is the single writer of <network>/00-network/copy-review.json; this reader
// answers which manifest pages are due a copy review: every page whose
// current page-file body hash has no matching sealed entry. An absent record
// is no-record (nothing was ever checked, so nothing is accused); a corrupt
// or schema-invalid record throws, never reads as absent. Meta descriptions
// and every non-body byte never compare: entries key on the page body hash
// only.

import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020';
import { pageBodySha256 } from '../../../../skills/write-satellite-content/scripts/content-weaver-contract';
import { networkArtifactRoot, siteArtifactRoot } from './network-paths';

export const COPY_REVIEW_NO_RECORD: string =
  'COPY_REVIEW_NO_RECORD no copy review record exists and nothing was checked';

export type CopyReviewDue = { kind: 'no-record' } | { kind: 'checked'; due: string[] };

export interface CopyReviewRecord {
  _schema_version: '1.0.0';
  entries: Record<string, { body_sha256: string; handoff_id: string; log_path: string }>;
}

type JsonObject = Record<string, unknown>;

function readJsonOrNull(file: string): JsonObject | null {
  if (!existsSync(file)) return null;
  try {
    const parsed = JSON.parse(readFileSync(file, 'utf8')) as unknown;
    return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)
      ? (parsed as JsonObject)
      : null;
  } catch {
    return null;
  }
}

// The schema lives under the owning skill's data dir, so it is read by path
// (no JSON import) and compiled once at module load — the same Ajv2020
// construction page-evidence.ts uses.
const validateCopyReview = new Ajv2020({ allErrors: true, strict: false }).compile<CopyReviewRecord>(
  JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../../../../skills/write-satellite-content/data/copy-review.schema.json'), 'utf8')) as object
);

export function copyReviewRecordPath(networkId: string): string {
  return join(networkArtifactRoot(networkId), '00-network', 'copy-review.json');
}

export function readCopyReviewRecord(networkId: string): CopyReviewRecord | null {
  const file: string = copyReviewRecordPath(networkId);
  if (!existsSync(file)) return null;
  const value: unknown = JSON.parse(readFileSync(file, 'utf8'));
  if (!validateCopyReview(value)) {
    throw new Error(
      `copy review record ${file} failed schema validation: ` +
        (validateCopyReview.errors ?? []).map((error) => `${error.instancePath || '/'} ${error.message}`).join(', ')
    );
  }
  return value;
}

// Mirrors staleBodyBindings' walk: each site's 04-content weave-manifest
// pages[] in order, keyed '<site>/<slug>'. A page whose file cannot be read
// or hashed is due — fail closed. Sites without 04-content or a pages array
// walk nothing.
export function copyReviewDue(networkId: string, siteIds: readonly string[]): CopyReviewDue {
  const record: CopyReviewRecord | null = readCopyReviewRecord(networkId);
  if (record === null) return { kind: 'no-record' };
  const due: string[] = [];
  for (const siteId of siteIds) {
    const contentDir: string = join(siteArtifactRoot(networkId, siteId), '04-content');
    if (!existsSync(contentDir)) continue;
    const manifest: JsonObject | null = readJsonOrNull(join(contentDir, 'weave-manifest.json'));
    const pages: unknown = manifest?.pages;
    if (!Array.isArray(pages)) continue;
    for (const entry of pages) {
      if (typeof entry !== 'object' || entry === null) continue;
      const slug: string = String((entry as JsonObject).slug);
      const key: string = `${siteId}/${slug}`;
      const sealed: string | undefined = record.entries[key]?.body_sha256;
      let current: string | null;
      try {
        current = pageBodySha256(join(contentDir, 'pages', `${slug}.md`));
      } catch {
        current = null;
      }
      if (sealed === undefined || current === null || sealed !== current) due.push(key);
    }
  }
  return { kind: 'checked', due };
}
