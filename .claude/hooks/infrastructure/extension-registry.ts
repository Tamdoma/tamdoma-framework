import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'js-yaml';
import { repoRoot } from './paths';

export type ExtensionFieldType = 'array' | 'boolean' | 'enum' | 'object' | 'string';

export interface ExtensionSchemaFieldRules {
  type?: ExtensionFieldType;
  values?: string[];
  pattern?: string;
  max_length?: number;
  min_items?: number;
  required?: boolean;
  reject?: boolean;
  item_fields?: Record<string, ExtensionSchemaFieldRules>;
  items?: ExtensionSchemaFieldRules;
}

export interface ExtensionSchema {
  required_fields?: string[];
  fields?: Record<string, ExtensionSchemaFieldRules>;
}

export interface ExtensionRegistryFinding {
  extension_id: string;
  file: string;
  field: string;
  reason: string;
}

export interface ExtensionPhase {
  name: string;
  skill: string;
  checkpoint: boolean;
  actor?: string;
  scope?: string;
  parallelizable?: boolean;
  'parallel-with'?: string;
  inputs?: Record<string, unknown>;
  route?: string;
  browser_packs?: string[];
  invokes_blueprint?: string;
}

export interface ExtensionContribution {
  target_phase: string;
  inputs?: Record<string, unknown>;
}

export interface ExtensionManifest {
  id: string;
  version: string;
  description: string;
  activation_mode: string;
  nesting: string;
  phases: ExtensionPhase[];
  contributions: ExtensionContribution[];
}

export interface ExtensionDefinition {
  id: string;
  directoryPath: string;
  manifestPath: string;
  docPath: string;
  manifest: ExtensionManifest;
}

export interface ExtensionDirectoryEntry {
  id: string;
  directoryPath: string;
  manifestPath: string;
  docPath: string;
  manifestExists: boolean;
  docExists: boolean;
}

export interface ExtensionRegistryResult {
  extensions: ExtensionDefinition[];
  findings: ExtensionRegistryFinding[];
}

const EXTENSION_ID_PATTERN = /^[a-z][a-z0-9-]*$/;

function extensionRoot(root: string): string {
  return path.join(root, '.claude', 'extensions');
}

function schemaPath(root: string): string {
  return path.join(root, '.claude', 'schemas', 'extension.schema.yaml');
}

function normalizeRegistryPath(root: string, fullPath: string): string {
  return path.relative(root, fullPath).replace(/\\/g, '/');
}

function parseYamlFile(filePath: string): { data: unknown; error: string | null } {
  try {
    return { data: yaml.load(fs.readFileSync(filePath, 'utf8')), error: null };
  } catch (e) {
    return { data: null, error: (e as Error).message };
  }
}

