#!/usr/bin/env bun
/**
 * check-refine-freshness.ts - pre-refine review-evidence freshness gate.
 *
 * Refines only run against reviewed bytes. For a round-1 artifact (any file
 * that is not final.html) the checker locates the variant-review summary
 * beside the source variants directory (nearest ancestor containing
 * _variant-review/summary.json, or --variants-dir when given), requires
 * accepted: true, and re-hashes the chosen artifact plus its full local
 * dependency closure against summary files[]. A changed or missing byte
 * refuses with REVIEW_EVIDENCE_STALE; no summary refuses with
 * REVIEW_EVIDENCE_MISSING. final.html is the refine round's own canon and is
 * exempt: it returns review: 'none (refine round)'.
 *
 * Usage:
 *   bun check-refine-freshness.ts --variant <chosen_variant_path> [--variants-dir <dir>]
 *   bun check-refine-freshness.ts --self-test
 *
 * Exit 0 on fresh or exempt, 1 on refusal, 2 on usage.
 */

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { basename, dirname, isAbsolute, join, resolve } from 'node:path';
import { selectedArtifactDeps } from '../../_shared/scripts/active-set';
import { MockupDependencyError, mockupDependencyFiles } from '../../_shared/scripts/mockup-dependencies';
import { resolveRepoPathField, repoRoot } from '../../../hooks/infrastructure/paths';

const USAGE = 'Usage: bun check-refine-freshness.ts --variant <chosen_variant_path> [--variants-dir <dir>] | --self-test';

function halt(code: string, message: string): never {
  console.error(code + ': ' + message);
  process.exit(1);
}

