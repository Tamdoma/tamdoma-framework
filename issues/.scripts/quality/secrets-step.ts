import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  assembleChangedLines,
  CHANGED_LINES_DIFF_ARGS,
  lineChanged,
  UNTRACKED_ARGS,
  type ChangedLines
} from './complexity-scope.ts';
import { readGateConfig } from './gate-config.ts';
import { assertCommandSucceeded, QualityCommandError, type CommandRunner } from './quality-command.ts';
import type { QualityContext } from './quality-contract.ts';

// The verified-secrets scan: TruffleHog over the item's changed files, judged against the item's
// diff. Only a live-verified finding on a changed line reds; a verified finding outside the diff
// and every unverified pattern hit print as information and never red. The scanner is the pinned
// version issues/config.yaml names, resolved through mise's per-version install directory: a
// missing install or a version that differs from the pin reds this step with its own signature
// before any scan, so no path through here skips the scan silently.
export const SECRETS_SCANNER = 'trufflehog';
const STEP = 'secrets';
const PREFIX = `quality: step=${STEP} `;

type SecretsContext = Pick<QualityContext, 'repoRoot' | 'runDir' | 'runCommand' | 'report'>;

export interface SecretFinding {
  readonly file: string;
  readonly line: number;
  readonly detector: string;
  readonly verified: boolean;
}

export interface ScopedSecrets {
  readonly red: readonly SecretFinding[];
  readonly info: readonly SecretFinding[];
}

async function stdoutOf(context: SecretsContext, operation: string, args: string[]): Promise<string> {
  const result = await context.runCommand({ step: STEP, operation, args, cwd: context.repoRoot });
  return result.stdout;
}

export function scannerRedLine(expected: string, found: string): string {
  return `${PREFIX}scanner-red expected=${JSON.stringify(expected)} found=${JSON.stringify(found)}`;
}

// The binary the pin names, or a red: mise resolves the exact version's install directory and
// refuses when it is absent, and the binary's own version report must equal the pin.
async function resolveScanner(context: SecretsContext, pin: string): Promise<string> {
  const home = (await stdoutOf(context, 'mise', ['where', `${SECRETS_SCANNER}@${pin}`])).trim();
  const binary = path.join(home, SECRETS_SCANNER);
  const expected = `${SECRETS_SCANNER} ${pin}`;
  const found = (await stdoutOf(context, binary, ['--version'])).trim();
  if (found !== expected) {
    const signature = scannerRedLine(expected, found);
    context.report(STEP, signature);
    throw new Error(`Quality command failed: ${JSON.stringify({ step: STEP, scannerRed: signature })}`);
  }
  return binary;
}

async function changedLinesThrough(context: SecretsContext): Promise<ChangedLines> {
  const git = (args: string[]): Promise<string> => stdoutOf(context, 'git', ['-C', context.repoRoot, ...args]);
  const base = (await git(['merge-base', 'main', 'HEAD'])).trim();
  return assembleChangedLines(context.repoRoot, {
    unifiedDiff: await git(['diff', ...CHANGED_LINES_DIFF_ARGS, base]),
    untracked: await git(['ls-files', ...UNTRACKED_ARGS])
  });
}

interface ScannerRecord {
  readonly SourceMetadata: { readonly Data: { readonly Filesystem: { readonly file: string; readonly line: number } } };
  readonly DetectorName: string;
  readonly Verified: boolean;
}

// A malformed line is reported by its position alone (round-1 F8): the line's bytes may be the secret.
function parseScannerRecord(line: string, lineNumber: number): ScannerRecord {
  try {
    return JSON.parse(line) as ScannerRecord;
  } catch {
    throw new Error(`secrets scan: unparsable scanner output at line ${lineNumber}`);
  }
}

