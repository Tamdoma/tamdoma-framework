/**
 * SKILL REGISTRY
 *
 * Catalog-only skill discovery for the framework. This module scans the
 * filesystem, loads SKILL frontmatter, and exposes contract/library helpers.
 * It intentionally does not perform semantic matching or suggestion scoring.
 */

import * as fs from 'fs';
import * as path from 'path';
import { extractFrontmatter, isFrontmatterError } from './frontmatter-utils';
import { emit } from './hook-logger';
import { repoRoot, resolveInClaude, strictRepoRelativePath } from './paths';
import type { Frontmatter } from '../types';
import type { InputManifest, ProducesEntry, SkillContract, SkillOutputType } from '../types/contracts';

export type SkillArgumentKind = 'positional' | 'handoff';

export interface DocsEntry {
  library: string;
  query: string;
  version_source: string;
  source_url?: string;
  subject?: string;
}

export interface BatchReads {
  create: string[];
  review: string[];
  repair: string[];
}

export interface SkillInfo {
  name: string;
  category: string;
  outputType: SkillOutputType | null;
  argumentKind: SkillArgumentKind | null;
  aliases: string[];
  workspace: string | null;
  outputScope?: 'shared';
  inputs: InputManifest | null;
  produces: ProducesEntry[] | null;
  routes: Record<string, string[]> | null;
  docs: DocsEntry[] | null;
  batch: boolean;
  batchReads: BatchReads | null;
  unitExecution?: unknown;
  parallel_max?: number;
  agent: string;
  path: string;
  resolvedFromAlias?: string;
}

interface SkillRegistryData {
  skills: SkillInfo[];
  agentSkillMap: Record<string, string[]>;
  aliasMap: Record<string, string>;
  nameMap: Record<string, SkillInfo>;
  lastUpdated: number;
}

export interface LibraryInfo {
  path: string;
  digest: string | null;
  content?: string | null;
}

export type SkillContextLoadingMode = 'conditional';

export interface SkillContextLoadingContract {
  mode: SkillContextLoadingMode | null;
  libraries: LibraryInfo[];
  always: string[];
  full: string[] | null;
  subroutines: Record<string, string[]>;
}

interface SelfTestResults {
  passed: number;
  failed: number;
  details: Array<{ test: string; status: string; info: string }>;
}

const SKILL_NAME_PATTERN = /^(admin|arch|cast|design|dev|meta|test|write)-[a-z0-9-]+$/;
export const PREFIX_TO_CATEGORY: Record<string, string> = {
  admin: 'administration',
  arch: 'architecture',
  cast: 'broadcasting',
  design: 'design',
  dev: 'development',
  meta: 'meta',
  test: 'testing',
  write: 'writing'
};

let cachedRegistry: SkillRegistryData | null = null;
let lastScanTime = 0;
// One engine run can hit getSkillByName() from normalize and context-embed.
// This short TTL avoids three directory scans within the same invocation without creating long-lived staleness.
const CACHE_TTL_MS = 5000;

export function isValidSkillName(name: string): boolean {
  return SKILL_NAME_PATTERN.test(name);
}

// Catalog SKILL.md files live at the one registration depth
// .claude/skills/<dir>/SKILL.md; skill body directories are never entered.
// Follows directory links (run-fixtures' scratch .claude/skills links each
// skill dir) and keeps readdir order so first registration still wins.
export function findSkillFiles(dir: string, files: string[] = []): string[] {
  if (!fs.existsSync(dir)) return files;

  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (!entry.isDirectory() && !(entry.isSymbolicLink() && fs.statSync(fullPath).isDirectory())) continue;
    if (entry.name === '_template' || !isValidSkillName(entry.name)) continue;

    const skillFile = path.join(fullPath, 'SKILL.md');
    if (fs.existsSync(skillFile)) {
      files.push(skillFile);
    }
  }

  return files;
}

