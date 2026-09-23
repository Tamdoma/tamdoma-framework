#!/usr/bin/env bun
/**
 * Review-evidence gate for connectors/publish Step 2.6.
 *
 * Runs on the staged publish directory before any upload. Round 1 requires
 * the variant-review summary.json with accepted: true and every staged file's
 * SHA-256 equal to the summary files[] (the generated index.html and assets
 * referenced only by it are exempt — they are generated gallery furniture,
 * not reviewed bytes). Loop rounds require a staged final.html and record
 * review: none (refine round). Prints the checked hash list for Step 6.
 */
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { localAssetRefs } from './stage-publish-set';

const USAGE = 'Usage: bun check-review-evidence.ts --publish-dir <dir> --summary <summary.json> --round <n>';

interface SummaryFile {
  path: string;
  sha256: string;
}

function sha256File(path: string): string {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

function stagedFiles(root: string): string[] {
  const out: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const abs = join(dir, entry.name);
      if (entry.isDirectory()) walk(abs);
      else if (entry.isFile()) out.push(abs.slice(root.length + 1));
    }
  };
  walk(root);
  return out.sort();
}

function halt(code: 'REVIEW_EVIDENCE_MISSING' | 'REVIEW_EVIDENCE_STALE', message: string): never {
  console.error('HALT: ' + code + ': ' + message);
  process.exit(1);
}

function parseArgs(argv: string[]): Record<string, string> {
  const args: Record<string, string> = {};
  for (let index = 0; index < argv.length; index += 2) {
    const key = argv[index];
    const value = argv[index + 1];
    if (!key.startsWith('--') || value === undefined) {
      throw new Error('Invalid argument pair: ' + key + ' ' + (value ?? ''));
    }
    args[key.slice(2)] = value;
  }
  return args;
}

if (import.meta.main) {
  let args: Record<string, string>;
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    console.error(USAGE);
    process.exit(2);
  }
  const publishDir = args['publish-dir'] ? resolve(args['publish-dir']) : undefined;
  const summaryPath = args.summary;
  const roundText = args.round ?? '';
  const round = /^\d+$/.test(roundText) ? Number.parseInt(roundText, 10) : NaN;
  if (!publishDir || !summaryPath || !Number.isInteger(round) || round < 1) {
    console.error(USAGE);
    process.exit(2);
  }
  if (!existsSync(publishDir) || !statSync(publishDir).isDirectory()) {
    halt('REVIEW_EVIDENCE_MISSING', 'staged publish directory ' + publishDir + ' does not exist; run stage-publish-set.ts first');
  }
  const staged = stagedFiles(publishDir);
  const files = staged.map((path) => ({ path, sha256: sha256File(join(publishDir, path)) }));

  if (round > 1) {
    if (!staged.includes('final.html')) {
      halt('REVIEW_EVIDENCE_STALE', 'refine round ' + round + ' staged set has no final.html');
    }
    console.log(JSON.stringify({ ok: true, round, review: 'none (refine round)', files }, null, 2));
    process.exit(0);
  }

  if (!existsSync(summaryPath)) {
    halt('REVIEW_EVIDENCE_MISSING', 'summary ' + summaryPath + ' does not exist; run phases/rendered-variant-review first');
  }
  let summary: { accepted?: unknown; variants?: unknown };
  try {
    summary = JSON.parse(readFileSync(summaryPath, 'utf8')) as { accepted?: unknown; variants?: unknown };
  } catch (error) {
    halt('REVIEW_EVIDENCE_MISSING', 'summary ' + summaryPath + ' is unreadable: ' + (error instanceof Error ? error.message : String(error)));
  }
  if (!staged.some((path) => /^variant-.*\.html$/i.test(path))) {
    halt('REVIEW_EVIDENCE_STALE', 'staged set contains no variant HTML');
  }
  if (summary.accepted !== true) {
    halt('REVIEW_EVIDENCE_STALE', 'summary ' + summaryPath + ' is not accepted; publish requires an accepted variant review');
  }
  const expected = new Map<string, string>();
  for (const variant of Array.isArray(summary.variants) ? summary.variants : []) {
    const entry = variant as { files?: SummaryFile[] };
    for (const file of Array.isArray(entry.files) ? entry.files : []) {
      expected.set(file.path, file.sha256);
    }
  }
  const galleryOnly = new Set(
    staged.includes('index.html')
      ? localAssetRefs(readFileSync(join(publishDir, 'index.html'), 'utf8'), publishDir, publishDir).staged.filter((path) => !path.toLowerCase().endsWith('.html'))
      : []
  );
  const problems: string[] = [];
  for (const file of files) {
    if (file.path === 'index.html') continue;
    const sha = expected.get(file.path);
    if (sha === undefined) {
      if (!galleryOnly.has(file.path)) problems.push(file.path + ' is staged but absent from summary files[]');
    } else if (sha !== file.sha256) {
      problems.push(file.path + ' sha256 ' + file.sha256 + ' differs from summary ' + sha);
    }
  }
  for (const path of expected.keys()) {
    if (!staged.includes(path)) problems.push(path + ' is in summary files[] but not staged');
  }
  if (problems.length > 0) {
    halt('REVIEW_EVIDENCE_STALE', 'staged set differs from reviewed evidence: ' + problems.join('; '));
  }
  console.log(JSON.stringify({ ok: true, round, review: 'accepted', files }, null, 2));
}
