import * as fs from 'fs';
import * as path from 'path';
import { getSkillRegistry } from '../infrastructure/skill-registry';
import { extractFrontmatter, isFrontmatterError, normalizeNewlines } from '../infrastructure/frontmatter-utils';
import { claudeDir } from '../infrastructure/paths';
import type { ProducesEntry, SkillOutputType } from '../types/contracts';
import { classifyDeclaredBusinessPath, resolveBusinessRealPath } from './business-write-gate';
import { decideSkillOutputPath } from './validate-orchestrator-work';
import { decideSpecPath } from './validate-spec-path';

export type WriteLaneViolationCode =
  | 'DECLARATION_UNMATERIALIZABLE'
  | 'PATH_ALLOWLIST_REJECTED'
  | 'DIRECT_LOG_CONTRACT_MISSING'
  | 'AUTHORITY_ONLY_DEAD_END';

export type WriteLaneProbeKind = 'declared-output' | 'direct-log' | 'subroutine-output' | 'blueprint-path';

export interface WriteLaneContract {
  name: string;
  category: string;
  outputType: SkillOutputType | null;
  produces: ProducesEntry[] | null;
}

export interface WriteLaneProbe {
  kind: WriteLaneProbeKind;
  path: string;
  contract: WriteLaneContract;
  declaration?: ProducesEntry;
  source?: { file: string; line: number };
  workspace?: string;
  // Materialized folder this sample probes; folder probes share one pass/fail.
  folderOf?: string;
}

export type WriteLaneDecision =
  | { allowed: true }
  | { allowed: false; reason: 'path-rejected' | 'direct-log-missing' | 'authority-only' };

export type WriteLaneEvaluator = (probe: WriteLaneProbe) => WriteLaneDecision;

export interface WriteLaneViolation {
  code: WriteLaneViolationCode;
  skill: string;
  path: string;
  declarationKey?: string;
  label?: 'writer contract' | 'blueprint';
  source?: { file: string; line: number };
}

export interface WriteLaneCheckResult {
  violations: WriteLaneViolation[];
  placeholderRooted: number;
}

const FIXTURE_WORKSPACE = 'fixture-workspace';
const FIXTURE_PROJECT = 'fixture-project';

// Folder mentions (trailing '/') probe a fixed tail set covering the gitkeep,
// manifest, dated-log and browser-run depths; the mention passes when any
// sample file under it is allowed.
const FOLDER_PROBE_TAILS: readonly string[] = [
  '.gitkeep',
  'manifest.yaml',
  'manifest.json',
  '2026-01-01-probe.md',
  'development/dummy/2026-01-01-probe.md'
];

function registeredLogCategories(): ReadonlySet<string> {
  return new Set(getSkillRegistry().skills.map((skill) => skill.category));
}

function isPlaceholderSegment(segment: string): boolean {
  return /^\[[^\]]*\]$|^<[^>]*>$|^\{[^}]*\}$|^\*$/.test(segment);
}

// A path is placeholder-rooted when it has no literal .spec/ segment or its
// first segment under .spec/ is a placeholder: counted once, never probed.
function isPlaceholderRooted(specPath: string): boolean {
  const normalized = specPath.replace(/^\/+/, '');
  const segments = normalized.split('/').filter(Boolean);
  const specIndex = segments.indexOf('.spec');
  if (specIndex === -1) return true;
  const first = segments[specIndex + 1];
  return first === undefined || isPlaceholderSegment(first);
}

function materializeOutputPath(pattern: string): string | null {
  const normalized = pattern.replace(/^\//, '');
  if (!normalized.startsWith('.spec/')) return normalized;
  const materialized = normalized
    .split('[workspace]').join(FIXTURE_WORKSPACE)
    .split('[project]').join(FIXTURE_PROJECT);
  if (/\[[^\]]+\]/.test(materialized)) return null;
  return materialized.endsWith('/')
    ? `${materialized}fixture.md`
    : materialized;
}