function extractCategory(filePath: string): string {
  const match = filePath.match(/\.claude[/\\]skills[/\\]((?:admin|arch|cast|design|dev|meta|test|write)-[a-z0-9-]+)[/\\]/);
  if (!match) return 'uncategorized';
  const prefix = match[1].match(/^(admin|arch|cast|design|dev|meta|test|write)-/)?.[1];
  return prefix ? PREFIX_TO_CATEGORY[prefix] || prefix : 'uncategorized';
}

function extractNameFallback(content: string): string | null {
  const match = content.match(/^name:\s*(.+)$/m);
  return match ? match[1].trim().replace(/^["']|["']$/g, '') : null;
}

function parseSkillFilePath(filePath: string): string | null {
  const registryPath = strictRepoRelativePath(filePath);
  if (!registryPath.ok) {
    emit('WARN', 'registry-path-outside-root', 'Skipped skill registry entry outside repository root.', {
      path: filePath,
      repo_root: registryPath.normalizedRoot,
      computed: registryPath.normalizedInput
    });
    return null;
  }

  return registryPath.relativePath;
}

function parseSkillOutputType(value: unknown): SkillOutputType | null {
  return value === 'artifact' || value === 'log' ? value : null;
}

function parseArgumentKind(value: unknown): SkillArgumentKind | null {
  return value === 'positional' || value === 'handoff' ? value : null;
}

function parseAliases(value: unknown): string[] {
  return Array.isArray(value) ? value as string[] : [];
}

function parseWorkspace(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

function parseOutputScope(value: unknown): 'shared' | undefined {
  return value === 'shared' ? value : undefined;
}

function parseInputs(value: unknown): InputManifest | null {
  return value && typeof value === 'object' ? value as InputManifest : null;
}

function parseProduces(value: unknown): ProducesEntry[] | null {
  return Array.isArray(value) ? value as ProducesEntry[] : null;
}

function parseRoutes(value: unknown): Record<string, string[]> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const routes: Record<string, string[]> = {};
  for (const [name, entries] of Object.entries(value as Record<string, unknown>)) {
    if (Array.isArray(entries) && entries.every((entry) => typeof entry === 'string')) {
      routes[name] = entries as string[];
    }
  }
  return Object.keys(routes).length > 0 ? routes : null;
}

function parseParallelMax(value: unknown): number | undefined {
  return typeof value === 'number' ? value : undefined;
}

function parseUnitExecution(value: unknown): unknown {
  return value || null;
}

function parseDocs(value: unknown): DocsEntry[] | null {
  if (value === undefined) return null;
  if (!Array.isArray(value)) return null;
  const docs: DocsEntry[] = [];
  for (const entry of value) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
    const candidate = entry as Record<string, unknown>;
    const library = candidate.library;
    const query = candidate.query;
    const versionSource = candidate.version_source;
    if (typeof library !== 'string' || library.length === 0) continue;
    if (typeof query !== 'string' || query.length === 0) continue;
    if (typeof versionSource !== 'string' || !/^(installed|file|literal):.+$/.test(versionSource)) continue;
    const docsEntry: DocsEntry = { library, query, version_source: versionSource };
    if (typeof candidate.source_url === 'string') docsEntry.source_url = candidate.source_url;
    if (typeof candidate.subject === 'string') docsEntry.subject = candidate.subject;
    docs.push(docsEntry);
  }
  return docs.length > 0 ? docs : null;
}

function parseBatchReads(value: unknown): BatchReads | null | 'invalid' {
  if (value === undefined) return null;
  if (!value || typeof value !== 'object' || Array.isArray(value)) return 'invalid';
  const reads = value as Record<string, unknown>;
  const batchReads: BatchReads = { create: [], review: [], repair: [] };
  for (const mode of ['create', 'review', 'repair'] as const) {
    const list = reads[mode];
    if (list === undefined) continue;
    if (!Array.isArray(list) || !list.every((entry) => typeof entry === 'string')) return 'invalid';
    batchReads[mode] = list as string[];
  }
  return batchReads;
}

function skillInfoFromFrontmatter(
  filePath: string,
  registryPath: string,
  fm: Frontmatter
): SkillInfo | null {
  const argumentKind = parseArgumentKind(fm['argument-kind']);
  const docs = parseDocs(fm.docs);
  if (fm.docs !== undefined && (docs === null || (Array.isArray(fm.docs) && docs.length !== (fm.docs as unknown[]).length))) emit('WARN', 'registry-docs-invalid', 'Skill has malformed docs frontmatter entries.', { path: registryPath });
  const batch = fm.batch;
  const batchReads = batch && typeof batch === 'object' && !Array.isArray(batch)
    ? parseBatchReads((batch as Record<string, unknown>).reads)
    : null;
  if (batchReads === 'invalid') {
    emit('WARN', 'registry-batch-reads-invalid', 'Skill has invalid batch.reads frontmatter.', { path: registryPath, value: (batch as Record<string, unknown>).reads ?? null });
    return null;
  }
  return {
    name: fm.name as string,
    category: extractCategory(filePath),
    outputType: parseSkillOutputType(fm['output-type']),
    argumentKind,
    aliases: parseAliases(fm.aliases),
    workspace: parseWorkspace(fm.workspace),
    outputScope: parseOutputScope(fm.output_scope),
    inputs: parseInputs(fm.inputs),
    produces: parseProduces(fm.produces),
    routes: parseRoutes(fm.routes),
    docs,
    batch: fm.batch !== undefined,
    batchReads,
    unitExecution: parseUnitExecution(fm.unit_execution),
    parallel_max: parseParallelMax(fm.parallel_max),
    agent: 'orchestrator',
    path: registryPath
  };
}

function parseSkillContent(filePath: string, registryPath: string): SkillInfo | null {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    const fm = extractFrontmatter(content);

    if (isFrontmatterError(fm)) {
      const fallbackName = extractNameFallback(content);
      if (!fallbackName) return null;
      console.warn(`[skill-registry] YAML parse error in ${filePath}, using fallback. Error: ${fm._error}`);
      return {
        name: fallbackName,
        category: extractCategory(filePath),
        outputType: null,
        argumentKind: null,
        aliases: [],
        workspace: null,
        inputs: null,
        produces: null,
        routes: null,
        docs: null,
        batch: false,
        batchReads: null,
        agent: 'orchestrator',
        path: registryPath
      };
    }

    if (!fm || typeof fm.name !== 'string' || fm.name.trim() === '') {
      return null;
    }

    return skillInfoFromFrontmatter(filePath, registryPath, fm);
  } catch {
    return null;
  }
}

