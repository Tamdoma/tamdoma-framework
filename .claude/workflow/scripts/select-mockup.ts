#!/usr/bin/env bun
/**
 * select-mockup.ts - checked selection writer. The single writer of the
 * selection-record frontmatter fields on the workspace orchestrator/state.md:
 *
 *   selected_artifact_path, selected_artifact_hash, selection_log
 *
 *   select-mockup.ts select <artifact-path>... --words "<verbatim>" [--source planned|operator] [--variants-dir <dir>]
 *   select-mockup.ts import <outside-path> --source-root <dir> --words "<verbatim>" [--variants-dir <dir>]
 *
 * select records the pick inside withProgression so the state.md rewrite is a
 * single locked write; source defaults to planned when the artifact names a
 * _variant-assignments.yaml entry, operator otherwise. Several artifacts keep
 * those planned variants as the candidates: the rest retire and no design is
 * selected.
 *
 * import stages the outside file's local dependency closure (mkdtemp + rename
 * via lib/mockup-import.ts) into <mockups>/imported/<slug>-<hash8>/, then runs
 * the same admit tail with source 'imported'. An unresolved local ref aborts
 * before any state write.
 *
 * Exit 0 after the selection write; exit 1 with a SELECT_MOCKUP_* refusal;
 * exit 2 on usage.
 */

import * as fs from 'fs';
import * as path from 'path';
import { createHash } from 'crypto';
import { load as loadYaml } from 'js-yaml';
import { appendRetiredSignal, signalOriginRetired, withProgression } from '../../hooks/infrastructure/hook-state';
import type { HookStateData, ProgressionOutcome } from '../../hooks/infrastructure/hook-state';
import { withLeaseLock } from '../../hooks/infrastructure/session-lease';
import { activeWorkspace, normalizeRepoRelative, specPath } from '../../hooks/infrastructure/paths';
import { extractFrontmatter, isFrontmatterError, rewriteFrontmatter, splitFrontmatter } from '../../hooks/infrastructure/frontmatter-utils';
import { ImportRefusal, stageImport } from './lib/mockup-import';
import { MockupDependencyError, mockupDependencyFiles } from '../../skills/_shared/scripts/mockup-dependencies';
import { MockupsLayoutError, isFlatMockupsDir } from '../../skills/_shared/scripts/active-set';

const USAGE =
  'usage: select-mockup.ts select <artifact-path>... --words "<verbatim>" [--source planned|operator] [--variants-dir <dir>]\n' +
  '       select-mockup.ts import <outside-path> --source-root <dir> --words "<verbatim>" [--variants-dir <dir>]';

type SelectionSource = 'planned' | 'operator' | 'imported';

interface SelectArgs {
  artifacts: string[];
  words: string | null;
  source: SelectionSource | null;
  variantsDir: string | null;
}

interface ImportArgs {
  outsidePath: string;
  sourceRoot: string | null;
  words: string | null;
  variantsDir: string | null;
}

interface SelectResult {
  status: 'selected' | 'refused';
  paths?: string[];
  hash?: string | null;
  source?: SelectionSource;
  message?: string;
}

function refuse(code: string, detail: string): never {
  process.stderr.write(code + ': ' + detail + '\n');
  process.exit(1);
}

function takeValue(argv: string[], index: number, flag: string): string {
  const value = argv[index + 1];
  if (value === undefined) {
    throw new Error(USAGE + '\n' + flag + ' takes a value');
  }
  return value;
}

function parseSelectArgs(argv: string[]): SelectArgs {
  const artifacts: string[] = [];
  let words: string | null = null;
  let source: SelectionSource | null = null;
  let variantsDir: string | null = null;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--words') {
      words = takeValue(argv, i++, '--words');
    } else if (arg === '--source') {
      const value = takeValue(argv, i++, '--source');
      if (value !== 'planned' && value !== 'operator') {
        throw new Error(USAGE + '\n--source is planned|operator');
      }
      source = value;
    } else if (arg === '--variants-dir') {
      variantsDir = takeValue(argv, i++, '--variants-dir');
    } else if (!arg.startsWith('-')) {
      artifacts.push(arg);
    } else {
      throw new Error(USAGE);
    }
  }
  if (artifacts.length === 0) {
    throw new Error(USAGE);
  }
  return { artifacts, words, source, variantsDir };
}

