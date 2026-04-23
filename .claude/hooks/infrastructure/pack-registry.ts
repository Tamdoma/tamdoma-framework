/**
 * BROWSER PACK REGISTRY
 *
 * Catalog-only discovery for browser packs. Scans
 * .claude/browser-packs/<pack-id>/ directories, parses each pack.yaml
 * manifest directly via js-yaml, and exposes list/lookup/validate helpers.
 *
 * Mirrors the shape of skill-registry (scan + parse + lookup), but
 * packs are raw YAML manifests, not markdown frontmatter. There is no
 * semantic matching, alias resolution, or contract extraction here.
 */

import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'js-yaml';
import { repoRoot, normalizePath, resolveInClaude } from './paths';
import {
  CANONICAL_BROWSER_OPS,
  PACK_MANIFEST_BROWSER_OPS,
  PACK_STATUSES,
  coerceInputs,
  coerceOps,
  coerceOutputs,
  DESCRIPTION_MAX_LENGTH,
  PACK_ID_PATTERN,
  SEMVER_PATTERN,
  validateInterceptionManifestFields,
  validatePackInputs,
  validatePackOps,
  validatePackOutputs,
} from './pack-manifest-shared';
import type {
  PackInput,
  PackOp,
  PackOutput,
  PackStatus,
  ValidationError,
  ValidationResult,
} from './pack-manifest-shared';

export {
  CANONICAL_BROWSER_OPS,
  PACK_MANIFEST_BROWSER_OPS,
  DESCRIPTION_MAX_LENGTH,
  PACK_ID_PATTERN,
  PACK_INPUT_NAME_PATTERN,
  PACK_OUTPUT_NAME_PATTERN,
  SEMVER_PATTERN,
  VALID_INPUT_TYPES,
  VALID_OUTPUT_FORMATS,
} from './pack-manifest-shared';
export type {
  CanonicalBrowserOp,
  PackInput,
  PackInputType,
  PackOp,
  PackOutput,
  PackOutputFormat,
  ValidationError,
  ValidationResult,
} from './pack-manifest-shared';

// ============================================================================
// Types
// ============================================================================

export interface PackManifest {
  id: string;
  version: string;
  description: string;
  status: PackStatus;
  inputs: PackInput[];
  ops: PackOp[];
  outputs: PackOutput[];
}

export interface PackInfo {
  id: string;
  version: string;
  description: string;
  status: PackStatus;
  manifest: PackManifest;
  directoryPath: string;
  manifestPath: string;
  docPath: string;
}

export interface PackRegistryData {
  packs: PackInfo[];
  idMap: Record<string, PackInfo>;
  lastUpdated: number;
}

export interface PackDirectoryEntry {
  id: string;
  directoryPath: string;
  manifestPath: string;
  docPath: string;
  manifestExists: boolean;
  docExists: boolean;
}

// ============================================================================
// Constants
// ============================================================================

const CONNECTOR_DOC_PATH = '.claude/skills/_shared/subroutines/connectors/browser-automation.md';
const INVOKE_BROWSER_PACK_DOC_PATH = '.claude/skills/_shared/subroutines/invoke/browser-pack.md';

const CACHE_TTL_MS = 5000;

let cachedRegistry: PackRegistryData | null = null;
let lastScanTime = 0;

// ============================================================================
// Helpers
// ============================================================================

export function isValidPackId(id: string): boolean {
  return PACK_ID_PATTERN.test(id);
}

function packsRoot(): string {
  return resolveInClaude('browser-packs');
}

function normalizeRegistryPath(fullPath: string): string {
  const relativePath = normalizePath(fullPath.replace(repoRoot(), ''));
  return relativePath.startsWith('/') ? relativePath.slice(1) : relativePath;
}

/**
 * Scan the pack root for candidate directories. A candidate is any
 * immediate subdirectory whose name passes isValidPackId. This function
 * does not require pack.yaml or pack.md to exist; it reports presence.
 */