// Subroutine and blueprint literals: every placeholder becomes a dummy
// segment except [YYYY-MM-DD], which materializes as a real dated filename.
function materializeLiteralPath(raw: string): string {
  const normalized = raw.replace(/^\/+/, '');
  return normalized
    .replace(/\[YYYY-MM-DD\]/g, '2026-01-01')
    .replace(/\[[^\]]*\]|<[^>]*>|\{[^}]*\}|\*/g, 'dummy');
}

function literalWorkspace(raw: string): string | null {
  const segments = raw.replace(/^\/+/, '').split('/');
  const wsIndex = segments.indexOf('workspaces');
  const value = wsIndex === -1 ? undefined : segments[wsIndex + 1];
  return value !== undefined && !isPlaceholderSegment(value) ? value : null;
}

function violationCode(decision: Exclude<WriteLaneDecision, { allowed: true }>): WriteLaneViolationCode {
  if (decision.reason === 'authority-only') return 'AUTHORITY_ONLY_DEAD_END';
  if (decision.reason === 'direct-log-missing') return 'DIRECT_LOG_CONTRACT_MISSING';
  return 'PATH_ALLOWLIST_REJECTED';
}

function probeLabel(kind: WriteLaneProbeKind): 'writer contract' | 'blueprint' | undefined {
  if (kind === 'subroutine-output') return 'writer contract';
  if (kind === 'blueprint-path') return 'blueprint';
  return undefined;
}

export function checkSkillWriteLanes(
  contracts: WriteLaneContract[],
  laneEvaluator: WriteLaneEvaluator,
  extraProbes: WriteLaneProbe[] = []
): WriteLaneCheckResult {
  let placeholderRooted = 0;
  const violations = contracts.flatMap((contract): WriteLaneViolation[] => {
    const declarationViolations = (contract.produces ?? []).flatMap((declaration): WriteLaneViolation[] => {
      if (!declaration.output_path_pattern) return [];
      if (isPlaceholderRooted(declaration.output_path_pattern)) {
        placeholderRooted += 1;
        return [];
      }
      const path = materializeOutputPath(declaration.output_path_pattern);
      if (path === null) {
        return [{
          code: 'DECLARATION_UNMATERIALIZABLE',
          skill: contract.name,
          path: declaration.output_path_pattern,
          declarationKey: declaration.key
        }];
      }
      const decision = laneEvaluator({ kind: 'declared-output', path, contract, declaration });
      return decision.allowed
        ? []
        : [{
            code: violationCode(decision),
            skill: contract.name,
            path,
            declarationKey: declaration.key
          }];
    });

    if (contract.outputType === null) return declarationViolations;
    const logPath = `.spec/workspaces/${FIXTURE_WORKSPACE}/logs/${contract.category}/${contract.name}/2026-07-15-fixture.md`;
    const logDecision = laneEvaluator({ kind: 'direct-log', path: logPath, contract });
    const logViolations: WriteLaneViolation[] = logDecision.allowed
      ? []
      : [{ code: violationCode(logDecision), skill: contract.name, path: logPath }];
    return [...declarationViolations, ...logViolations];
  });

  const folderGroups = new Map<string, WriteLaneProbe[]>();
  const singleProbes: WriteLaneProbe[] = [];
  for (const probe of extraProbes) {
    if (probe.folderOf === undefined) {
      singleProbes.push(probe);
    } else {
      const key = `${probe.folderOf}
${probe.source?.file ?? ''}
${probe.source?.line ?? 0}`;
      folderGroups.set(key, [...(folderGroups.get(key) ?? []), probe]);
    }
  }

  const singleViolations = singleProbes.flatMap((probe): WriteLaneViolation[] => {
    const decision = laneEvaluator(probe);
    return decision.allowed
      ? []
      : [{
          code: violationCode(decision),
          skill: probe.contract.name,
          path: probe.path,
          label: probeLabel(probe.kind),
          source: probe.source
        }];
  });

  // A folder mention is reachable when at least one sample file under it is;
// a block on every sample produces one violation naming the folder.
  const folderViolations = [...folderGroups.values()].flatMap((group): WriteLaneViolation[] => {
    let firstDecision: Exclude<WriteLaneDecision, { allowed: true }> | null = null;
    for (const probe of group) {
      const decision = laneEvaluator(probe);
      if (decision.allowed) return [];
      firstDecision ??= decision;
    }
    const probe = group[0];
    return [{
      code: violationCode(firstDecision as Exclude<WriteLaneDecision, { allowed: true }>),
      skill: probe.contract.name,
      path: probe.folderOf ?? probe.path,
      label: probeLabel(probe.kind),
      source: probe.source
    }];
  });

  return { violations: [...violations, ...singleViolations, ...folderViolations], placeholderRooted };
}