function parseImportArgs(argv: string[]): ImportArgs {
  let outsidePath: string | null = null;
  let sourceRoot: string | null = null;
  let words: string | null = null;
  let variantsDir: string | null = null;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--source-root') {
      sourceRoot = takeValue(argv, i++, '--source-root');
    } else if (arg === '--words') {
      words = takeValue(argv, i++, '--words');
    } else if (arg === '--variants-dir') {
      variantsDir = takeValue(argv, i++, '--variants-dir');
    } else if (!arg.startsWith('-') && outsidePath === null) {
      outsidePath = arg;
    } else {
      throw new Error(USAGE);
    }
  }
  if (outsidePath === null || sourceRoot === null) {
    throw new Error(USAGE);
  }
  return { outsidePath, sourceRoot, words, variantsDir };
}

function resolveVariantsDir(given: string | null): string {
  if (given !== null) {
    const resolved = path.resolve(given);
    if (!fs.existsSync(resolved) || !fs.statSync(resolved).isDirectory()) {
      refuse('SELECT_MOCKUP_VARIANTS_DIR', '--variants-dir is not a directory: ' + given);
    }
    return resolved;
  }
  const derived = specPath('deliverables', 'design', 'mockups');
  if (!fs.existsSync(derived) || !fs.statSync(derived).isDirectory()) {
    refuse('SELECT_MOCKUP_VARIANTS_DIR', 'no derivable mockups dir at ' + derived + '; pass --variants-dir');
  }
  return derived;
}

function isUnder(target: string, dir: string): boolean {
  return target === dir || target.startsWith(dir + path.sep);
}

/**
 * Declared-plan lookup for a mockups artifact: the in-dir
 * _variant-assignments.yaml when present, else the workspace-derived
 * unit-specs copy for a mockups/<project> artifact dir.
 */
function findPlanFile(artifactAbs: string, variantsDir: string): { path: string; variantsDir: string } | undefined {
  const workspace: string | null = activeWorkspace();
  const mockupsRoot: string = specPath('deliverables', 'design', 'mockups');
  const directories: string[] = [variantsDir, path.dirname(artifactAbs)];
  const candidates: Array<{ path: string; variantsDir: string }> = directories.flatMap((directory) => {
    const plans: Array<{ path: string; variantsDir: string }> = [
      { path: path.join(directory, '_variant-assignments.yaml'), variantsDir: directory }
    ];
    const relToMockups: string = path.relative(mockupsRoot, directory);
    const depth: number = relToMockups === '' ? 0 : relToMockups.split(path.sep).length;
    if (workspace !== null && relToMockups !== '..' && !relToMockups.startsWith('..' + path.sep) && depth === 1) {
      plans.push({ path: specPath('context', 'design', relToMockups, 'unit-specs', '_variant-assignments.yaml'), variantsDir: directory });
    }
    return plans;
  });
  const found: { path: string; variantsDir: string } | undefined = candidates.find((candidate) => fs.existsSync(candidate.path));
  if (found === undefined && isFlatMockupsDir(path.dirname(artifactAbs))) {
    throw new MockupsLayoutError(path.dirname(artifactAbs));
  }
  return found;
}

function parsePlanVariantPaths(planPath: string): string[] {
  let parsed: unknown;
  try {
    parsed = loadYaml(fs.readFileSync(planPath, 'utf8'));
  } catch (error) {
    refuse('SELECT_MOCKUP_PLAN_INVALID', planPath + ': ' + (error instanceof Error ? error.message : String(error)));
  }
  const variants = parsed !== null && typeof parsed === 'object'
    ? (parsed as Record<string, unknown>).variants
    : undefined;
  if (!Array.isArray(variants)) {
    return [];
  }
  return variants
    .map((variant) => (variant !== null && typeof variant === 'object'
      ? (variant as Record<string, unknown>).path
      : undefined))
    .filter((value): value is string => typeof value === 'string' && value !== '');
}

/**
 * True when the artifact names an entry of the declared plan. The plan file
 * is the in-dir _variant-assignments.yaml when present, else the
 * workspace-derived unit-specs copy for a mockups/<project> artifact dir.
 * variant path values are relative names resolved against the mockups dir,
 * so basename equality is the naming test.
 */