function parseSkillFile(filePath: string): SkillInfo | null {
  const registryPath = parseSkillFilePath(filePath);
  return registryPath === null ? null : parseSkillContent(filePath, registryPath);
}

export function buildSkillRegistry(): SkillRegistryData {
  const skillsDir = resolveInClaude('skills');
  const skillFiles = findSkillFiles(skillsDir);
  const skills: SkillInfo[] = [];
  const agentSkillMap: Record<string, string[]> = {};
  const aliasMap: Record<string, string> = {};
  const nameMap: Record<string, SkillInfo> = Object.create(null);

  for (const filePath of skillFiles) {
    const skill = parseSkillFile(filePath);
    if (!skill) continue;

    skills.push(skill);
    if (!nameMap[skill.name]) nameMap[skill.name] = skill;
    for (const alias of skill.aliases) {
      aliasMap[alias] = skill.name;
    }

    if (!agentSkillMap[skill.agent]) {
      agentSkillMap[skill.agent] = [];
    }
    agentSkillMap[skill.agent].push(skill.name);
  }

  return {
    skills,
    agentSkillMap,
    aliasMap,
    nameMap,
    lastUpdated: Date.now()
  };
}

export function getSkillRegistry(): SkillRegistryData {
  const now = Date.now();
  if (cachedRegistry && (now - lastScanTime) < CACHE_TTL_MS) {
    return cachedRegistry;
  }

  cachedRegistry = buildSkillRegistry();
  lastScanTime = now;
  return cachedRegistry;
}