export function evaluateLiveWriteLaneProbe(probe: WriteLaneProbe): WriteLaneDecision {
  const workspace = probe.workspace ?? FIXTURE_WORKSPACE;
  const categories = registeredLogCategories();
  if (probe.kind === 'declared-output') {
    if (resolveBusinessRealPath(probe.path).status !== 'outside-root') {
      return classifyDeclaredBusinessPath(probe.path, probe.contract.produces) === 'declared'
        ? { allowed: true }
        : { allowed: false, reason: 'path-rejected' };
    }
    if (!probe.path.startsWith('.spec/')) return { allowed: true };
    return decideSpecPath(probe.path, workspace, categories).allowed
      ? { allowed: true }
      : { allowed: false, reason: 'path-rejected' };
  }

  if (probe.kind === 'subroutine-output' || probe.kind === 'blueprint-path') {
    return decideSpecPath(probe.path, workspace, categories).allowed
      ? { allowed: true }
      : { allowed: false, reason: 'path-rejected' };
  }

  if (!decideSpecPath(probe.path, workspace, categories).allowed) {
    return { allowed: false, reason: 'path-rejected' };
  }
  const outputDecision = decideSkillOutputPath(
    probe.path,
    workspace,
    (name) => name === probe.contract.name
      ? { category: probe.contract.category, outputType: probe.contract.outputType }
      : null
  );
  return outputDecision.blocked
    ? { allowed: false, reason: 'direct-log-missing' }
    : { allowed: true };
}

function listMarkdownFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return listMarkdownFiles(full);
    return entry.isFile() && entry.name.endsWith('.md') ? [full] : [];
  });
}

interface LiteralHit {
  file: string;
  line: number;
  raw: string;
}