function finding(root: string, extensionId: string, filePath: string, field: string, reason: string): ExtensionRegistryFinding {
  return {
    extension_id: extensionId,
    file: normalizeRegistryPath(root, filePath),
    field,
    reason
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function validateStringRule(
  root: string,
  extensionId: string,
  filePath: string,
  fieldPath: string,
  value: unknown,
  rules: ExtensionSchemaFieldRules
): ExtensionRegistryFinding[] {
  const findings: ExtensionRegistryFinding[] = [];
  if (typeof value !== 'string') {
    findings.push(finding(root, extensionId, filePath, fieldPath, 'required string is missing'));
    return findings;
  }

  if (rules.pattern && !new RegExp(rules.pattern).test(value)) {
    findings.push(finding(root, extensionId, filePath, fieldPath, `must match pattern ${rules.pattern}`));
  }
  if (rules.max_length !== undefined && value.length > rules.max_length) {
    findings.push(finding(root, extensionId, filePath, fieldPath, `exceeds max length ${rules.max_length} (got ${value.length})`));
  }
  return findings;
}

function validateEnumRule(
  root: string,
  extensionId: string,
  filePath: string,
  fieldPath: string,
  value: unknown,
  rules: ExtensionSchemaFieldRules
): ExtensionRegistryFinding[] {
  if (typeof value === 'string' && rules.values?.includes(value)) {
    return [];
  }
  return [finding(root, extensionId, filePath, fieldPath, `must be one of [${(rules.values ?? []).join(', ')}]`)];
}

function validateBooleanRule(
  root: string,
  extensionId: string,
  filePath: string,
  fieldPath: string,
  value: unknown
): ExtensionRegistryFinding[] {
  return typeof value === 'boolean'
    ? []
    : [finding(root, extensionId, filePath, fieldPath, 'must be true or false')];
}

function validateObjectRule(
  root: string,
  extensionId: string,
  filePath: string,
  fieldPath: string,
  value: unknown
): ExtensionRegistryFinding[] {
  return isRecord(value)
    ? []
    : [finding(root, extensionId, filePath, fieldPath, 'must be an object')];
}

function validateArrayItems(
  root: string,
  extensionId: string,
  filePath: string,
  fieldPath: string,
  values: unknown[],
  rules: ExtensionSchemaFieldRules
): ExtensionRegistryFinding[] {
  const findings: ExtensionRegistryFinding[] = [];
  if (rules.items) {
    for (let index = 0; index < values.length; index++) {
      findings.push(...validateRule(root, extensionId, filePath, `${fieldPath}[${index}]`, values[index], rules.items, true));
    }
  }
  if (rules.item_fields) {
    for (let index = 0; index < values.length; index++) {
      const item = values[index];
      if (!isRecord(item)) {
        findings.push(finding(root, extensionId, filePath, `${fieldPath}[${index}]`, 'must be an object'));
        continue;
      }
      for (const [itemField, itemRules] of Object.entries(rules.item_fields)) {
        const itemValue = item[itemField];
        if (itemRules.reject === true && itemValue !== undefined) {
          const owner = typeof item.name === 'string'
            ? ` on phase "${item.name}"`
            : typeof item.target_phase === 'string'
              ? ` on contribution target_phase "${item.target_phase}"`
              : '';
          findings.push(finding(root, extensionId, filePath, `${fieldPath}[${index}].${itemField}`, `key "${itemField}" is not allowed${owner}`));
        }
        findings.push(...validateRule(root, extensionId, filePath, `${fieldPath}[${index}].${itemField}`, itemValue, itemRules, itemRules.required !== false));
      }
    }
  }
  return findings;
}

function validateArrayRule(
  root: string,
  extensionId: string,
  filePath: string,
  fieldPath: string,
  value: unknown,
  rules: ExtensionSchemaFieldRules
): ExtensionRegistryFinding[] {
  if (!Array.isArray(value)) {
    return [finding(root, extensionId, filePath, fieldPath, 'must be an array')];
  }
  const findings: ExtensionRegistryFinding[] = [];
  if (rules.min_items !== undefined && value.length < rules.min_items) {
    findings.push(finding(root, extensionId, filePath, fieldPath, `must contain at least ${rules.min_items} item(s)`));
  }
  findings.push(...validateArrayItems(root, extensionId, filePath, fieldPath, value, rules));
  return findings;
}

function validateRule(
  root: string,
  extensionId: string,
  filePath: string,
  fieldPath: string,
  value: unknown,
  rules: ExtensionSchemaFieldRules,
  required: boolean
): ExtensionRegistryFinding[] {
  if (value === undefined || value === null) {
    return required ? [finding(root, extensionId, filePath, fieldPath, 'required field is missing')] : [];
  }
  if (rules.type === 'string') return validateStringRule(root, extensionId, filePath, fieldPath, value, rules);
  if (rules.type === 'enum') return validateEnumRule(root, extensionId, filePath, fieldPath, value, rules);
  if (rules.type === 'boolean') return validateBooleanRule(root, extensionId, filePath, fieldPath, value);
  if (rules.type === 'object') return validateObjectRule(root, extensionId, filePath, fieldPath, value);
  if (rules.type === 'array') return validateArrayRule(root, extensionId, filePath, fieldPath, value, rules);
  return [];
}

function loadExtensionSchema(root: string): ExtensionSchema {
  const parsed = parseYamlFile(schemaPath(root));
  if (!isRecord(parsed.data)) {
    throw new Error(`Could not load extension schema: ${parsed.error ?? 'schema root must be a YAML mapping'}`);
  }
  return parsed.data as ExtensionSchema;
}

export function validateExtensionManifest(
  raw: unknown,
  root: string,
  manifestPath: string,
  extensionId: string,
  schema?: ExtensionSchema
): ExtensionRegistryFinding[] {
  if (!isRecord(raw)) {
    return [finding(root, extensionId, manifestPath, '<root>', 'manifest must be a YAML mapping')];
  }

  schema ??= loadExtensionSchema(root);
  const findings: ExtensionRegistryFinding[] = [];
  for (const fieldName of schema.required_fields ?? []) {
    if (raw[fieldName] === undefined) {
      findings.push(finding(root, extensionId, manifestPath, fieldName, 'required field is missing'));
    }
  }
  for (const [fieldName, rules] of Object.entries(schema.fields ?? {})) {
    findings.push(...validateRule(root, extensionId, manifestPath, fieldName, raw[fieldName], rules, (schema.required_fields ?? []).includes(fieldName)));
  }
  // A manual phase closes only through its checkpoint gate: absent checkpoint
  // keeps its required-field finding and a non-boolean keeps the boolean-rule
  // finding, so only a literal `false` is reported here. The skill comparison
  // lowercases the same way phaseIdentity normalizes at composition.
  if (Array.isArray(raw.phases)) {
    for (let index = 0; index < raw.phases.length; index++) {
      const phase = raw.phases[index];
      if (!isRecord(phase) || typeof phase.skill !== 'string' || phase.skill.toLowerCase() !== 'manual' || phase.checkpoint !== false) {
        continue;
      }
      const owner = typeof phase.name === 'string' ? ` on phase "${phase.name}"` : '';
      findings.push(finding(root, extensionId, manifestPath, `phases[${index}].checkpoint`, `skill "manual" requires checkpoint: true${owner}`));
    }
  }
  return findings;
}

function stringArray(value: unknown): string[] | undefined {
  return Array.isArray(value) ? value.map((entry) => String(entry)) : undefined;
}

function recordValue(value: unknown): Record<string, unknown> | undefined {
  return isRecord(value) ? value : undefined;
}

function coercePhase(raw: Record<string, unknown>): ExtensionPhase {
  return {
    name: String(raw.name),
    skill: String(raw.skill),
    checkpoint: Boolean(raw.checkpoint),
    actor: typeof raw.actor === 'string' ? raw.actor : undefined,
    scope: typeof raw.scope === 'string' ? raw.scope : undefined,
    parallelizable: typeof raw.parallelizable === 'boolean' ? raw.parallelizable : undefined,
    'parallel-with': typeof raw['parallel-with'] === 'string' ? raw['parallel-with'] : undefined,
    inputs: recordValue(raw.inputs),
    route: typeof raw.route === 'string' ? raw.route : undefined,
    browser_packs: stringArray(raw.browser_packs),
    invokes_blueprint: typeof raw.invokes_blueprint === 'string' ? raw.invokes_blueprint : undefined
  };
}

function coerceContribution(raw: Record<string, unknown>): ExtensionContribution {
  return {
    target_phase: String(raw.target_phase),
    inputs: recordValue(raw.inputs)
  };
}

function coerceManifest(raw: Record<string, unknown>): ExtensionManifest {
  return {
    id: String(raw.id),
    version: String(raw.version),
    description: String(raw.description),
    activation_mode: String(raw.activation_mode),
    nesting: String(raw.nesting),
    phases: (raw.phases as Record<string, unknown>[]).map(coercePhase),
    contributions: (raw.contributions as Record<string, unknown>[]).map(coerceContribution)
  };
}

export function listExtensionDirectories(rootDir: string = repoRoot()): ExtensionDirectoryEntry[] {
  const root = path.resolve(rootDir);
  const extensionsRoot = extensionRoot(root);
  if (!fs.existsSync(extensionsRoot)) return [];

  return fs.readdirSync(extensionsRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => {
      const directoryPath = path.join(extensionsRoot, entry.name);
      const manifestPath = path.join(directoryPath, 'extension.yaml');
      const docPath = path.join(directoryPath, 'extension.md');
      return {
        id: entry.name,
        directoryPath: normalizeRegistryPath(root, directoryPath),
        manifestPath: normalizeRegistryPath(root, manifestPath),
        docPath: normalizeRegistryPath(root, docPath),
        manifestExists: fs.existsSync(manifestPath),
        docExists: fs.existsSync(docPath)
      };
    })
    .sort((left, right) => left.id.localeCompare(right.id));
}

export function readExtensionRegistry(rootDir: string = repoRoot()): ExtensionRegistryResult {
  const root = path.resolve(rootDir);
  const extensions: ExtensionDefinition[] = [];
  const findings: ExtensionRegistryFinding[] = [];
  let schema: ExtensionSchema | undefined;

  for (const entry of listExtensionDirectories(root)) {
    const extensionId = entry.id;
    const manifestPath = path.join(root, entry.manifestPath);
    const docPath = path.join(root, entry.docPath);

    if (!EXTENSION_ID_PATTERN.test(extensionId)) {
      findings.push(finding(root, extensionId, manifestPath, 'id', `directory name must match pattern ${EXTENSION_ID_PATTERN.source}`));
    }
    if (!entry.docExists) {
      findings.push(finding(root, extensionId, docPath, 'extension.md', 'extension.md doc is required alongside extension.yaml'));
    }
    if (!entry.manifestExists) {
      findings.push(finding(root, extensionId, manifestPath, 'extension.yaml', 'extension.yaml manifest is required'));
      continue;
    }

    const parsed = parseYamlFile(manifestPath);
    if (parsed.error) {
      findings.push(finding(root, extensionId, manifestPath, '<root>', `YAML parse error: ${parsed.error}`));
      continue;
    }

    if (isRecord(parsed.data)) {
      schema ??= loadExtensionSchema(root);
    }

    const manifestFindings = validateExtensionManifest(parsed.data, root, manifestPath, extensionId, schema);
    findings.push(...manifestFindings);
    if (isRecord(parsed.data) && typeof parsed.data.id === 'string' && parsed.data.id !== extensionId) {
      findings.push(finding(root, extensionId, manifestPath, 'id', `manifest id "${parsed.data.id}" does not match directory name "${extensionId}"`));
    }
    if (manifestFindings.length > 0 || !entry.docExists || !isRecord(parsed.data) || typeof parsed.data.id !== 'string' || parsed.data.id !== extensionId) {
      continue;
    }

    extensions.push({
      id: parsed.data.id,
      directoryPath: entry.directoryPath,
      manifestPath: entry.manifestPath,
      docPath: entry.docPath,
      manifest: coerceManifest(parsed.data)
    });
  }

  return { extensions, findings };
}