export function listPackDirectories(): PackDirectoryEntry[] {
  const root = packsRoot();
  if (!fs.existsSync(root)) return [];

  const entries: PackDirectoryEntry[] = [];
  for (const dirent of fs.readdirSync(root, { withFileTypes: true })) {
    if (!dirent.isDirectory()) continue;
    if (!isValidPackId(dirent.name)) continue;

    const directoryPath = path.join(root, dirent.name);
    const manifestPath = path.join(directoryPath, 'pack.yaml');
    const docPath = path.join(directoryPath, 'pack.md');

    entries.push({
      id: dirent.name,
      directoryPath: normalizeRegistryPath(directoryPath),
      manifestPath: normalizeRegistryPath(manifestPath),
      docPath: normalizeRegistryPath(docPath),
      manifestExists: fs.existsSync(manifestPath),
      docExists: fs.existsSync(docPath),
    });
  }

  return entries;
}

// ============================================================================
// Manifest parsing
// ============================================================================

function parsePackYaml(manifestPath: string): { data: unknown; error: string | null } {
  try {
    const content = fs.readFileSync(manifestPath, 'utf8');
    const data = yaml.load(content);
    return { data, error: null };
  } catch (e) {
    return { data: null, error: (e as Error).message };
  }
}

function coerceManifest(raw: unknown): PackManifest | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const record = raw as Record<string, unknown>;
  const id = typeof record.id === 'string' ? record.id : null;
  const version = typeof record.version === 'string' ? record.version : null;
  const description = typeof record.description === 'string' ? record.description : null;
  const status = typeof record.status === 'string' ? record.status : 'candidate';
  if (!id || !version || !description) return null;
  if (!PACK_STATUSES.includes(status as PackStatus)) return null;

  const inputs = coerceInputs(record.inputs);
  const ops = coerceOps(record.ops);
  const outputs = coerceOutputs(record.outputs);
  if (inputs === null || ops === null || outputs === null) return null;

  return { id, version, description, status: status as PackStatus, inputs, ops, outputs };
}

// ============================================================================
// Validation
// ============================================================================

/**
 * Validate a parsed YAML document against the pack manifest contract.
 * This does full shape and value validation against the schema rules;
 * the schema YAML at .claude/schemas/browser-pack.schema.yaml is the
 * documentary source of truth for the same rules.
 */
export function validateManifest(raw: unknown, source: string): ValidationResult {
  const errors: ValidationError[] = [];
  const push = (field: string, message: string) => errors.push({ field: `${source}:${field}`, message });

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    push('<root>', 'manifest must be a YAML mapping');
    return { valid: false, errors };
  }

  const record = raw as Record<string, unknown>;

  const id = record.id;
  if (typeof id !== 'string') push('id', 'required string is missing');
  else if (!PACK_ID_PATTERN.test(id)) push('id', `must match pattern ${PACK_ID_PATTERN.source}`);

  const version = record.version;
  if (typeof version !== 'string') push('version', 'required string is missing');
  else if (!SEMVER_PATTERN.test(version)) push('version', `must match semver (${SEMVER_PATTERN.source})`);

  const description = record.description;
  if (typeof description !== 'string') push('description', 'required string is missing');
  else if (description.length > DESCRIPTION_MAX_LENGTH) {
    push('description', `exceeds max length ${DESCRIPTION_MAX_LENGTH} (got ${description.length})`);
  }

  const status = record.status;
  if (status !== undefined) {
    if (typeof status !== 'string') {
      push('status', 'must be a string when present');
    } else if (!PACK_STATUSES.includes(status as PackStatus)) {
      push('status', `must be one of [${PACK_STATUSES.join(', ')}], got "${status}"`);
    }
  }

  validateInterceptionManifestFields(record, source, errors);

  const declaredInputNames =
    Array.isArray(record.inputs)
      ? record.inputs
          .filter((input): input is Record<string, unknown> => typeof input === 'object' && input !== null && !Array.isArray(input))
          .map((input) => input.name)
          .filter((name): name is string => typeof name === 'string')
      : [];

  validatePackInputs(record.inputs, source, 'inputs', errors);
  validatePackOps(record.ops, source, 'ops', errors, declaredInputNames);
  validatePackOutputs(record.outputs, source, 'outputs', errors);

  return { valid: errors.length === 0, errors };
}

/**
 * Validate a pack on disk by id. Returns structured errors tied to the
 * offending field path. Unknown pack id surfaces as a single error.
 */