const TRAILING_MARKDOWN = /["'():;,.]+$/;

// Strip markdown punctuation glommed onto a literal: unbalanced closers and
// trailing delimiters, never a balanced placeholder's closing bracket.
function trimSpecToken(token: string): string {
  let out = token.replace(TRAILING_MARKDOWN, '');
  while (out.endsWith(']') && (out.match(/\]/g)?.length ?? 0) > (out.match(/\[/g)?.length ?? 0)) out = out.slice(0, -1);
  while (out.endsWith('>') && (out.match(/>/g)?.length ?? 0) > (out.match(/</g)?.length ?? 0)) out = out.slice(0, -1);
  return out;
}

function specLiteralsIn(file: string, relFile: string): LiteralHit[] {
  const hits: LiteralHit[] = [];
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  lines.forEach((text, index) => {
    for (const match of text.matchAll(/\.spec\/[^\s`"'(]+/g)) {
      const raw = trimSpecToken(match[0]);
      if (raw !== '.spec/') hits.push({ file: relFile, line: index + 1, raw });
    }
  });
  return hits;
}

// Literal paths become one probe each; folder mentions expand to the fixed
// tail set covering each lane depth. Placeholder-rooted literals are counted.
function literalProbes(
  hits: LiteralHit[],
  kind: 'subroutine-output' | 'blueprint-path',
  contract: WriteLaneContract,
  fallbackWorkspace: string,
  counted: { value: number }
): WriteLaneProbe[] {
  return hits.flatMap((hit) => {
    if (isPlaceholderRooted(hit.raw)) {
      counted.value += 1;
      return [];
    }
    const workspace = literalWorkspace(hit.raw) ?? fallbackWorkspace;
    // The segment under .spec/workspaces/ is the probe's workspace: bind it to
    // the resolved workspace before remaining placeholders become 'dummy'.
    const segments = hit.raw.split('/');
    const wsIndex = segments.indexOf('workspaces');
    if (wsIndex !== -1 && segments[wsIndex + 1] !== undefined && isPlaceholderSegment(segments[wsIndex + 1])) {
      segments[wsIndex + 1] = workspace;
    }
    const materialized = materializeLiteralPath(segments.join('/'));
    const source = { file: hit.file, line: hit.line };
    if (hit.raw.endsWith('/')) {
      return FOLDER_PROBE_TAILS.map((tail): WriteLaneProbe => ({
        kind,
        path: materialized + tail,
        contract,
        source,
        workspace,
        folderOf: materialized
      }));
    }
    return [{ kind, path: materialized, contract, source, workspace }];
  });
}

function collectSubroutineProbes(counted: { value: number }): WriteLaneProbe[] {
  const skillsDir = path.join(claudeDir(), 'skills');
  if (!fs.existsSync(skillsDir)) return [];
  return fs.readdirSync(skillsDir, { withFileTypes: true }).flatMap((entry) => {
    if (!entry.isDirectory()) return [];
    const subroutinesDir = path.join(skillsDir, entry.name, 'subroutines');
    return listMarkdownFiles(subroutinesDir).flatMap((file) => {
      const content = normalizeNewlines(fs.readFileSync(file, 'utf8'));
      const frontmatter = extractFrontmatter(content);
      if (!frontmatter || isFrontmatterError(frontmatter)) return [];
      const outputs = (frontmatter as Record<string, unknown>).outputs_written;
      if (!Array.isArray(outputs)) return [];
      const relFile = path.relative(claudeDir(), file).split(path.sep).join('/');
      const contract: WriteLaneContract = {
        name: entry.name,
        category: '',
        outputType: null,
        produces: null
      };
      const hits = outputs.flatMap((output): LiteralHit[] => {
        const record = output as Record<string, unknown>;
        const raw = record?.path;
        return typeof raw === 'string' && raw !== ''
          ? [{ file: `.claude/${relFile}`, line: content.slice(0, content.indexOf(raw, content.indexOf('\noutputs_written:'))).split('\n').length, raw }]
          : [];
      });
      return literalProbes(hits, 'subroutine-output', contract, FIXTURE_WORKSPACE, counted);
    });
  });
}

function collectBlueprintProbes(counted: { value: number }): WriteLaneProbe[] {
  const workspacesDir = path.join(claudeDir(), 'workspaces');
  if (!fs.existsSync(workspacesDir)) return [];
  return fs.readdirSync(workspacesDir, { withFileTypes: true }).flatMap((entry) => {
    if (!entry.isDirectory()) return [];
    const blueprintsDir = path.join(workspacesDir, entry.name, 'blueprints');
    if (!fs.existsSync(blueprintsDir)) return [];
    return fs.readdirSync(blueprintsDir)
      .filter((name) => name.endsWith('.md'))
      .flatMap((name) => {
        if (name === '_template.md') {
          counted.value += 1;
          return [];
        }
        const file = path.join(blueprintsDir, name);
        const relFile = `.claude/workspaces/${entry.name}/blueprints/${name}`;
        const contract: WriteLaneContract = {
          name: '<blueprint>',
          category: '',
          outputType: null,
          produces: null
        };
        return literalProbes(specLiteralsIn(file, relFile), 'blueprint-path', contract, entry.name, counted);
      });
  });
}

export function scanLiveWriteLaneReachability(): WriteLaneCheckResult {
  const contracts = getSkillRegistry().skills.map((skill): WriteLaneContract => ({
    name: skill.name,
    category: skill.category,
    outputType: skill.outputType,
    produces: skill.produces
  }));
  const counted = { value: 0 };
  const extraProbes = [
    ...collectSubroutineProbes(counted),
    ...collectBlueprintProbes(counted)
  ];
  const result = checkSkillWriteLanes(contracts, evaluateLiveWriteLaneProbe, extraProbes);
  return { violations: result.violations, placeholderRooted: result.placeholderRooted + counted.value };
}