function artifactNamesPlanEntry(artifactAbs: string, variantsDir: string): boolean {
  const plan = findPlanFile(artifactAbs, variantsDir);
  if (plan === undefined) {
    return false;
  }
  const names = parsePlanVariantPaths(plan.path);
  const artifactRel = path.relative(plan.variantsDir, artifactAbs).split(path.sep).join('/');
  const artifactBase = path.basename(artifactAbs);
  return names.some((name) => {
    const entry = name.replace(/\\/g, '/').replace(/^\.\//, '').replace(/^\/+/, '');
    return entry === artifactRel || (!entry.includes('/') && entry === artifactBase);
  });
}

/**
 * Repo-relative paths of the declared plan entries the selection retires:
 * every plan entry except the selected artifacts. No plan file means
 * nothing to retire.
 */
function retiredPlanEntries(artifactsAbs: string[], variantsDir: string): string[] {
  const plan = findPlanFile(artifactsAbs[0], variantsDir);
  if (plan === undefined) {
    return [];
  }
  return parsePlanVariantPaths(plan.path)
    .map((name) => path.resolve(plan.variantsDir, name))
    .filter((entryAbs) => !artifactsAbs.includes(entryAbs))
    .map((entryAbs) => normalizeRepoRelative(entryAbs));
}

function renderSelectionLog(rows: Array<Record<string, unknown>>): string {
  return '\n' + rows.map((row) => '  - ' + JSON.stringify(row)).join('\n');
}

function renderRetiredList(rows: Array<{ path: string; retired_at: string }>): string {
  if (rows.length === 0) {
    return '[]';
  }
  return '\n' + rows.map((row) => '  - ' + JSON.stringify(row)).join('\n');
}

// Move pre-existing excluded-only signals into the retired store so state
// reads retired, never blocking, from the selection on. Runs inside the
// same locked write as the retirement record.
function migrateRetiredSignals(state: HookStateData, retiredPaths: Set<string>, retiredAt: string): void {
  if (retiredPaths.size === 0) {
    return;
  }
  for (const [key, gate] of Object.entries(state.pending_verification_gates ?? {})) {
    if (!signalOriginRetired(gate.origin, retiredPaths)) continue;
    appendRetiredSignal(state, {
      kind: 'verification',
      skill: gate.skill,
      reason: 'verification gate failed: ' + gate.gateId,
      origin: gate.origin ?? null,
      retired_at: retiredAt
    });
    delete state.pending_verification_gates![key];
    // The retired finding's checker problems retire with it: excluded work
    // is discarded, so its complaints must not block triage readers, and
    // no acceptance or pass is recorded for them.
    for (const [problemId, problem] of Object.entries(state.triage_problems ?? {})) {
      if (problem.kind === 'checker' && problem.location === `checker:${gate.gateId}:${gate.finding_id}`) {
        delete state.triage_problems![problemId];
        if (state.residue_acceptances) delete state.residue_acceptances[problemId];
      }
    }
  }
  if (state.pending_verification_gates && Object.keys(state.pending_verification_gates).length === 0) {
    delete state.pending_verification_gates;
  }
  if (state.triage_problems && Object.keys(state.triage_problems).length === 0) {
    delete state.triage_problems;
  }
  if (state.residue_acceptances && Object.keys(state.residue_acceptances).length === 0) {
    delete state.residue_acceptances;
  }
  for (const [key, failure] of Object.entries(state.effort_failures ?? {})) {
    if (signalOriginRetired(failure.origin, retiredPaths)) {
      appendRetiredSignal(state, {
        kind: 'effort',
        skill: failure.skill,
        reason: 'effort ' + failure.status + ': ' + failure.record_id,
        origin: failure.origin ?? null,
        retired_at: retiredAt
      });
      delete state.effort_failures![key];
    }
  }
  for (const [key, deferred] of Object.entries(state.deferred_progressions ?? {})) {
    if (signalOriginRetired(deferred.origin, retiredPaths)) {
      appendRetiredSignal(state, {
        kind: 'deferred',
        skill: deferred.skillName,
        reason: 'deferred progression for ' + deferred.skillName,
        origin: deferred.origin ?? null,
        retired_at: retiredAt
      });
      delete state.deferred_progressions![key];
    }
  }
}

function renderField(key: string, renderedValue: string): string {
  if (renderedValue === '') return key + ':';
  return renderedValue.startsWith('\n') ? key + ':' + renderedValue : key + ': ' + renderedValue;
}

/** Replace the value of one top-level frontmatter field, or append it. */
function upsertField(frontmatter: string, key: string, renderedValue: string): string {
  const lines = frontmatter.split('\n');
  const topLevelKey = /^[A-Za-z_][A-Za-z0-9_]*:/;
  const out: string[] = [];
  let replaced = false;
  let skipContinuation = false;
  for (const line of lines) {
    if (!topLevelKey.test(line)) {
      if (!skipContinuation) {
        out.push(line);
      }
      continue;
    }
    skipContinuation = false;
    if (line.startsWith(key + ':')) {
      out.push(renderField(key, renderedValue));
      replaced = true;
      skipContinuation = true;
    } else {
      out.push(line);
    }
  }
  if (!replaced) {
    while (out.length > 0 && out[out.length - 1].trim() === '') {
      out.pop();
    }
    out.push(renderField(key, renderedValue));
  }
  return out.join('\n');
}

function requireWorkspaceState(): string {
  const stateMdPath = specPath('orchestrator', 'state.md');
  if (activeWorkspace() === null || !fs.existsSync(stateMdPath)) {
    refuse('SELECT_MOCKUP_NO_WORKSPACE', 'no workspace runtime state at ' + stateMdPath);
  }
  return stateMdPath;
}

/**
 * Shared admit tail: append one selection_log row, record the retired designs,
 * and write the selection fields inside the locked withProgression write. One
 * artifact is the selection and is hashed; several leave no design selected.
 */
function admitSelected(artifactsAbs: string[], words: string, source: SelectionSource, variantsDir: string): SelectResult {
  const [only, ...others] = artifactsAbs;
  const picked = others.length === 0
    ? { path: normalizeRepoRelative(only), hash: createHash('sha256').update(fs.readFileSync(only)).digest('hex') }
    : { path: null, hash: null };
  const stateMdPath = requireWorkspaceState();
  const row: Record<string, unknown> = { words, date: new Date().toISOString(), source };
  return withLeaseLock(null, () => withProgression<SelectResult>((state, snapshot, content): ProgressionOutcome<SelectResult> => {
    if (splitFrontmatter(content) === null) {
      return {
        result: { status: 'refused', message: 'SELECT_MOCKUP_NO_WORKSPACE: ' + stateMdPath + ' has no frontmatter' },
        write: null
      };
    }
    const frontmatter = extractFrontmatter(content);
    const prior = frontmatter !== null && !isFrontmatterError(frontmatter) && Array.isArray(frontmatter.selection_log)
      ? frontmatter.selection_log.filter((entry): entry is Record<string, unknown> =>
          entry !== null && typeof entry === 'object' && !Array.isArray(entry))
      : [];
    const rows = [...prior, row];
    const retiredAt = new Date().toISOString();
    const retired = retiredPlanEntries(artifactsAbs, variantsDir)
      .map((entry) => ({ path: entry, retired_at: retiredAt }));
    migrateRetiredSignals(state, new Set(retired.map((row) => normalizeRepoRelative(row.path))), retiredAt);
    return {
      result: { status: 'selected', paths: artifactsAbs.map((artifact) => normalizeRepoRelative(artifact)), hash: picked.hash, source },
      write: (c: string) => {
        const rewritten = rewriteFrontmatter(c, (fm) => {
          let next = upsertField(fm, 'selected_artifact_path', JSON.stringify(picked.path));
          next = upsertField(next, 'selected_artifact_hash', JSON.stringify(picked.hash));
          next = upsertField(next, 'selection_log', renderSelectionLog(rows));
          next = upsertField(next, 'retired_designs', renderRetiredList(retired));
          return next;
        });
        return rewritten ?? c;
      }
    };
  }));
}

function runSelect(args: SelectArgs): SelectResult {
  if (args.words === null || args.words === '') {
    refuse('SELECT_MOCKUP_WORDS_REQUIRED', '--words "<verbatim>" is required');
  }
  const variantsDir = resolveVariantsDir(args.variantsDir);
  const artifactsAbs = args.artifacts.map((artifact) => {
    const artifactAbs = path.isAbsolute(artifact)
      ? path.resolve(artifact)
      : path.resolve(variantsDir, artifact);
    if (!isUnder(artifactAbs, variantsDir)) {
      refuse('SELECT_MOCKUP_ARTIFACT_OUTSIDE', artifact + ' resolves outside the mockups dir ' + variantsDir);
    }
    if (!fs.existsSync(artifactAbs) || !fs.statSync(artifactAbs).isFile()) {
      refuse('SELECT_MOCKUP_ARTIFACT_MISSING', 'artifact not found: ' + artifactAbs);
    }
    mockupDependencyFiles(artifactAbs, variantsDir);
    return artifactAbs;
  });
  const unplanned = artifactsAbs.find((artifactAbs) => !artifactNamesPlanEntry(artifactAbs, variantsDir));
  if (artifactsAbs.length > 1) {
    const plan = findPlanFile(artifactsAbs[0], variantsDir);
    const planned = plan === undefined ? [] : parsePlanVariantPaths(plan.path).map((name) => path.resolve(plan.variantsDir, name));
    const refused = artifactsAbs.find((artifactAbs, index) => !planned.includes(artifactAbs) || artifactsAbs.indexOf(artifactAbs) !== index);
    if (refused !== undefined) {
      refuse('SELECT_MOCKUP_ARTIFACT_UNPLANNED', refused + ' is repeated or not in the variant plan; keep distinct planned variants');
    }
  }
  const source = args.source ?? (unplanned === undefined ? 'planned' : 'operator');
  return admitSelected(artifactsAbs, args.words, source, variantsDir);
}

function runImport(args: ImportArgs): SelectResult {
  if (args.words === null || args.words === '') {
    refuse('SELECT_MOCKUP_WORDS_REQUIRED', '--words "<verbatim>" is required');
  }
  const variantsDir = resolveVariantsDir(args.variantsDir);
  requireWorkspaceState();
  const staged = stageImport(args.outsidePath, args.sourceRoot as string, variantsDir);
  return admitSelected([staged.artifactAbs], args.words, 'imported', variantsDir);
}

function main(): void {
  const argv = process.argv.slice(2);
  const subcommand = argv[0];
  if (subcommand === 'select') {
    let args: SelectArgs;
    try {
      args = parseSelectArgs(argv.slice(1));
    } catch (error) {
      process.stderr.write((error instanceof Error ? error.message : String(error)) + '\n');
      process.exit(2);
    }
    let result: SelectResult;
    try {
      result = runSelect(args);
    } catch (error) {
      if (error instanceof MockupDependencyError) refuse('SELECT_MOCKUP_' + error.code, error.message);
      process.stderr.write('select-mockup: ' + (error instanceof Error ? error.message : String(error)) + '\n');
      process.exit(1);
    }
    if (result.status === 'selected') {
      process.stdout.write(
        'select-mockup: ' + (result.hash === null ? 'kept ' : 'selected ') + result.paths?.join(', ') + ' (sha256 ' + result.hash + ', source ' + result.source + ')\n'
      );
      process.exit(0);
    }
    process.stderr.write('select-mockup: refused: ' + result.message + '\n');
    process.exit(1);
  }
  if (subcommand === 'import') {
    let args: ImportArgs;
    try {
      args = parseImportArgs(argv.slice(1));
    } catch (error) {
      process.stderr.write((error instanceof Error ? error.message : String(error)) + '\n');
      process.exit(2);
    }
    let result: SelectResult;
    try {
      result = runImport(args);
    } catch (error) {
      if (error instanceof ImportRefusal) {
        refuse(error.code, error.message);
      }
      process.stderr.write('select-mockup: ' + (error instanceof Error ? error.message : String(error)) + '\n');
      process.exit(1);
    }
    if (result.status === 'selected') {
      process.stdout.write(
        'select-mockup: selected ' + result.paths?.join(', ') + ' (sha256 ' + result.hash + ', source ' + result.source + ')\n'
      );
      process.exit(0);
    }
    process.stderr.write('select-mockup: refused: ' + result.message + '\n');
    process.exit(1);
  }
  process.stderr.write(USAGE + '\n');
  process.exit(2);
}

if (import.meta.main) {
  main();
}