export function invalidateCache(): void {
  cachedRegistry = null;
  lastScanTime = 0;
}

export function getSkillByName(name: string): SkillInfo | null {
  const registry = getSkillRegistry();
  const direct = registry.nameMap[name];
  if (direct) return direct;

  const canonicalName = registry.aliasMap[name];
  if (!canonicalName) return null;
  const aliased = registry.skills.find(skill => skill.name === canonicalName);
  return aliased ? { ...aliased, resolvedFromAlias: name } : null;
}

// The log basename is the same for every producer: UTC date + handoff id
// lowercased, non-alphanumeric runs collapsed to single hyphens.
export function logBasename(id: string): string {
  return new Date().toISOString().slice(0, 10) + '-' + id.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.md';
}

// The one canonical outputs.log_path builder. The logs lane segment uses the
// registry skill.name so aliases can never drift from the registry name.
// null when the skill carries no registered log contract.
export function skillLogPath(skillName: string, workspace: string | null, handoffId: string): string | null {
  const skill = getSkillByName(skillName);
  if (!skill || skill.category === 'uncategorized' || skill.outputType === null) return null;
  const basename = logBasename(handoffId);
  return workspace === null
    ? `/.spec/${skill.category}/logs/${skill.name}/${basename}`
    : `/.spec/workspaces/${workspace}/logs/${skill.category}/${skill.name}/${basename}`;
}

export function getSkillByExactName(name: string): SkillInfo | null {
  return getSkillRegistry().skills.find(skill => skill.name === name) || null;
}

export function resolveSkillAlias(name: string): string {
  const registry = getSkillRegistry();
  return registry.aliasMap[name] || name;
}

export function hasSkillPath(taskPrompt: string): boolean {
  return /skills.*?SKILL\.md/i.test(taskPrompt) || /Skills to use:/i.test(taskPrompt);
}

export function getSkillInputs(skillName: string): InputManifest | null {
  return getSkillByName(skillName)?.inputs || null;
}

export function getSkillContract(skillName: string): SkillContract | null {
  const skill = getSkillByName(skillName);
  if (!skill) return null;

  return {
    name: skill.name,
    category: skill.category,
    outputType: skill.outputType,
    inputs: skill.inputs,
    produces: skill.produces,
    workspace: skill.workspace,
    libraries: null
  };
}

function readSkillFrontmatter(skillName: string): { frontmatter: Frontmatter; skillPath: string } | null {
  const skill = getSkillByName(skillName);
  if (!skill?.path) return null;

  const fullSkillPath = path.join(repoRoot(), skill.path);
  let skillContent: string;
  try {
    skillContent = fs.readFileSync(fullSkillPath, 'utf8');
  } catch {
    return null;
  }

  const fm = extractFrontmatter(skillContent);
  if (!fm || isFrontmatterError(fm)) return null;

  return { frontmatter: fm, skillPath: fullSkillPath };
}

interface RequiredLibraryFrontmatter {
  path: string;
  digest?: string;
}

function readRequiredLibraries(fm: Frontmatter): RequiredLibraryFrontmatter[] {
  const libraries = fm.libraries as { required?: unknown } | undefined;
  return Array.isArray(libraries?.required)
    ? libraries.required.filter((lib): lib is RequiredLibraryFrontmatter => {
      return typeof lib === 'object'
        && lib !== null
        && typeof (lib as RequiredLibraryFrontmatter).path === 'string';
    })
    : [];
}