// One JSON object per stdout line; nothing but the file, line, detector and verdict is kept, so the
// secret itself never reaches a report line or a failure signature.
export function parseScannerOutput(stdout: string): SecretFinding[] {
  return stdout
    .split(/\r?\n/)
    .filter((line) => line.length > 0)
    .map((line, index) => {
      const record = parseScannerRecord(line, index + 1);
      const location = record.SourceMetadata.Data.Filesystem;
      if (
        typeof location.file !== 'string' ||
        !Number.isInteger(location.line) ||
        typeof record.Verified !== 'boolean'
      ) {
        throw new Error(`secrets scan: unrecognized scanner record ${JSON.stringify(Object.keys(record))}`);
      }
      return {
        file: path.resolve(location.file),
        line: location.line,
        detector: record.DetectorName,
        verified: record.Verified
      };
    });
}

export function scopeSecrets(findings: readonly SecretFinding[], changed: ChangedLines): ScopedSecrets {
  const red: SecretFinding[] = [];
  const info: SecretFinding[] = [];
  for (const finding of findings) {
    const changes = changed.get(finding.file);
    if (finding.verified && changes !== undefined && lineChanged(changes, finding.line)) red.push(finding);
    else info.push(finding);
  }
  return { red, info };
}

export function secretFindingLine(repoRoot: string, finding: SecretFinding): string {
  return `${path.relative(repoRoot, finding.file).replace(/\\/g, '/')}:${finding.line} detector=${finding.detector} verified=${finding.verified}`;
}

export function secretsOutputLines(repoRoot: string, scoped: ScopedSecrets, reportDir: string): string[] {
  fs.mkdirSync(reportDir, { recursive: true });
  const reportPath = path.join(reportDir, 'secrets-info.txt');
  fs.writeFileSync(reportPath, scoped.info.map((finding) => `${secretFindingLine(repoRoot, finding)}\n`).join(''));
  const reds =
    scoped.red.length === 0
      ? ['secrets-red count=0']
      : scoped.red.map((finding) => `secrets-red ${secretFindingLine(repoRoot, finding)}`);
  return [...reds, `secrets-info count=${scoped.info.length} report=${reportPath}`];
}

// The scanner's failure carries only its exit outcome (round-1 F8): the adapter's error serializes
// the whole stdout and stderr, and either may hold the secret bytes the scanner was reading.
async function scanFiles(context: SecretsContext, binary: string, files: readonly string[]): Promise<SecretFinding[]> {
  if (files.length === 0) return [];
  let stdout: string;
  try {
    stdout = await stdoutOf(context, binary, [
      'filesystem',
      ...files,
      '--json',
      '--no-update',
      '--results=verified,unverified,unknown'
    ]);
  } catch (error) {
    if (!(error instanceof QualityCommandError)) throw error;
    // The adapter's error carries the scanner's stdout and stderr, so it is dropped, not attached as the cause.
    // eslint-disable-next-line preserve-caught-error
    throw new Error(
      `Quality command failed: ${JSON.stringify({ step: STEP, scannerFailed: { status: error.result.status, signal: error.result.signal } })}`
    );
  }
  return parseScannerOutput(stdout);
}

export async function runSecretsStep(context: SecretsContext): Promise<void> {
  const pin = readGateConfig(context.repoRoot).secretsScannerVersion;
  const binary = await resolveScanner(context, pin);
  const changed = await changedLinesThrough(context);
  const files = [...changed.keys()].filter((file) => fs.existsSync(file) && fs.statSync(file).isFile()).sort();
  const scoped = scopeSecrets(await scanFiles(context, binary, files), changed);
  for (const line of secretsOutputLines(context.repoRoot, scoped, path.join(context.runDir, STEP))) {
    context.report(STEP, `${PREFIX}${line}`);
  }
  if (scoped.red.length > 0) {
    throw new Error(
      `Quality command failed: ${JSON.stringify({
        step: STEP,
        secretsRed: scoped.red.map((finding) => secretFindingLine(context.repoRoot, finding))
      })}`
    );
  }
}

// --- fixtures: an injected runner stands in for mise, the scanner and git; no credential exists ---

function assertSecrets(condition: boolean, message: string): void {
  if (!condition) throw new Error(`quality secrets self-test: ${message}`);
}

const FIXTURE_PIN = '0.0.0-fixture';
const SECRET_SENTINEL = 'must-not-render';
const FIXTURE_CONFIG = `issues_root: issues\nbranch_prefix: worktree-\ngate:\n  secrets_scanner_version: ${FIXTURE_PIN}\n  certificate_path: issues/certificates/gate.jsonl\n`;

