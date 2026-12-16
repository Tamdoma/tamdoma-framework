#!/usr/bin/env bun
/**
 * Review-evidence gate for connectors/publish Step 2.6.
 *
 * Runs on the staged publish directory before any upload. Round 1 and any round without a pick require
 * the variant-review summary.json with accepted: true and every staged file's
 * SHA-256 equal to the summary files[] (the generated index.html, the gallery's
 * _font-delivery.json note, and assets referenced only by index.html are
 * exempt — they are generated gallery furniture, not reviewed bytes). When the workspace state holds a
 * selection record (--state, default .spec/orchestrator/state.md), the selected
 * artifact's live bytes plus its local assets are also re-hashed against the
 * summary files[] and selected_artifact_hash, so bytes changed after the
 * selection or the review void the evidence. Later rounds with a pick derive the intended
 * page set from the staged gallery's card links, require it to equal the staged
 * HTML set, and record review: none (refine round). Prints the checked hash
 * list for Step 6.
 */
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { decodeHtml } from '../../../../shared/html-entities';
import { localAssetRefs } from './stage-publish-set';
import { readActiveSet, selectedArtifactDeps } from '../../_shared/scripts/active-set';
import { MockupDependencyError, mockupDependencyFiles } from '../../_shared/scripts/mockup-dependencies';
import { specPath } from '../../../hooks/infrastructure/paths';

const USAGE = 'Usage: bun check-review-evidence.ts --variants-dir <dir> --publish-dir <dir> --summary <summary.json> --round <n> [--state <state.md>]';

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
  const variantsDir: string | undefined = args['variants-dir'] ? resolve(args['variants-dir']) : undefined;
  const publishDir = args['publish-dir'] ? resolve(args['publish-dir']) : undefined;
  const summaryPath = args.summary;
  const statePath = args.state ?? specPath('orchestrator', 'state.md');
  const roundText = args.round ?? '';
  const round = /^\d+$/.test(roundText) ? Number.parseInt(roundText, 10) : NaN;
  if (!variantsDir || !publishDir || !summaryPath || !Number.isInteger(round) || round < 1) {
    console.error(USAGE);
    process.exit(2);
  }
  if (!existsSync(publishDir) || !statSync(publishDir).isDirectory()) {
    halt('REVIEW_EVIDENCE_MISSING', 'staged publish directory ' + publishDir + ' does not exist; run stage-publish-set.ts first');
  }
  const staged = stagedFiles(publishDir);
  const files = staged.map((path) => ({ path, sha256: sha256File(join(publishDir, path)) }));

  const { selection, artifacts } = readActiveSet({ variantsDir, statePath });
  if (round > 1 && selection !== null) {
    // The staged gallery is the authority for the intended page set: its card
    // links must equal the staged HTML pages (index.html itself is gallery
    // furniture), and files[] leads with those pages in card order so a later
    // restyle replays the same order.
    const indexPath = join(publishDir, 'index.html');
    if (!existsSync(indexPath)) {
      halt('REVIEW_EVIDENCE_MISSING', 'refine round ' + round + ' staged set has no index.html; run stage-publish-set.ts first');
    }
    const indexHtml = readFileSync(indexPath, 'utf8');
    const linkedPages: string[] = [];
    for (const anchor of indexHtml.matchAll(/<a\b[^>]*\bdata-variant-card(?:\s|=|>|\/)[^>]*>/gi)) {
      const href = /\bhref\s*=\s*"([^"]*)"/i.exec(anchor[0]);
      if (href !== null) linkedPages.push(decodeHtml(href[1].replace(/^\.\//, '')));
    }
    const stagedPages = staged.filter((path) => path.toLowerCase().endsWith('.html') && path !== 'index.html');
    const linkedSet = new Set(linkedPages);
    if (!linkedSet.has('final.html')) {
      halt('REVIEW_EVIDENCE_STALE', 'refine round ' + round + ' staged gallery has no card linking final.html');
    }
    const stagedPageSet = new Set(stagedPages);
    const problems: string[] = [];
    for (const page of linkedSet) {
      if (!stagedPageSet.has(page)) problems.push('gallery links ' + page + ' but no such HTML page is staged');
    }
    for (const page of stagedPages) {
      if (!linkedSet.has(page)) problems.push(page + ' is staged but no gallery card links it');
    }
    if (problems.length > 0) {
      halt('REVIEW_EVIDENCE_STALE', 'staged pages differ from gallery card links: ' + problems.join('; '));
    }
    const byPath = new Map(files.map((file) => [file.path, file]));
    const linkedFiles = linkedPages.map((page) => byPath.get(page)).filter((file): file is (typeof files)[number] => file !== undefined);
    const ordered = [...linkedFiles, ...files.filter((file) => !linkedSet.has(file.path))];
    console.log(JSON.stringify({ ok: true, round, review: 'none (refine round)', files: ordered }, null, 2));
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
  const stagedHasReviewedHtml = staged.some((path) => /^variant-.*\.html$/i.test(path))
    || (selection !== null && staged.some((path) => path === artifacts[0]?.path));
  if (!stagedHasReviewedHtml) {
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
    if (file.path === 'index.html' || file.path === '_font-delivery.json') continue;
    const sha = expected.get(file.path);
    if (sha === undefined) {
      if (!galleryOnly.has(file.path)) problems.push(file.path + ' is absent from summary files[]');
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

  if (selection !== null && artifacts.length === 1) {
    const artifact = artifacts[0];
    if (artifact.missing || artifact.hash === null) {
      halt('REVIEW_EVIDENCE_STALE', 'selected artifact ' + artifact.path + ' is missing from the source variants directory');
    }
    if (selection.selected_artifact_hash !== '' && artifact.hash !== selection.selected_artifact_hash) {
      halt('REVIEW_EVIDENCE_STALE', 'selected artifact ' + artifact.path + ' sha256 ' + artifact.hash
        + ' differs from selected_artifact_hash ' + selection.selected_artifact_hash);
    }
    try {
      mockupDependencyFiles(join(variantsDir, artifact.path), variantsDir);
    } catch (error) {
      if (error instanceof MockupDependencyError) halt('REVIEW_EVIDENCE_STALE', error.message);
      throw error;
    }
    const live = new Map([[artifact.path, artifact.hash], ...selectedArtifactDeps(variantsDir, artifact.path).map((dep) => [dep.path, dep.sha256] as const)]);
    const stale: string[] = [];
    for (const [livePath, liveHash] of live) {
      const reviewed = expected.get(livePath);
      if (reviewed === undefined) stale.push(livePath + ' is absent from summary files[]');
      else if (reviewed !== liveHash) stale.push(livePath + ' sha256 ' + liveHash + ' differs from summary ' + reviewed);
    }
    if (stale.length > 0) {
      halt('REVIEW_EVIDENCE_STALE', 'selected artifact set differs from reviewed evidence: ' + stale.join('; '));
    }
  }
  console.log(JSON.stringify({ ok: true, round, review: 'accepted', files }, null, 2));
}
