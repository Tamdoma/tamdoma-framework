#!/usr/bin/env bun
// seal-copy-review.ts <network_root> <before.json> <log_path> <handoff_path>
//
// Seals a finished satellite copy review into
// <network_root>/00-network/copy-review.json: for every in-scope page the
// entry carries the assembled page-file body hash, the review handoff id and
// the review log path. Sealing requires the full proof chain in order —
// a clean check-review-edit satellite check against the before record, a
// DONE and complete review log, handoff unit ids equal to the record scope,
// and every in-scope page passing checkPageEvidence — and any failure prints
// "COPY_REVIEW_SEAL_REFUSED <reason> <detail>", exits 1 and writes nothing.
// With no existing record file the seal prints COPY_REVIEW_NO_RECORD and
// exits 0 writing nothing: a seal merges into a record, it never creates one.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkPageEvidence } from '../../_shared/libraries/page-evidence.ts';
import { writeJsonAtomic } from '../../_shared/libraries/atomic-write/index.ts';
import { resolveRepoPathField } from '../../_shared/libraries/repo-paths/index.ts';
import { parseLogFacts } from '../../../hooks/infrastructure/log-facts.ts';
import { pageBodySha256 } from '../../write-satellite-content/scripts/content-weaver-contract.ts';
import { COPY_REVIEW_NO_RECORD } from '../../../workspaces/seo/satellite-network/lib/copy-review.ts';

type JsonObject = Record<string, unknown>;
type CopyReviewRecord = {
  _schema_version: '1.0.0';
  entries: Record<string, { body_sha256: string; handoff_id: string; log_path: string }>;
};

const USAGE: string = 'usage: seal-copy-review.ts <network_root> <before.json> <log_path> <handoff_path>';
const CHECK_SCRIPT: string = join(import.meta.dir, 'check-review-edit.ts');
const SCHEMA: object = JSON.parse(
  readFileSync(join(import.meta.dir, '..', '..', 'write-satellite-content', 'data', 'copy-review.schema.json'), 'utf8'),
) as object;

// A declaration, not an arrow: TypeScript's control-flow analysis reads a
// never-returning declaration as terminating, an annotated arrow not.
function refuse(reason: string, detail: string): never {
  process.stderr.write(`COPY_REVIEW_SEAL_REFUSED ${reason} ${detail}\n`);
  process.exit(1);
}

// The unit id '<site>/<slug>' splits at the FIRST slash so nested slugs
// resolve — the same rule validateSatelliteUnits applies.
const splitUnitId = (id: string): { site: string; slug: string } => {
  const slash: number = id.indexOf('/');
  if (slash === -1) throw new Error(`scope unit '${id}' has no <site>/<slug> slash`);
  return { site: id.slice(0, slash), slug: id.slice(slash + 1) };
};

// Every '<site>/<slug>' in the network, sites in sorted glob order and
// pages in manifest order. The scan never matches 00-network: it holds no
// 04-content.
const wholeLanePages = (networkRoot: string): string[] => {
  const manifests: string[] = [...new Bun.Glob('*/04-content/weave-manifest.json').scanSync({ cwd: networkRoot })].sort();
  return manifests.flatMap((file) => {
    const site: string = file.split('/')[0] ?? '';
    const manifest = JSON.parse(readFileSync(join(networkRoot, file), 'utf8')) as { pages?: unknown };
    return (Array.isArray(manifest.pages) ? manifest.pages : [])
      .filter((entry): entry is JsonObject => typeof entry === 'object' && entry !== null)
      .map((entry) => `${site}/${String(entry.slug)}`);
  });
};