interface ScannerScript {
  readonly version: string;
  readonly diff: string;
  readonly records: readonly string[];
  readonly installed: boolean;
  readonly scanStatus: number;
}

function scannerRecord(file: string, line: number, detector: string, verified: boolean): string {
  return JSON.stringify({
    SourceMetadata: { Data: { Filesystem: { file, line } } },
    DetectorName: detector,
    Verified: verified,
    Raw: SECRET_SENTINEL
  });
}

function scriptedRunner(root: string, script: ScannerScript, requests: string[]): CommandRunner {
  return (request) => {
    requests.push(`${path.basename(request.operation)} ${request.args[0]}`);
    const result = { status: 0, signal: null, stderr: '' };
    if (request.operation === 'mise') {
      if (!script.installed) {
        const missing = { ...result, status: 1, stdout: '' };
        return Promise.reject(
          new QualityCommandError(missing, `Quality command failed: ${JSON.stringify({ ...request, ...missing })}`)
        );
      }
      return Promise.resolve({ ...result, stdout: `${path.join(root, 'scanner-home')}\n` });
    }
    if (request.args[0] === '--version') return Promise.resolve({ ...result, stdout: `${script.version}\n` });
    if (request.args[0] === 'filesystem') {
      const scan = { ...result, status: script.scanStatus, stdout: script.records.join('\n') };
      assertCommandSucceeded(request, scan);
      return Promise.resolve(scan);
    }
    const gitVerb = request.args[2];
    if (gitVerb === 'merge-base') return Promise.resolve({ ...result, stdout: 'base\n' });
    if (gitVerb === 'diff') return Promise.resolve({ ...result, stdout: script.diff });
    return Promise.resolve({ ...result, stdout: '' });
  };
}

async function secretsVerdict(
  root: string,
  script: ScannerScript
): Promise<{ red: string | undefined; lines: string[]; requests: string[] }> {
  const lines: string[] = [];
  const requests: string[] = [];
  const context: SecretsContext = {
    repoRoot: root,
    runDir: path.join(root, 'run'),
    runCommand: scriptedRunner(root, script, requests),
    report: (_step, line) => {
      lines.push(line);
    }
  };
  try {
    await runSecretsStep(context);
    return { red: undefined, lines, requests };
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return { red: error.message, lines, requests };
  }
}

interface SecretsFixture {
  readonly root: string;
  readonly source: string;
  readonly base: ScannerScript;
}

async function assertVerifiedReds(fixture: SecretsFixture): Promise<void> {
  const verdict = await secretsVerdict(fixture.root, {
    ...fixture.base,
    records: [scannerRecord(fixture.source, 3, 'AWS', true)]
  });
  const signature = 'src/a.ts:3 detector=AWS verified=true';
  assertSecrets(
    verdict.red !== undefined &&
      verdict.red.includes('"step":"secrets"') &&
      verdict.red.includes(signature) &&
      verdict.lines.includes(`${PREFIX}secrets-red ${signature}`) &&
      !verdict.red.includes('must-not-render'),
    `a verified finding on a changed line reds with its signature: ${verdict.red}`
  );
}

async function assertHitsAreInformation(fixture: SecretsFixture): Promise<void> {
  const verdict = await secretsVerdict(fixture.root, {
    ...fixture.base,
    records: [scannerRecord(fixture.source, 3, 'AWS', false), scannerRecord(fixture.source, 1, 'Slack', true)]
  });
  assertSecrets(
    verdict.red === undefined &&
      verdict.lines.includes(`${PREFIX}secrets-red count=0`) &&
      verdict.lines.some((line) => line.startsWith(`${PREFIX}secrets-info count=2 report=`)),
    `an unverified hit and a verified hit outside the diff are information: ${verdict.lines.join('|')}`
  );
  const report = fs.readFileSync(path.join(fixture.root, 'run', STEP, 'secrets-info.txt'), 'utf8');
  assertSecrets(
    report === 'src/a.ts:3 detector=AWS verified=false\nsrc/a.ts:1 detector=Slack verified=true\n',
    `the information report names the hits without the secret: ${report}`
  );
}