function readLibrarySet(value: unknown): string[] {
  if (!value || typeof value !== 'object') return [];
  const libraries = (value as { libraries?: unknown }).libraries;
  return Array.isArray(libraries)
    ? libraries.filter((library): library is string => typeof library === 'string')
    : [];
}

export interface SkillWorkerContract {
  commands: string[];
  write_keys: string[];
}

function parseStringArray(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null;
  return value.every((entry) => typeof entry === 'string') ? value as string[] : null;
}

// The worker_contract a fork skill's SKILL.md declares, or null when the key
// is absent, malformed, the skill is not a fork skill, or the file is
// unreadable: malformed means undeclared, never a hook crash.
export function getSkillWorkerContract(skillName: string): SkillWorkerContract | null {
  const skillFrontmatter = readSkillFrontmatter(skillName);
  if (!skillFrontmatter || skillFrontmatter.frontmatter.context !== 'fork') return null;
  const contract: unknown = skillFrontmatter.frontmatter.worker_contract;
  if (contract === undefined || contract === null) return null;
  if (typeof contract !== 'object' || Array.isArray(contract)) return null;
  const record = contract as Record<string, unknown>;
  const commands = parseStringArray(record.commands);
  const writeKeys = parseStringArray(record.write_keys);
  if (commands === null || writeKeys === null) return null;
  return { commands, write_keys: writeKeys };
}

// Only a fork skill runs under its own model/effort; an effort on an inline
// skill is ignored, so it yields no pin.
export function getSkillEffortPin(skillName: string): { model: string; effort: string } | null {
  const skillFrontmatter = readSkillFrontmatter(skillName);
  if (!skillFrontmatter || skillFrontmatter.frontmatter.context !== 'fork') return null;
  const model = skillFrontmatter.frontmatter.model;
  const effort = skillFrontmatter.frontmatter.effort;
  if (typeof model !== 'string' || model === '' || typeof effort !== 'string' || effort === '') {
    return null;
  }
  return { model, effort };
}

// Unreadable frontmatter is not inline, so the effort guard still refuses it.
export function isInlineSkill(skillName: string): boolean {
  const skillFrontmatter = readSkillFrontmatter(skillName);
  return skillFrontmatter !== null && skillFrontmatter.frontmatter.context !== 'fork';
}

function readToolList(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((tool): tool is string => typeof tool === 'string');
  if (typeof value === 'string') return value.split(',').map((tool) => tool.trim()).filter((tool) => tool !== '');
  return [];
}

// The union of `tools:` and `allowed-tools:`; null when the frontmatter is unreadable.
export function getSkillDeclaredTools(skillName: string): string[] | null {
  const skillFrontmatter = readSkillFrontmatter(skillName);
  if (!skillFrontmatter) return null;
  const fm = skillFrontmatter.frontmatter;
  return [...new Set([...readToolList(fm.tools), ...readToolList(fm['allowed-tools'])])];
}

export function getSkillContextLoadingContract(skillName: string): SkillContextLoadingContract | null {
  const skillFrontmatter = readSkillFrontmatter(skillName);
  if (!skillFrontmatter) return null;

  const libraries: LibraryInfo[] = readRequiredLibraries(skillFrontmatter.frontmatter).map(lib => ({
    path: lib.path,
    digest: lib.digest || null
  }));
  if (libraries.length === 0) return null;

  const contextLoading = skillFrontmatter.frontmatter.context_loading as {
    mode?: unknown;
    always?: unknown;
    targets?: {
      full?: unknown;
      subroutines?: Record<string, unknown>;
    };
  } | undefined;
  const mode = contextLoading?.mode === 'conditional' ? contextLoading.mode : null;
  const subroutines = Object.fromEntries(
    Object.entries(contextLoading?.targets?.subroutines || {})
      .map(([target, loadSet]) => [target, readLibrarySet(loadSet)])
  );

  return {
    mode,
    libraries,
    always: readLibrarySet(contextLoading?.always),
    full: contextLoading?.targets && Object.prototype.hasOwnProperty.call(contextLoading.targets, 'full')
      ? readLibrarySet(contextLoading.targets.full)
      : null,
    subroutines
  };
}

