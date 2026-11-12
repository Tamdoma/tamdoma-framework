#!/usr/bin/env bun
// admin-client-handover CLI: turn a built static Astro project in a consumer
// repo into a cleaned handover package.
//   preview <repo> --project <rel> --commit <sha>
//   apply   <repo> --answers <file>
//   write   <repo>
// All writes stay under <repo>/.temp/client-handover/ (plan D1-D14).
import * as fs from 'node:fs';
import * as path from 'node:path';
import { copyTree, fail, mkdirp, out, rmrf, run, runRoot, packageRoot, readJson, stop, walkFiles, writeJson } from './libraries/util';
import { extractArchive, materializeOriginal, materializeWork, splitKept, type ExtractedArchive } from './libraries/archive';
import { collectMediaSeeds, collectRecords, envRows, type Records, type Row } from './libraries/inventory';
import { buildScanTerms, scanTree, type Answers, type Hit, type ScanTerms } from './libraries/scan';
import { applyRewrites, downloadOne, isUploadsUrl, OVERSIZE_BYTES, planMedia, remoteSize } from './libraries/media';
import { checkBuilt, removeCspTokens, requestedOrigins } from './libraries/csp-edit';
import { compareDists, diffTrees, type DistDiff } from './libraries/compare';
import { deployTemplate, footerCreditLiteral, parseAnswers, printReview, renderDeploy, renderInventory, type DocFacts } from './libraries/review';
import { createPackageDir, renderReport, utcStamp, zipTree } from './libraries/write';

const PLACEHOLDER = 'REPLACE-WITH-YOUR-FORM-ID';

interface Cli {
  mode: 'preview' | 'apply' | 'write';
  repo: string;
  project: string | null;
  commit: string | null;
  answers: string | null;
}

const parseCli = (argv: string[]): Cli => {
  const rawMode = argv[0];
  if (rawMode !== 'preview' && rawMode !== 'apply' && rawMode !== 'write') {
    fail('usage: run-client-handover.ts <preview|apply|write> <repo-root> [--project <rel>] [--commit <sha>] [--answers <file>]');
  }
  const mode: 'preview' | 'apply' | 'write' = rawMode;
  const repo = argv[1];
  if (repo === undefined || repo.startsWith('-')) fail('missing <repo-root>');
  const cli: Cli = { mode, repo: path.resolve(repo), project: null, commit: null, answers: null };
  for (let i = 2; i < argv.length; i++) {
    const flag = argv[i];
    const value = argv[i + 1];
    if (flag === '--project' || flag === '--commit' || flag === '--answers') {
      if (value === undefined) fail('missing value for ' + flag);
      if (flag === '--project') cli.project = value;
      else if (flag === '--commit') cli.commit = value;
      else cli.answers = value;
      i++;
    } else {
      fail('unknown argument ' + flag);
    }
  }
  return cli;
};

interface RunMeta {
  project: string;
  commit: string;
  kept: string[];
  droppedFiles: string[];
  envFiles: string[];
  symlinks: { rel: string; target: string }[];
  rows: Row[];
  lensOrigins: string[];
  accountHosts: string[];
  uploadsBase: string | null;
  seeds: { url: string; record: string }[];
  prefixes: { url: string; record: string }[];
  dataUrls: { url: string; record: string }[];
  externalOrigins: { origin: string; record: string }[];
  forms: { action: string; formId: string; record: string }[];
}

interface ReviewState {
  site: string;
  includeDist: boolean;
  changeList: string[];
  compareListed: string[];
  newFindings: string[];
  keptSources: string[];
  terms: string[];
  basenameTerms: string[];
  namedFiles: string[];
  unlistedDist: string[];
}

const metaPath = (runDir: string): string => path.join(runDir, 'meta.json');
const reviewPath = (runDir: string): string => path.join(runDir, 'review.json');
const statePath = (runDir: string): string => path.join(runDir, 'state.json');