async function assertCleanDiffCounted(fixture: SecretsFixture): Promise<void> {
  const verdict = await secretsVerdict(fixture.root, { ...fixture.base, diff: '' });
  assertSecrets(
    verdict.red === undefined &&
      verdict.lines.includes(`${PREFIX}secrets-red count=0`) &&
      verdict.requests.includes(`${SECRETS_SCANNER} --version`) &&
      !verdict.requests.includes(`${SECRETS_SCANNER} filesystem`),
    `a clean diff prints the zero count after resolving the scanner: ${verdict.requests.join('|')}`
  );
}

async function assertMismatchReds(fixture: SecretsFixture): Promise<void> {
  const verdict = await secretsVerdict(fixture.root, { ...fixture.base, version: `${SECRETS_SCANNER} 9.9.9` });
  const signature = scannerRedLine(`${SECRETS_SCANNER} ${FIXTURE_PIN}`, `${SECRETS_SCANNER} 9.9.9`);
  assertSecrets(
    verdict.red !== undefined &&
      verdict.red.includes(JSON.stringify({ step: STEP, scannerRed: signature })) &&
      verdict.lines.includes(signature) &&
      !verdict.requests.includes(`${SECRETS_SCANNER} filesystem`) &&
      !verdict.lines.some((line) => line.includes('count=0')),
    `a version mismatch reds with the recorded signature and never reaches the scan: ${verdict.red}`
  );
}

async function assertScannerFailureSanitized(fixture: SecretsFixture): Promise<void> {
  const failed = await secretsVerdict(fixture.root, {
    ...fixture.base,
    scanStatus: 1,
    records: [scannerRecord(fixture.source, 3, 'AWS', true)]
  });
  assertSecrets(
    failed.red !== undefined &&
      !failed.red.includes(SECRET_SENTINEL) &&
      failed.red.includes('"scannerFailed":{"status":1,"signal":null}') &&
      failed.lines.length === 0,
    `a failing scanner reds with its exit outcome and none of its output: ${failed.red}`
  );
  const malformed = await secretsVerdict(fixture.root, { ...fixture.base, records: [`not json ${SECRET_SENTINEL}`] });
  assertSecrets(
    malformed.red !== undefined &&
      !malformed.red.includes(SECRET_SENTINEL) &&
      malformed.red.includes('unparsable scanner output at line 1'),
    `malformed scanner output reds by position without its bytes: ${malformed.red}`
  );
}

async function assertMissingInstallReds(fixture: SecretsFixture): Promise<void> {
  const verdict = await secretsVerdict(fixture.root, { ...fixture.base, installed: false });
  assertSecrets(
    verdict.red !== undefined &&
      verdict.red.includes('"step":"secrets"') &&
      verdict.requests.join('|') === 'mise where' &&
      verdict.lines.length === 0,
    `a missing install reds before any scan or count: ${verdict.red}`
  );
}

export async function runSecretsStepSelfTest(): Promise<void> {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'quality-secrets-'));
  try {
    fs.mkdirSync(path.join(root, 'issues'), { recursive: true });
    fs.mkdirSync(path.join(root, 'src'), { recursive: true });
    fs.writeFileSync(path.join(root, 'issues', 'config.yaml'), FIXTURE_CONFIG);
    fs.writeFileSync(path.join(root, 'src', 'a.ts'), 'line1\nline2\nline3\nline4\n');
    const fixture: SecretsFixture = {
      root,
      source: path.join(root, 'src', 'a.ts'),
      base: {
        version: `${SECRETS_SCANNER} ${FIXTURE_PIN}`,
        diff: '--- src/a.ts\n+++ src/a.ts\n@@ -2,1 +2,2 @@\n+line2\n+line3\n',
        records: [],
        installed: true,
        scanStatus: 0
      }
    };
    await assertVerifiedReds(fixture);
    await assertHitsAreInformation(fixture);
    await assertCleanDiffCounted(fixture);
    await assertMismatchReds(fixture);
    await assertScannerFailureSanitized(fixture);
    await assertMissingInstallReds(fixture);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}