async function seal(networkRoot: string, beforePath: string, logPath: string, handoffPath: string): Promise<number> {
  // Handoff values are canonical marker-rooted paths ('/seo/...',
  // '/.spec/...'): resolve all four once at this CLI boundary — native
  // absolute paths pass through unchanged. The record entry stores the
  // verbatim log_path because it records what the handoff declared.
  const root: string = resolveRepoPathField(networkRoot);
  const beforeFile: string = resolveRepoPathField(beforePath);
  const logFile: string = resolveRepoPathField(logPath);
  const handoffFile: string = resolveRepoPathField(handoffPath);
  const recordPath: string = join(root, '00-network', 'copy-review.json');
  if (!existsSync(recordPath)) {
    process.stdout.write(COPY_REVIEW_NO_RECORD + '\n');
    return 0;
  }

  // The before record's scope (the sorted id array record --units writes)
  // rebinds the check to the review's units; a whole-lane record checks the
  // whole lane.
  const before = JSON.parse(readFileSync(beforeFile, 'utf8')) as { scope?: unknown };
  let scope: string[] | undefined;
  if (before.scope !== undefined) {
    if (!Array.isArray(before.scope) || before.scope.some((id) => typeof id !== 'string')) {
      throw new Error(`${beforeFile} scope is not an array of strings`);
    }
    scope = before.scope as string[];
  }
  const checkArgs: string[] = [CHECK_SCRIPT, 'check', 'satellite', root, beforeFile];
  if (scope !== undefined) checkArgs.push('--units', scope.join(','));
  const check = spawnSync('bun', checkArgs, { encoding: 'utf8' });
  if (check.status !== 0) {
    const lines: string = ((check.stdout ?? '') + (check.stderr ?? ''))
      .split('\n')
      .filter((line) => line.trim() !== '')
      .join(' | ');
    refuse('check_failed', lines === '' ? `check exited ${check.status ?? 'spawn failure'}` : lines);
  }

  // The review log is the reviewer finished: parseLogFacts is the one
  // contract, and only a DONE outcome with complete coverage seals.
  let facts: ReturnType<typeof parseLogFacts>;
  try {
    facts = parseLogFacts(readFileSync(logFile, 'utf8'), null);
  } catch (error) {
    refuse('review_log_not_done', `log unparseable: ${(error as Error).message}`);
  }
  if (facts.outcome !== 'DONE') refuse('review_log_not_done', `result is ${facts.outcome}`);
  if (facts.coverage.kind !== 'complete') {
    refuse('review_log_not_done', `coverage is residue: ${facts.coverage.obligations.join('; ')}`);
  }

  // The handoff's unit ids and the before record's scope are one scope
  // written twice: both absent means the whole lane, anything else must
  // match as sets.
  const handoff = JSON.parse(readFileSync(handoffFile, 'utf8')) as { id?: unknown; inputs?: unknown };
  if (typeof handoff.id !== 'string' || handoff.id === '') {
    throw new Error(`${handoffFile} carries no handoff id string`);
  }
  const inputs: unknown = handoff.inputs;
  const unitIdsValue: unknown =
    typeof inputs === 'object' && inputs !== null && !Array.isArray(inputs)
      ? (inputs as JsonObject).unit_ids
      : undefined;
  let unitIds: string[] | undefined;
  if (unitIdsValue !== undefined) {
    if (!Array.isArray(unitIdsValue) || unitIdsValue.some((id) => typeof id !== 'string')) {
      throw new Error(`${handoffFile} inputs.unit_ids is not an array of strings`);
    }
    unitIds = unitIdsValue as string[];
  }
  const sameScope: boolean =
    unitIds === undefined && scope === undefined
      ? true
      : unitIds !== undefined &&
        scope !== undefined &&
        new Set(unitIds).size === new Set(scope).size &&
        unitIds.every((id) => scope.includes(id));
  if (!sameScope) {
    refuse(
      'scope_mismatch',
      `handoff unit_ids [${(unitIds ?? []).join(',')}] before record scope [${(scope ?? []).join(',')}]`,
    );
  }

  const pageIds: string[] = scope ?? wholeLanePages(root);
  const hashed: [string, string][] = pageIds.map((id): [string, string] => {
    const { site, slug } = splitUnitId(id);
    const contentDir: string = join(root, site, '04-content');
    let bodySha256: string | null;
    try {
      bodySha256 = pageBodySha256(join(contentDir, 'pages', `${slug}.md`));
    } catch {
      bodySha256 = null;
    }
    const evidence = checkPageEvidence({
      slug,
      evidencePath: join(contentDir, 'evidence', `${slug}.json`),
      pageBodySha256: bodySha256,
    });
    if (!evidence.ok) refuse('evidence_check_failed', `${id} ${evidence.reasons.join(',')}`);
    return [id, bodySha256 as string];
  });

  const existing = JSON.parse(readFileSync(recordPath, 'utf8')) as CopyReviewRecord;
  const merged: CopyReviewRecord = { _schema_version: '1.0.0', entries: { ...existing.entries } };
  for (const [id, bodySha256] of hashed) {
    merged.entries[id] = { body_sha256: bodySha256, handoff_id: handoff.id, log_path: logPath };
  }
  await writeJsonAtomic(recordPath, merged, SCHEMA);
  process.stdout.write(`COPY_REVIEW_SEALED ${hashed.length}\n`);
  return 0;
}

if (import.meta.main) {
  const [networkRoot, beforePath, logPath, handoffPath] = process.argv.slice(2);
  if (
    process.argv.slice(2).length !== 4 ||
    networkRoot === undefined ||
    beforePath === undefined ||
    logPath === undefined ||
    handoffPath === undefined
  ) {
    console.error(USAGE);
    process.exit(2);
  }
  process.exitCode = await seal(networkRoot, beforePath, logPath, handoffPath);
}