export function validatePack(id: string): ValidationResult {
  const directoryPath = path.join(packsRoot(), id);
  if (!fs.existsSync(directoryPath) || !fs.statSync(directoryPath).isDirectory()) {
    return { valid: false, errors: [{ field: id, message: `pack directory not found at ${normalizeRegistryPath(directoryPath)}` }] };
  }

  const manifestPath = path.join(directoryPath, 'pack.yaml');
  const docPath = path.join(directoryPath, 'pack.md');
  const errors: ValidationError[] = [];
  const source = normalizeRegistryPath(manifestPath);

  if (!fs.existsSync(docPath)) {
    errors.push({ field: `${normalizeRegistryPath(docPath)}`, message: 'pack.md (prose doc) is required alongside pack.yaml' });
  }

  if (!fs.existsSync(manifestPath)) {
    errors.push({ field: source, message: 'pack.yaml manifest is required' });
    return { valid: false, errors };
  }

  const parsed = parsePackYaml(manifestPath);
  if (parsed.error) {
    errors.push({ field: source, message: `YAML parse error: ${parsed.error}` });
    return { valid: false, errors };
  }

  const result = validateManifest(parsed.data, source);
  errors.push(...result.errors);

  if (result.valid && parsed.data && typeof parsed.data === 'object' && !Array.isArray(parsed.data)) {
    const manifestId = (parsed.data as Record<string, unknown>).id;
    if (typeof manifestId === 'string' && manifestId !== id) {
      errors.push({
        field: `${source}:id`,
        message: `manifest id "${manifestId}" does not match directory name "${id}"`,
      });
    }
  }

  return { valid: errors.length === 0, errors };
}

function parseConnectorDocOps(content: string): string[] {
  const normalized = content.replace(/\r\n/g, '\n');
  const sectionMatch = normalized.match(/^## Canonical Operations\s+([\s\S]*?)^## /m);
  if (!sectionMatch) {
    return [];
  }

  const ops: string[] = [];
  for (const line of sectionMatch[1].split('\n')) {
    const cells = line.split('|').map(cell => cell.trim());
    if (cells.length < 3) continue;
    const match = cells[1].match(/^`([^`]+)`$/);
    if (!match) continue;
    if (ops.includes(match[1])) continue;
    ops.push(match[1]);
  }
  return ops;
}

function lineField(filePath: string, content: string, matcher: RegExp): string {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  for (let index = 0; index < lines.length; index++) {
    if (matcher.test(lines[index])) {
      return `${filePath}:${index + 1}`;
    }
  }
  return `${filePath}:1`;
}

export function checkConnectorDocMatchesAdapter(rootDir: string = repoRoot()): ValidationError[] {
  const fullPath = path.join(rootDir, CONNECTOR_DOC_PATH);
  if (!fs.existsSync(fullPath)) {
    return [{ field: CONNECTOR_DOC_PATH, message: 'connector doc is missing' }];
  }

  const content = fs.readFileSync(fullPath, 'utf8');
  const publishedOps = parseConnectorDocOps(content);
  if (publishedOps.length === 0) {
    return [{
      field: CONNECTOR_DOC_PATH,
      message: 'connector doc is missing a parseable Canonical Operations section',
    }];
  }

  const errors: ValidationError[] = [];
  for (const op of CANONICAL_BROWSER_OPS) {
    if (!publishedOps.includes(op)) {
      errors.push({
        field: CONNECTOR_DOC_PATH,
        message: `connector doc is missing canonical op "${op}"`,
      });
    }
  }

  for (const op of publishedOps) {
    if (!(CANONICAL_BROWSER_OPS as readonly string[]).includes(op)) {
      errors.push({
        field: lineField(CONNECTOR_DOC_PATH, content, new RegExp(`\\|\\s*\`${op}\``)),
        message: `connector doc publishes unknown op "${op}"`,
      });
    }
  }

  return errors;
}

export function checkInvokeBrowserPackDocContract(rootDir: string = repoRoot()): ValidationError[] {
  const fullPath = path.join(rootDir, INVOKE_BROWSER_PACK_DOC_PATH);
  if (!fs.existsSync(fullPath)) {
    return [{ field: INVOKE_BROWSER_PACK_DOC_PATH, message: 'invoke/browser-pack doc is missing' }];
  }

  const content = fs.readFileSync(fullPath, 'utf8');
  const errors: ValidationError[] = [];
  if (!content.includes('.claude/hooks/infrastructure/pack-registry.ts')) {
    errors.push({
      field: INVOKE_BROWSER_PACK_DOC_PATH,
      message: 'invoke/browser-pack doc must reference .claude/hooks/infrastructure/pack-registry.ts',
    });
  }
  if (!content.includes('"event":"pack.candidate"')) {
    errors.push({
      field: INVOKE_BROWSER_PACK_DOC_PATH,
      message: 'invoke/browser-pack doc must publish the pack.candidate logging contract',
    });
  }
  if (!content.includes('"event":"pack.deprecated"')) {
    errors.push({
      field: INVOKE_BROWSER_PACK_DOC_PATH,
      message: 'invoke/browser-pack doc must publish the pack.deprecated logging contract',
    });
  }
  if (!content.includes('BROWSER_CORE_QUIET=1')) {
    errors.push({
      field: INVOKE_BROWSER_PACK_DOC_PATH,
      message: 'invoke/browser-pack doc must note BROWSER_CORE_QUIET parity',
    });
  }

  return errors;
}

