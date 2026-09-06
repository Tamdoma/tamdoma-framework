import * as fs from 'node:fs';
import * as path from 'node:path';
import * as yaml from 'js-yaml';

// The gate's own config rows, read from the raw file for the same reason the thresholds are: the
// lifecycle codec drops the top-level `gate` block. Every row here has exactly one reader in
// quality/ — the scanner pin (secrets step), the certificate path (gate memo store), and the two
// carried rows the evidence-digest step needs to locate the item's leaf.
export interface GateConfig {
  readonly issuesRoot: string;
  readonly branchPrefix: string;
  readonly secretsScannerVersion: string;
  readonly certificatePath: string;
}

function stringRow(record: Record<string, unknown>, key: string, source: string): string {
  const value = record[key];
  if (typeof value !== 'string' || value.length === 0) {
    throw new Error(`Expected ${source}.${key} to be a non-empty string, got ${JSON.stringify(value)}`);
  }
  return value;
}

function block(document: unknown, key: string, source: string): Record<string, unknown> {
  const value = (document as Record<string, unknown> | null)?.[key];
  if (typeof value !== 'object' || value === null) throw new Error(`Expected ${source} to declare a ${key} block`);
  return value as Record<string, unknown>;
}

export function parseGateConfig(raw: string, source: string): GateConfig {
  const document = yaml.load(raw);
  const root = block({ root: document }, 'root', source);
  const gate = block(document, 'gate', source);
  return {
    issuesRoot: stringRow(root, 'issues_root', source),
    branchPrefix: stringRow(root, 'branch_prefix', source),
    secretsScannerVersion: stringRow(gate, 'secrets_scanner_version', `${source}.gate`),
    certificatePath: certificatePathRow(gate, source)
  };
}

// The certificate store's location. Lifecycle preflight resolves the store through consumer and
// fixture configs that declare no gate block, so this row alone reads with a default; a declared
// row is validated exactly as the gate's own reader validates it.
export const DEFAULT_CERTIFICATE_PATH = 'issues/certificates/gate.jsonl';

export function parseCertificatePath(raw: string, source: string): string {
  const document = yaml.load(raw) as Record<string, unknown> | null;
  const gate = document?.gate;
  if (typeof gate !== 'object' || gate === null || !('certificate_path' in gate)) return DEFAULT_CERTIFICATE_PATH;
  return certificatePathRow(gate, source);
}

function certificatePathRow(gate: Record<string, unknown>, source: string): string {
  const certificatePath = stringRow(gate, 'certificate_path', `${source}.gate`);
  if (path.isAbsolute(certificatePath) || certificatePath.split(/[\\/]/).includes('..')) {
    throw new Error(`Expected ${source}.gate.certificate_path to stay inside the repository: ${certificatePath}`);
  }
  return certificatePath;
}

function configPath(repoRoot: string): string {
  return path.join(repoRoot, 'issues', 'config.yaml');
}

export function readCertificatePath(repoRoot: string): string {
  return parseCertificatePath(fs.readFileSync(configPath(repoRoot), 'utf8'), 'issues/config.yaml');
}

export function readGateConfig(repoRoot: string): GateConfig {
  return parseGateConfig(fs.readFileSync(configPath(repoRoot), 'utf8'), 'issues/config.yaml');
}

// The gate config where a gate block is declared, nothing where the repository declares none: the
// certificate inputs read lifecycle and consumer checkouts that run no gate steps, so absence is a
// recorded state there rather than an error, while a declared block validates exactly as above.
export function readGateConfigIfDeclared(repoRoot: string): GateConfig | undefined {
  const raw = fs.readFileSync(configPath(repoRoot), 'utf8');
  const gate = (yaml.load(raw) as Record<string, unknown> | null)?.gate;
  return typeof gate === 'object' && gate !== null ? parseGateConfig(raw, 'issues/config.yaml') : undefined;
}