function sha256File(path: string): string {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

interface SummaryFile { path: string; sha256: string }

/** Repo-relative or absolute chosen path resolved against the variants dir. */
function resolveVariantAbs(variantsDir: string | undefined, variant: string): { abs: string; rel: string } {
  const normalized = variant.replace(/\\/g, '/').replace(/^\.?\//, '');
  const rel = normalized.startsWith('.spec/')
    ? normalized.replace(/^\.spec\/workspaces\/[^/]+\/deliverables\/design\/mockups\/[^/]+\//, '')
    : normalized;
  if (variantsDir !== undefined) {
    const root = resolve(resolveRepoPathField(variantsDir));
    const abs = isAbsolute(variant) ? variant : resolve(root, rel);
    if (!(abs === root || abs.startsWith(root + '/'))) {
      halt('MISSING_INPUT', 'chosen variant ' + variantArg + ' resolves outside --variants-dir ' + root);
    }
    return { abs, rel: abs.slice(root.length + 1) };
  }
  const abs = isAbsolute(variant) ? variant : resolve(repoRoot(), normalized);
  return { abs, rel: normalized };
}

/** Nearest ancestor directory carrying _variant-review/summary.json, bounded at the repo root. */
function locateVariantsDir(artifactAbs: string): string {
  let dir = dirname(artifactAbs);
  const stop = repoRoot();
  for (let depth = 0; depth < 8; depth++) {
    if (existsSync(join(dir, '_variant-review', 'summary.json'))) return dir;
    if (dir === stop || dir === dirname(dir)) break;
    dir = dirname(dir);
  }
  halt('REVIEW_EVIDENCE_MISSING', 'no _variant-review/summary.json found above ' + artifactAbs + '; run phases/rendered-variant-review first');
}

function checkFreshness(variantArg: string, variantsDirArg: string | undefined): void {
  const { abs } = resolveVariantAbs(variantsDirArg, variantArg);
  if (basename(abs) === 'final.html') {
    console.log(JSON.stringify({ ok: true, review: 'none (refine round)', variant: variantArg }, null, 2));
    return;
  }
  if (!existsSync(abs) || !statSync(abs).isFile()) {
    halt('MISSING_INPUT', 'chosen variant ' + variantArg + ' does not exist');
  }
  const variantsDir = variantsDirArg !== undefined
    ? resolve(resolveRepoPathField(variantsDirArg))
    : locateVariantsDir(abs);
  const summaryPath = join(variantsDir, '_variant-review', 'summary.json');
  if (!existsSync(summaryPath)) {
    halt('REVIEW_EVIDENCE_MISSING', 'summary ' + summaryPath + ' does not exist; run phases/rendered-variant-review first');
  }
  let summary: { accepted?: unknown; variants?: unknown };
  try {
    summary = JSON.parse(readFileSync(summaryPath, 'utf8')) as { accepted?: unknown; variants?: unknown };
  } catch (error) {
    halt('REVIEW_EVIDENCE_MISSING', 'summary ' + summaryPath + ' is unreadable: ' + (error instanceof Error ? error.message : String(error)));
  }
  if (summary.accepted !== true) {
    halt('REVIEW_EVIDENCE_STALE', 'summary ' + summaryPath + ' is not accepted; refine requires an accepted variant review');
  }
  const expected = new Map<string, string>();
  for (const entry of Array.isArray(summary.variants) ? summary.variants : []) {
    for (const file of Array.isArray((entry as { files?: SummaryFile[] }).files) ? (entry as { files: SummaryFile[] }).files : []) {
      expected.set(file.path, file.sha256);
    }
  }
  try {
    mockupDependencyFiles(abs, variantsDir);
  } catch (error) {
    if (error instanceof MockupDependencyError) {
      halt('REVIEW_EVIDENCE_STALE', error.message);
    }
    throw error;
  }
  const deps = selectedArtifactDeps(variantsDir, abs.slice(variantsDir.length + 1));
  const live = new Map<string, string>([[abs.slice(variantsDir.length + 1), sha256File(abs)], ...deps.map((dep) => [dep.path, dep.sha256] as const)]);
  const stale: string[] = [];
  for (const [livePath, liveHash] of live) {
    const reviewed = expected.get(livePath);
    if (reviewed === undefined) stale.push(livePath + ' is absent from summary files[]');
    else if (reviewed !== liveHash) stale.push(livePath + ' sha256 ' + liveHash + ' differs from summary ' + reviewed);
  }
  if (stale.length > 0) {
    halt('REVIEW_EVIDENCE_STALE', 'chosen artifact set differs from reviewed evidence: ' + stale.join('; '));
  }
  console.log(JSON.stringify({ ok: true, review: 'accepted', variant: variantArg, files: [...live.entries()].map(([path, sha256]) => ({ path, sha256 })) }, null, 2));
}

// --- self-test ---

interface CaseDef { name: string; run(dir: string): { status: number; stderr: string; stdout: string }; expectOk: boolean; expectCode?: string }

function selfTest(): void {
  const root = mkdtempSync(join(tmpdir(), 'refine-freshness-'));
  try {
    const variantsDir = join(root, 'mockups', 'site');
    mkdirSync(join(variantsDir, 'assets'), { recursive: true });
    mkdirSync(join(variantsDir, '_variant-review'), { recursive: true });
    const artifact = 'variant-01-alpha.html';
    const htmlBytes = '<!doctype html><html><head><link href="assets/style.css" rel="stylesheet"></head><body><p>v1</p></body></html>';
    const cssBytes = 'body{background:url(img/bg.svg)}';
    const bgBytes = '<svg xmlns="http://www.w3.org/2000/svg"></svg>';
    const writeSet = (html: string, css: string, bg: string): void => {
      writeFileSync(join(variantsDir, artifact), html);
      writeFileSync(join(variantsDir, 'assets/style.css'), css);
      mkdirSync(join(variantsDir, 'assets/img'), { recursive: true });
      writeFileSync(join(variantsDir, 'assets/img/bg.svg'), bg);
    };
    const writeSummary = (): void => {
      const files = [artifact, 'assets/style.css', 'assets/img/bg.svg']
        .map((p) => ({ path: p, sha256: sha256File(join(variantsDir, p)) }));
      writeFileSync(join(variantsDir, '_variant-review/summary.json'), JSON.stringify({
        schema: 'variant-review-summary-v1', accepted: true,
        variants: [{ id: 'variant-01', file: artifact, files, p1: 'pass', p2: 'not_applicable', repair: 'none', evidence: '_variant-review/variant-01.json' }],
        recheck: { repaired: null, p1: [], p2: [] },
      }));
    };
    writeSet(htmlBytes, cssBytes, bgBytes);
    writeSummary();

    const runCase = (variant: string, extra: string[] = []): { status: number; stderr: string; stdout: string } => {
      const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url), '--variant', variant, ...extra], { encoding: 'utf8' });
      return { status: r.status ?? 1, stderr: r.stderr ?? '', stdout: r.stdout ?? '' };
    };

    const cases: Array<{ name: string; mutate?(): void; variant: string; extra?: string[]; expectOk: boolean; code?: string }> = [
      { name: 'clean', variant: artifact, expectOk: true },
      {
        name: 'edited-html', variant: artifact, expectOk: false, code: 'REVIEW_EVIDENCE_STALE',
        mutate() { writeSet('<html><body>edited after review</body></html>', cssBytes, bgBytes); },
      },
      {
        name: 'edited-dep', variant: artifact, expectOk: false, code: 'REVIEW_EVIDENCE_STALE',
        mutate() { writeSet(htmlBytes, 'body{color:red}', bgBytes); },
      },
      {
        name: 'deleted-dep', variant: artifact, expectOk: false, code: 'REVIEW_EVIDENCE_STALE',
        mutate() { writeSet(htmlBytes, cssBytes, bgBytes); rmSync(join(variantsDir, 'assets/img/bg.svg')); },
      },
      { name: 'final-exempt', variant: 'final.html', expectOk: true, mutate() { writeSet(htmlBytes, cssBytes, bgBytes); writeSummary(); writeFileSync(join(variantsDir, 'final.html'), '<html>edited canon</html>'); } },
      { name: 'summary-not-accepted', variant: artifact, expectOk: false, code: 'REVIEW_EVIDENCE_STALE', mutate() {
        writeSet(htmlBytes, cssBytes, bgBytes); writeSummary();
        const s = JSON.parse(readFileSync(join(variantsDir, '_variant-review/summary.json'), 'utf8')) as { accepted: boolean };
        s.accepted = false;
        writeFileSync(join(variantsDir, '_variant-review/summary.json'), JSON.stringify(s));
      } },
      { name: 'no-summary', variant: artifact, expectOk: false, code: 'REVIEW_EVIDENCE_MISSING', mutate() { rmSync(join(variantsDir, '_variant-review/summary.json')); writeSet(htmlBytes, cssBytes, bgBytes); } },
    ];

    const failures: string[] = [];
    let lastGood = true;
    for (const c of cases) {
      if (!lastGood) { writeSet(htmlBytes, cssBytes, bgBytes); writeSummary(); }
      c.mutate?.();
      const r = runCase(join(variantsDir, c.variant), ['--variants-dir', variantsDir]);
      const ok = c.expectOk ? r.status === 0 : r.status !== 0 && (c.code === undefined || r.stderr.includes(c.code));
      if (!ok) failures.push(`${c.name}: status=${r.status} stderr=${r.stderr.trim().slice(0, 160)}`);
      lastGood = ok;
      console.log((ok ? 'PASS ' : 'FAIL ') + c.name);
    }
    // fresh review permits: re-hash after an edit
    writeSet('<html><body>revised</body></html>', cssBytes, bgBytes);
    writeSummary();
    const r = runCase(artifact, ['--variants-dir', variantsDir]);
    const ok = r.status === 0;
    if (!ok) failures.push('fresh-review: status=' + r.status + ' stderr=' + r.stderr.trim().slice(0, 160));
    console.log((ok ? 'PASS ' : 'FAIL ') + 'fresh-review');
    if (failures.length > 0) {
      console.error(failures.join('\n'));
      process.exit(1);
    }
    console.log('check-refine-freshness self-test: ' + (cases.length + 1) + ' cases pass');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

if (import.meta.main) {
  const argv = process.argv.slice(2);
  if (argv.includes('--self-test')) {
    selfTest();
    process.exit(0);
  }
  const args: Record<string, string> = {};
  for (let i = 0; i < argv.length; i += 2) {
    const key = argv[i];
    const value = argv[i + 1];
    if (!key.startsWith('--') || value === undefined) {
      console.error('Invalid argument pair: ' + key + ' ' + (value ?? ''));
      console.error(USAGE);
      process.exit(2);
    }
    args[key.slice(2)] = value;
  }
  const variant = args.variant;
  if (!variant) {
    console.error(USAGE);
    process.exit(2);
  }
  try {
    checkFreshness(variant, args['variants-dir']);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}