// ============================================================================
// Registry build
// ============================================================================

function parsePackEntry(entry: PackDirectoryEntry): PackInfo | null {
  if (!entry.manifestExists || !entry.docExists) return null;
  const fullManifestPath = path.join(repoRoot(), entry.manifestPath);
  const parsed = parsePackYaml(fullManifestPath);
  if (parsed.error || parsed.data == null) return null;
  const validation = validateManifest(parsed.data, entry.manifestPath);
  if (!validation.valid) return null;
  const manifest = coerceManifest(parsed.data);
  if (!manifest) return null;
  if (manifest.id !== entry.id) return null;
  return {
    id: manifest.id,
    version: manifest.version,
    description: manifest.description,
    status: manifest.status,
    manifest,
    directoryPath: entry.directoryPath,
    manifestPath: entry.manifestPath,
    docPath: entry.docPath,
  };
}

export function buildPackRegistry(): PackRegistryData {
  const entries = listPackDirectories();
  const packs: PackInfo[] = [];
  const idMap: Record<string, PackInfo> = {};
  for (const entry of entries) {
    const info = parsePackEntry(entry);
    if (!info) continue;
    if (idMap[info.id]) continue;
    packs.push(info);
    idMap[info.id] = info;
  }
  return {
    packs,
    idMap,
    lastUpdated: Date.now(),
  };
}

export function getPackRegistry(): PackRegistryData {
  const now = Date.now();
  if (cachedRegistry && (now - lastScanTime) < CACHE_TTL_MS) {
    return cachedRegistry;
  }
  cachedRegistry = buildPackRegistry();
  lastScanTime = now;
  return cachedRegistry;
}

export function invalidateCache(): void {
  cachedRegistry = null;
  lastScanTime = 0;
}

export function listPacks(): PackInfo[] {
  return getPackRegistry().packs;
}

export function getPack(id: string): PackInfo | undefined {
  return getPackRegistry().idMap[id];
}

// ============================================================================
// CLI entry
// ============================================================================

if (require.main === module) {
  const args = process.argv.slice(2);

  if (args[0] === 'list') {
    const packs = listPacks();
    if (packs.length === 0) {
      console.log('(no packs discovered)');
    } else {
      for (const pack of packs) {
        console.log(`  ${pack.id}@${pack.version} [${pack.status}] - ${pack.description}`);
      }
    }
    process.exit(0);
  }

  if (args[0] === 'validate' && args[1]) {
    const result = validatePack(args[1]);
    if (result.valid) {
      console.log(`  \u2713 ${args[1]}: valid`);
      process.exit(0);
    }
    console.log(`  \u2717 ${args[1]}: invalid`);
    for (const err of result.errors) {
      console.log(`    - ${err.field}: ${err.message}`);
    }
    process.exit(1);
  }

  if (args[0] === 'validate-all') {
    const entries = listPackDirectories();
    if (entries.length === 0) {
      console.log('(no packs discovered)');
      process.exit(0);
    }
    let failed = 0;
    for (const entry of entries) {
      const result = validatePack(entry.id);
      if (result.valid) {
        console.log(`  \u2713 ${entry.id}`);
      } else {
        failed++;
        console.log(`  \u2717 ${entry.id}`);
        for (const err of result.errors) {
          console.log(`    - ${err.field}: ${err.message}`);
        }
      }
    }
    process.exit(failed > 0 ? 1 : 0);
  }

  console.log('Usage:');
  console.log('  bun pack-registry.ts list');
  console.log('  bun pack-registry.ts validate <pack-id>');
  console.log('  bun pack-registry.ts validate-all');
  process.exit(0);
}