function runSelfTest(): SelfTestResults {
  const results: SelfTestResults = { passed: 0, failed: 0, details: [] };

  try {
    invalidateCache();
    const registry = getSkillRegistry();
    if (registry.skills.length > 0) {
      results.passed++;
      results.details.push({ test: 'registry_builds', status: 'PASS', info: `${registry.skills.length} skills discovered` });
    } else {
      results.failed++;
      results.details.push({ test: 'registry_builds', status: 'FAIL', info: 'No skills found' });
    }
  } catch (e) {
    results.failed++;
    results.details.push({ test: 'registry_builds', status: 'FAIL', info: (e as Error).message });
  }

  try {
    const registry = getSkillRegistry();
    const skillWithManifest = registry.skills.find(skill => skill.inputs !== null);
    results.passed++;
    results.details.push({ test: 'manifest_loading', status: 'PASS', info: skillWithManifest ? `${skillWithManifest.name} manifest loaded` : 'No manifests present' });
  } catch (e) {
    results.failed++;
    results.details.push({ test: 'manifest_loading', status: 'FAIL', info: (e as Error).message });
  }

  try {
    const registry = getSkillRegistry();
    const missing = registry.skills.filter(skill => skill.argumentKind === null);
    if (missing.length === 0) {
      results.passed++;
      results.details.push({ test: 'argument_kind_coverage', status: 'PASS', info: `${registry.skills.length} skills declare argument-kind` });
    } else {
      results.failed++;
      results.details.push({ test: 'argument_kind_coverage', status: 'FAIL', info: `${missing.length} skills missing argument-kind: ${missing.map(s => s.name).join(', ')}` });
    }
  } catch (e) {
    results.failed++;
    results.details.push({ test: 'argument_kind_coverage', status: 'FAIL', info: (e as Error).message });
  }

  try {
    const inputs = getSkillInputs('test-nonexistent-skill');
    if (inputs === null) {
      results.passed++;
      results.details.push({ test: 'unknown_skill_returns_null', status: 'PASS', info: 'Unknown skill returns null' });
    } else {
      results.failed++;
      results.details.push({ test: 'unknown_skill_returns_null', status: 'FAIL', info: 'Unknown skill did not return null' });
    }
  } catch (e) {
    results.failed++;
    results.details.push({ test: 'unknown_skill_returns_null', status: 'FAIL', info: (e as Error).message });
  }

  return results;
}

if (require.main === module) {
  const args = process.argv.slice(2);

  if (args[0] === 'manifest' && args[1]) {
    const skill = getSkillByName(args[1]);
    if (!skill) {
      console.error(`Error: Skill '${args[1]}' not found`);
      process.exit(1);
    }
    console.log(JSON.stringify({
      name: skill.name,
      path: skill.path,
      workspace: skill.workspace,
      outputScope: skill.outputScope,
      inputs: skill.inputs,
      produces: skill.produces
    }, null, 2));
    process.exit(0);
  }

  if (args[0] === 'selftest') {
    console.log('Running skill-registry self-test...\n');
    const results = runSelfTest();
    for (const detail of results.details) {
      const icon = detail.status === 'PASS' ? '✓' : '✗';
      console.log(`  ${icon} ${detail.test}: ${detail.info}`);
    }
    console.log(`\nResults: ${results.passed} passed, ${results.failed} failed`);
    process.exit(results.failed > 0 ? 1 : 0);
  }

  const registry = getSkillRegistry();
  console.log('Skill Registry');
  console.log('==============\n');
  for (const skill of registry.skills) {
    console.log(`  ${skill.name} (${skill.agent})`);
  }
}