const loadMeta = (runDir: string): RunMeta => {
  if (!fs.existsSync(metaPath(runDir))) fail('no preview state found; run preview first');
  return readJson<RunMeta>(metaPath(runDir));
};

const dirs = (runDir: string) => ({
  archive: path.join(runDir, 'archive'),
  base: path.join(runDir, 'base'),
  work: path.join(runDir, 'work'),
  buildOriginal: path.join(runDir, 'build-original'),
  buildClean: path.join(runDir, 'build-clean'),
});

const recordsFromMeta = (meta: RunMeta): Records => ({
  rows: meta.rows,
  deploys: [],
  forms: meta.forms,
  lensOrigins: meta.lensOrigins,
  accountHosts: meta.accountHosts,
  uploadsBase: meta.uploadsBase,
  absentRecords: [],
  externalOrigins: meta.externalOrigins,
});

// Preview stop conditions (plan D5), checked against the raw archive root.
const stopChecks = (archiveDir: string): string | null => {
  const pkgFile = path.join(archiveDir, 'package.json');
  const astroFile = path.join(archiveDir, 'astro.config.mjs');
  if (!fs.existsSync(pkgFile)) return 'missing package.json';
  if (!fs.existsSync(astroFile)) return 'missing astro.config.mjs';
  const pkg = JSON.parse(fs.readFileSync(pkgFile, 'utf8')) as Record<string, unknown>;
  const deps = { ...(pkg.dependencies as Record<string, string> | undefined), ...(pkg.devDependencies as Record<string, string> | undefined) };
  if (Object.keys(deps).some((name) => name === 'emdash')) return 'emdash project (server-rendered, unsupported)';
  const astro = fs.readFileSync(astroFile, 'utf8');
  if (/output:\s*['\"](?:server|hybrid)['\"]/.test(astro)) return 'astro.config.mjs output is server/hybrid (unsupported)';
  const rootFiles = fs.readdirSync(archiveDir);
  const otherLocks = rootFiles.filter((name) => /lock/i.test(name) && name !== 'bun.lock');
  if (otherLocks.length > 0) return 'non-bun lockfile present: ' + otherLocks.join(', ');
  if (!rootFiles.includes('bun.lock')) return 'missing bun.lock';
  return null;
};

// Basename terms come from named drops only: the drop list's own basenames
// (added in buildScanTerms), removed env files and dropped symlinks.
const droppedBasenames = (meta: Pick<RunMeta, 'envFiles' | 'symlinks'>): string[] =>
  [...new Set([...meta.envFiles, ...meta.symlinks.map((l) => l.rel)].map((rel) => path.posix.basename(rel)))].sort();

const preview = async (cli: Cli): Promise<void> => {
  if (cli.project === null || cli.commit === null) fail('preview needs --project <rel> and --commit <sha>');
  const project: string = cli.project;
  const commit: string = cli.commit;
  const runDir = runRoot(cli.repo);
  rmrf(runDir);
  const d = dirs(runDir);
  mkdirp(d.archive);
  const extracted = extractArchive(cli.repo, commit, project, d.archive);
  if ('error' in extracted) stop(extracted.error);
  const archive: ExtractedArchive = extracted;
  const stopReason = stopChecks(d.archive);
  if (stopReason !== null) stop(stopReason);

  const kept = splitKept(archive);
  materializeWork(d.archive, d.work);

  // Build the archive once so media and services visible only in built
  // output enter the inventory (criterion 1, design Q7 correction).
  rmrf(d.buildOriginal);
  materializeOriginal(d.archive, d.buildOriginal);
  runBuild(d.buildOriginal, PREVIEW_BASE_URL);
  const originalDist = distRootOf(d.buildOriginal);

  const records = collectRecords(cli.repo, project, d.work, kept.envFiles, path.join(d.archive, 'csp-policy.json'), originalDist, PREVIEW_BASE_URL);
  const mediaSeeds = collectMediaSeeds(originalDist, d.work, records.uploadsBase, PREVIEW_BASE_URL);
  const rows = [...records.rows, ...envRows(kept.envFiles)].sort((a, b) => a.key.localeCompare(b.key));
  const meta: RunMeta = {
    project,
    commit,
    kept: kept.kept,
    droppedFiles: kept.droppedFiles,
    envFiles: kept.envFiles,
    symlinks: archive.symlinks,
    rows,
    lensOrigins: records.lensOrigins,
    accountHosts: records.accountHosts,
    uploadsBase: records.uploadsBase,
    seeds: mediaSeeds.seeds,
    prefixes: mediaSeeds.prefixes,
    dataUrls: mediaSeeds.dataUrls,
    externalOrigins: records.externalOrigins,
    forms: records.forms,
  };
  writeJson(statePath(runDir), { project, commit });
  writeJson(metaPath(runDir), meta);

  for (const row of rows) out('row ' + row.key + ' | ' + row.subject + ' | ' + row.record);
  for (const rec of records.absentRecords) out('no ' + rec);
  for (const rel of meta.droppedFiles) out('drop ' + rel);
  for (const link of meta.symlinks) out('symlink ' + link.rel + ' -> ' + link.target);

  for (const seed of meta.seeds) {
    const bytes = await remoteSize(seed.url);
    out('media ' + seed.url + ' ' + bytes + 'B');
  }
  for (const seed of meta.dataUrls) {
    if (isUploadsUrl(seed.url, meta.uploadsBase)) out('media ' + seed.url + ' uploads');
  }
  for (const prefix of meta.prefixes) out('prefix ' + prefix.url);

  const terms = buildScanTerms(records, null, droppedBasenames(meta), null, []);
  const hits = scanTree(d.work, terms);
  for (const hit of hits) out('hit ' + hit.file + ': ' + hit.term);
};

const replaceInTree = (root: string, literal: string, replacement: string): string[] => {
  const changed: string[] = [];
  for (const rel of walkFiles(root)) {
    const full = path.join(root, rel);
    const text = fs.readFileSync(full, 'utf8');
    if (text.includes(literal)) {
      fs.writeFileSync(full, text.split(literal).join(replacement));
      changed.push(rel);
    }
  }
  return changed;
};

const runBuild = (dir: string, site: string): void => {
  const install = run('bun', ['install', '--frozen-lockfile'], { cwd: dir });
  if (install.status !== 0) fail('bun install failed in ' + dir + ':\n' + install.stderr.slice(0, 2000));
  const build = run('bun', ['run', 'build'], { cwd: dir, env: { SITE: site } });
  if (build.status !== 0) fail('bun run build failed in ' + dir + ':\n' + (build.stdout + build.stderr).slice(0, 2000));
};

const distRootOf = (buildDir: string): string => {
  const dist = path.join(buildDir, 'dist');
  if (!fs.existsSync(dist)) fail('build produced no dist/ in ' + buildDir);
  return dist;
};

// SITE is answered at the gate, after preview; inventory discovery builds
// the archive once at this placeholder base (plan note line 112).
const PREVIEW_BASE_URL = 'https://preview.invalid';

const apply = async (cli: Cli): Promise<void> => {
  if (cli.answers === null) fail('apply needs --answers <file>');
  const runDir = runRoot(cli.repo);
  const meta = loadMeta(runDir);
  const d = dirs(runDir);
  if (!fs.existsSync(d.archive) || !fs.existsSync(d.work)) fail('incomplete run state; run preview first');
  const answers = parseAnswers(path.resolve(cli.answers));
  const records = recordsFromMeta(meta);

  // Recompute base/ = archive minus drops plus script steps (plan D10).
  rmrf(d.base);
  materializeWork(d.archive, d.base);

  const changeList: string[] = [];
  for (const rel of meta.droppedFiles) changeList.push('drop ' + rel);
  for (const link of meta.symlinks) changeList.push('drop symlink ' + link.rel + ' -> ' + link.target);
  for (const rel of meta.envFiles) changeList.push('drop env file ' + rel + ' (name match only, contents never read)');

  // Media downloads (into base, copied to work) and literal rewrites.
  const plan = answers.media.copy
    ? planMedia(d.base, answers.media.include, answers.media.prefixes, meta.uploadsBase, meta.seeds)
    : { downloads: [], rewrites: [], origins: [], uploadsSkipped: [] };
  const downloaded: { url: string; pathname: string; bytes: number }[] = [];
  for (const item of plan.downloads) {
    const written = await downloadOne(d.base, item.url, item.strict);
    if (written !== null) {
      const target = path.join(d.base, 'public', ...item.pathname.split('/').filter(Boolean));
      const workTarget = path.join(d.work, 'public', ...item.pathname.split('/').filter(Boolean));
      if (fs.existsSync(target) && !fs.existsSync(workTarget)) {
        mkdirp(path.dirname(workTarget));
        fs.copyFileSync(target, workTarget);
      }
      downloaded.push({ url: item.url, pathname: item.pathname, bytes: fs.statSync(target).size });
      changeList.push('download ' + item.url + ' -> public' + item.pathname);
    }
  }
  const rewriteBaseFiles = applyRewrites(d.base, plan.rewrites);
  applyRewrites(d.work, plan.rewrites);
  for (const rewrite of plan.rewrites) {
    changeList.push('rewrite ' + rewrite.literal + ' -> ' + rewrite.replacement + (rewriteBaseFiles.length > 0 ? ' in ' + rewriteBaseFiles.join(', ') : ''));
  }

  // Form-id substitution for disconnect rows.
  const placeholderFiles = new Set<string>();
  for (const row of records.rows) {
    if (!row.key.startsWith('form:') || answers.rows[row.key] !== 'disconnect') continue;
    const before = new Set(replaceInTree(d.base, row.literal, PLACEHOLDER));
    for (const rel of replaceInTree(d.work, row.literal, PLACEHOLDER)) before.add(rel);
    for (const rel of before) placeholderFiles.add(rel);
    if (before.size > 0) changeList.push('substitute ' + row.literal + ' -> ' + PLACEHOLDER + ' in ' + [...before].sort().join(', '));
  }

  // Unconditional CSP removal: Lens hosts, *.workers.dev/*.pages.dev tokens,
  // localized media origins (design Q3 correction).
  const hosts = new Set<string>();
  for (const origin of records.lensOrigins) {
    hosts.add(origin);
    try { hosts.add(new URL(origin).hostname); } catch { /* literal */ }
  }
  for (const origin of plan.origins) hosts.add(origin);
  const literals = new Set<string>(['*.workers.dev', '*.pages.dev']);
  const headersOf = (root: string): string => path.join(root, 'public', '_headers');
  const removedUnconditional = new Set<string>([
    ...removeCspTokens(headersOf(d.base), hosts, literals),
    ...removeCspTokens(headersOf(d.work), hosts, literals),
  ]);
  for (const token of [...removedUnconditional].sort()) changeList.push('remove CSP source ' + token);

  // Generated docs (identical into base and work).
  const footerLit = answers.footerCredit === 'remove' ? footerCreditLiteral(d.base) : null;
  if (answers.footerCredit === 'remove' && footerLit === null) {
    changeList.push('footer credit unresolved by script: no literal in src/data/footer.json; supply the actual credit in extraTerms and review its removal');
  }
  const rowsWithActions: DocFacts['rows'] = meta.rows.map((row: Row): DocFacts['rows'][number] => ({
    row, owner: answers.owners[row.key] ?? 'unknown', action: answers.rows[row.key] ?? 'keep',
  }));
  const facts: DocFacts = {
    buildCommand: 'bun install --frozen-lockfile && bun run build',
    site: answers.site,
    runtimeVersions: 'bun ' + Bun.version,
    commit: meta.commit,
    date: new Date().toISOString().slice(0, 10),
    placeholders: [...placeholderFiles].sort().map((rel) => ({ placeholder: PLACEHOLDER, file: rel })),
    oversize: downloaded.filter((dl) => dl.bytes > OVERSIZE_BYTES).map((dl) => ({ file: 'public' + dl.pathname, bytes: dl.bytes })),
    rows: rowsWithActions,
  };
  const deployText = renderDeploy(deployTemplate(), facts);
  const inventoryText = renderInventory(facts);
  for (const root of [d.base, d.work]) {
    fs.writeFileSync(path.join(root, 'DEPLOY.md'), deployText);
    fs.writeFileSync(path.join(root, 'INVENTORY.md'), inventoryText);
  }
  changeList.push('generate DEPLOY.md');
  changeList.push('generate INVENTORY.md');

  const terms = buildScanTerms(records, answers, droppedBasenames(meta), footerLit, plan.origins);

  // Build both trees.
  rmrf(d.buildOriginal);
  materializeOriginal(d.archive, d.buildOriginal);
  runBuild(d.buildOriginal, answers.site);
  rmrf(d.buildClean);
  copyTree(d.work, d.buildClean);
  runBuild(d.buildClean, answers.site);

  // Conditional CSP removal: origins of disconnect/remove rows that the
  // cleaned build no longer requests (applied to work and base alike).
  const provisional = requestedOrigins(distRootOf(d.buildClean), answers.site);
  const keptSources: string[] = [];
  const removedConditional = new Set<string>();
  for (const origin of new Set(terms.cspCandidates)) {
    if (provisional.has(origin)) {
      keptSources.push(origin);
      continue;
    }
    for (const token of removeCspTokens(headersOf(d.base), new Set([origin]), new Set())) removedConditional.add(token);
    for (const token of removeCspTokens(headersOf(d.work), new Set([origin]), new Set())) removedConditional.add(token);
  }
  if (removedConditional.size > 0) {
    for (const token of [...removedConditional].sort()) changeList.push('remove CSP source ' + token);
    fs.copyFileSync(headersOf(d.work), path.join(d.buildClean, 'public', '_headers'));
    runBuild(d.buildClean, answers.site);
  }
  for (const origin of keptSources.sort()) changeList.push('kept CSP source ' + origin + ' (still requested)');

  // Scans (after every tree mutation): base/ names files where an agent edit
  // is expected; work/ is residue.
  const baseScan = scanTree(d.base, terms);
  const namedFiles = new Set(baseScan.map((hit) => hit.file));
  const residue = scanTree(d.work, terms);

  const diffs = diffTrees(d.base, d.work);
  const agentEdits = diffs.filter((diff) => namedFiles.has(diff.path));
  const unlisted = diffs.filter((diff) => !namedFiles.has(diff.path)).map((diff) => ({ path: diff.path, source: 'work vs base' }));
  for (const edit of agentEdits) {
    const reasons = baseScan.filter((hit) => hit.file === edit.path).map((hit) => hit.term).join(', ');
    changeList.push('agent edit ' + edit.path + ' (' + reasons + ')');
  }

  // CSP findings compare.
  const originalFindings = new Set(checkBuilt(distRootOf(d.buildOriginal), answers.site).map((f) => f.detail));
  const cleanFindings = checkBuilt(distRootOf(d.buildClean), answers.site);
  const newFindings = cleanFindings.filter((f) => !originalFindings.has(f.detail));

  // Dist compare.
  const literalSet = new Set<string>([...terms.terms, PLACEHOLDER]);
  for (const rewrite of plan.rewrites) {
    literalSet.add(rewrite.literal);
    literalSet.add(rewrite.replacement);
  }
  for (const row of records.rows) {
    if (answers.rows[row.key] === 'disconnect') literalSet.add(row.literal);
  }
  for (const token of [...removedUnconditional, ...removedConditional]) literalSet.add(token);
  const isListedLine = (line: string): boolean => [...literalSet].some((lit) => lit !== '' && line.includes(lit));
  const mediaPaths = new Set(plan.downloads.map((dl) => dl.pathname.replace(/^\//, '')));
  const originalDist = path.join(d.buildOriginal, 'dist');
  const cleanDist = path.join(d.buildClean, 'dist');
  const distDiffs = fs.existsSync(originalDist) && fs.existsSync(cleanDist)
    ? compareDists(originalDist, cleanDist, isListedLine, mediaPaths)
    : [];
  for (const diff of distDiffs) {
    if (diff.listed) changeList.push('dist ' + diff.path + ' (' + diff.reason + ')');
    else unlisted.push({ path: diff.path, source: 'dist compare' });
  }

  const zipList = walkFiles(d.work);

  printReview({
    residue,
    unlisted,
    newFindings: newFindings.map((f) => ({ detail: f.detail })),
    keptSources,
    agentEdits,
    changeList,
    rows: rowsWithActions,
    zipList,
  }, out);

  const review: ReviewState = {
    site: answers.site,
    includeDist: answers.includeDist,
    changeList,
    compareListed: distDiffs.filter((diff) => diff.listed).map((diff) => diff.path + ' (' + diff.reason + ')'),
    newFindings: newFindings.map((f) => f.detail),
    keptSources,
    terms: terms.terms,
    basenameTerms: [...terms.basenameTerms],
    namedFiles: [...namedFiles],
    unlistedDist: distDiffs.filter((diff) => !diff.listed).map((diff) => diff.path),
  };
  writeJson(reviewPath(runDir), review);
};

const writePackage = (cli: Cli): void => {
  const runDir = runRoot(cli.repo);
  const meta = loadMeta(runDir);
  const d = dirs(runDir);
  if (!fs.existsSync(reviewPath(runDir))) fail('no apply review found; run apply first');
  const review = readJson<ReviewState>(reviewPath(runDir));
  if (!fs.existsSync(d.work) || !fs.existsSync(d.base)) fail('incomplete run state; run preview and apply first');

  // Recompute residue and unlisted differences against current work/ (D13:
  // write records the state it packages).
  const terms: ScanTerms = {
    terms: review.terms,
    basenameTerms: new Set(review.basenameTerms),
    cspCandidates: [],
    mediaOrigins: [],
  };
  const residue = scanTree(d.work, terms);
  const named = new Set(review.namedFiles);
  const unlisted = diffTrees(d.base, d.work)
    .filter((diff) => !named.has(diff.path))
    .map((diff) => diff.path + ' (work vs base)');
  unlisted.push(...review.unlistedDist.map((line) => line + ' (dist compare)'));

  const pkgDir = createPackageDir(packageRoot(cli.repo), meta.commit, utcStamp());
  zipTree(d.work, path.join(pkgDir, 'source.zip'));
  const distZipHits: string[] = [];
  if (review.includeDist) {
    const distDir = path.join(d.buildClean, 'dist');
    if (fs.existsSync(distDir)) {
      zipTree(distDir, path.join(pkgDir, 'dist.zip'));
      for (const hit of scanTree(distDir, terms)) distZipHits.push('hit ' + hit.file + ': ' + hit.term);
    }
  }
  const report = renderReport({
    commit: meta.commit,
    project: meta.project,
    site: review.site,
    changeList: review.changeList,
    droppedFiles: meta.droppedFiles.concat(meta.envFiles.map((rel) => rel + ' (env)')),
    symlinks: meta.symlinks,
    compareListed: review.compareListed,
    residue: residue.map((hit) => 'hit ' + hit.file + ': ' + hit.term),
    unlisted,
    newFindings: review.newFindings,
    distZipHits,
  });
  fs.writeFileSync(path.join(pkgDir, 'export-report.md'), report);
  out('package ' + pkgDir);
};

const main = async (): Promise<void> => {
  const cli = parseCli(process.argv.slice(2));
  if (cli.mode === 'preview') await preview(cli);
  else if (cli.mode === 'apply') await apply(cli);
  else writePackage(cli);
};

await main();
