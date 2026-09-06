import * as crypto from 'node:crypto';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { readGateConfig } from './gate-config.ts';
import type { QualityContext } from './quality-contract.ts';

// The evidence-digest step: every `<leaf>/evidence/*.digest.md` under the item's leaf names a bulk
// artifact under `<worktree>/.evidence/` by its .evidence-relative path, byte size and sha256, and
// the file on disk must match on all three. A missing or mismatched file reds with the digest path
// as the signature; a leaf with no digests passes with a zero count. The leaf is the branch minus
// the configured prefix; a checkout on a non-item branch has no leaf and checks nothing.
//
// Digest file lines read here (the rest of the file is the human summary):
//   path: <path relative to .evidence/>
//   bytes: <byte size>
//   sha256: <hex digest>
const STEP = 'evidence-digest';
const PREFIX = `quality: step=${STEP} `;
const EVIDENCE_DIR = '.evidence';

type DigestContext = Pick<QualityContext, 'repoRoot' | 'runCommand' | 'report'>;

export interface DigestRecord {
  readonly path: string;
  readonly bytes: number;
  readonly sha256: string;
}

function digestField(raw: string, key: string): string | undefined {
  const match = new RegExp(`^${key}:[ \\t]*(\\S.*?)[ \\t]*$`, 'm').exec(raw);
  return match === null ? undefined : match[1];
}

export function parseDigest(raw: string): DigestRecord | undefined {
  const file = digestField(raw, 'path');
  const bytes = Number(digestField(raw, 'bytes'));
  const sha256 = digestField(raw, 'sha256');
  if (
    file === undefined ||
    !Number.isInteger(bytes) ||
    bytes < 0 ||
    sha256 === undefined ||
    !/^[0-9a-f]{64}$/.test(sha256)
  ) {
    return undefined;
  }
  return { path: file, bytes, sha256 };
}

function contained(dir: string, target: string): boolean {
  return target.startsWith(`${dir}${path.sep}`);
}

// The artifact a digest names, resolved and contained under the evidence directory (round-1 F10):
// the path may not climb out, and a link inside may not point out. Missing, escaping and
// non-regular files are told apart so the digest's signature says which.
export type ResolvedArtifact = { kind: 'escapes' } | { kind: 'missing' } | { kind: 'file'; target: string };

export function resolveArtifact(evidenceDir: string, relativePath: string): ResolvedArtifact {
  const target = path.resolve(evidenceDir, relativePath);
  if (path.isAbsolute(relativePath) || !contained(evidenceDir, target)) return { kind: 'escapes' };
  if (!fs.existsSync(target) || !fs.statSync(target).isFile()) return { kind: 'missing' };
  return contained(fs.realpathSync(evidenceDir), fs.realpathSync(target))
    ? { kind: 'file', target }
    : { kind: 'escapes' };
}

// The artifact's measured state for the gate memo: the certificate must move when the file does.
export function artifactState(evidenceDir: string, relativePath: string): string {
  const resolved = resolveArtifact(evidenceDir, relativePath);
  if (resolved.kind !== 'file') return resolved.kind;
  const content = fs.readFileSync(resolved.target);
  return `${content.byteLength}:${crypto.createHash('sha256').update(content).digest('hex')}`;
}

// The red line for one digest, or nothing when its file matches.
export function checkDigest(request: {
  digestPath: string;
  digestLabel: string;
  evidenceDir: string;
}): string | undefined {
  const red = (field: string, expected: string, measured: string): string =>
    `${STEP}-red ${request.digestLabel} field=${field} expected=${expected} measured=${measured}`;
  const record = parseDigest(fs.readFileSync(request.digestPath, 'utf8'));
  if (record === undefined) return red('format', 'path+bytes+sha256', 'unparsed');
  const resolved = resolveArtifact(request.evidenceDir, record.path);
  if (resolved.kind === 'escapes') return red('path', `under ${EVIDENCE_DIR}/`, 'escapes');
  if (resolved.kind === 'missing') return red('file', record.path, 'missing');
  const content = fs.readFileSync(resolved.target);
  if (content.byteLength !== record.bytes) return red('bytes', String(record.bytes), String(content.byteLength));
  const measured = crypto.createHash('sha256').update(content).digest('hex');
  if (measured !== record.sha256) return red('sha256', record.sha256, measured);
  return undefined;
}

export function leafDigests(leafDir: string): string[] {
  const evidence = path.join(leafDir, 'evidence');
  if (!fs.existsSync(evidence)) return [];
  return fs
    .readdirSync(evidence)
    .filter((name) => name.endsWith('.digest.md'))
    .sort()
    .map((name) => path.join(evidence, name));
}

async function currentLeaf(context: DigestContext, branchPrefix: string): Promise<string | undefined> {
  const result = await context.runCommand({
    step: STEP,
    operation: 'git',
    args: ['-C', context.repoRoot, 'rev-parse', '--abbrev-ref', 'HEAD'],
    cwd: context.repoRoot
  });
  return leafOf(result.stdout.trim(), branchPrefix);
}

export function leafOf(branch: string, branchPrefix: string): string | undefined {
  return branch.startsWith(branchPrefix) && branch.length > branchPrefix.length
    ? branch.slice(branchPrefix.length)
    : undefined;
}

export function leafDigestsOf(repoRoot: string, issuesRoot: string, leaf: string | undefined): string[] {
  return leaf === undefined ? [] : leafDigests(path.join(repoRoot, issuesRoot, 'open', leaf));
}

export function evidenceDirOf(repoRoot: string): string {
  return path.join(repoRoot, EVIDENCE_DIR);
}

export async function runEvidenceDigestStep(context: DigestContext): Promise<void> {
  const config = readGateConfig(context.repoRoot);
  const leaf = await currentLeaf(context, config.branchPrefix);
  const digests = leafDigestsOf(context.repoRoot, config.issuesRoot, leaf);
  const evidenceDir = evidenceDirOf(context.repoRoot);
  const reds = digests.flatMap((digestPath) => {
    const line = checkDigest({
      digestPath,
      digestLabel: path.relative(context.repoRoot, digestPath).replace(/\\/g, '/'),
      evidenceDir
    });
    return line === undefined ? [] : [line];
  });
  const lines = reds.length === 0 ? [`${STEP}-red count=0 leaf=${leaf ?? 'none'} checked=${digests.length}`] : reds;
  for (const line of lines) context.report(STEP, `${PREFIX}${line}`);
  if (reds.length > 0) {
    throw new Error(`Quality command failed: ${JSON.stringify({ step: STEP, evidenceDigestRed: reds })}`);
  }
}

// --- fixtures ---

function assertDigest(condition: boolean, message: string): void {
  if (!condition) throw new Error(`quality evidence digest self-test: ${message}`);
}

const FIXTURE_CONFIG =
  'issues_root: issues\nbranch_prefix: worktree-\ngate:\n  secrets_scanner_version: 0.0.0-fixture\n  certificate_path: issues/certificates/gate.jsonl\n';

function writeDigest(leafDir: string, name: string, record: DigestRecord): string {
  const file = path.join(leafDir, 'evidence', `${name}.digest.md`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(
    file,
    `# Evidence digest: ${name}\n\npath: ${record.path}\nbytes: ${record.bytes}\nsha256: ${record.sha256}\n\nWhat the artifact shows.\n`
  );
  return file;
}

async function digestVerdict(root: string, branch: string): Promise<{ red: string | undefined; lines: string[] }> {
  const lines: string[] = [];
  const context: DigestContext = {
    repoRoot: root,
    runCommand: () => Promise.resolve({ status: 0, signal: null, stdout: `${branch}\n`, stderr: '' }),
    report: (_step, line) => {
      lines.push(line);
    }
  };
  try {
    await runEvidenceDigestStep(context);
    return { red: undefined, lines };
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return { red: error.message, lines };
  }
}

async function expectDigestRed(root: string, field: string, label: string, message: string): Promise<void> {
  const verdict = await digestVerdict(root, 'worktree-leaf-x');
  const signature = `${STEP}-red ${label} field=${field}`;
  assertDigest(
    verdict.red !== undefined &&
      verdict.red.includes('"step":"evidence-digest"') &&
      verdict.red.includes(signature) &&
      verdict.lines.some((line) => line.startsWith(`${PREFIX}${signature}`)),
    `${message}: ${verdict.red} / ${verdict.lines.join('|')}`
  );
}

// Round-1 F10: a digest naming a real file outside .evidence/ by traversal, by an absolute path,
// or through a link inside .evidence/ pointing out reds on the path, whatever the size and hash.
async function runEscapeSelfTests(root: string, leafDir: string, good: DigestRecord, label: string): Promise<void> {
  const outside = path.join(root, 'issues', 'outside.bin');
  const content = fs.readFileSync(path.join(evidenceDirOf(root), good.path));
  fs.writeFileSync(outside, content);
  const record: DigestRecord = { ...good, path: '../issues/outside.bin' };
  writeDigest(leafDir, 'checkout', record);
  await expectDigestRed(root, 'path', label, 'a traversing digest path reds on the path');
  writeDigest(leafDir, 'checkout', { ...record, path: outside });
  await expectDigestRed(root, 'path', label, 'an absolute digest path reds on the path');
  fs.symlinkSync(outside, path.join(root, EVIDENCE_DIR, 'flows', 'link.bin'));
  writeDigest(leafDir, 'checkout', { ...record, path: 'flows/link.bin' });
  await expectDigestRed(root, 'path', label, 'a link out of the evidence directory reds on the path');
  const evidenceDir = evidenceDirOf(root);
  assertDigest(
    artifactState(evidenceDir, good.path) === `${good.bytes}:${good.sha256}` &&
      artifactState(evidenceDir, 'flows/absent.zip') === 'missing' &&
      artifactState(evidenceDir, '../issues/outside.bin') === 'escapes',
    'the artifact state names the measured file, a missing file, or an escape'
  );
}

export async function runEvidenceDigestSelfTest(): Promise<void> {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'quality-evidence-digest-'));
  try {
    fs.mkdirSync(path.join(root, 'issues'), { recursive: true });
    fs.writeFileSync(path.join(root, 'issues', 'config.yaml'), FIXTURE_CONFIG);
    const leafDir = path.join(root, 'issues', 'open', 'leaf-x');
    fs.mkdirSync(leafDir, { recursive: true });
    const none = await digestVerdict(root, 'worktree-leaf-x');
    assertDigest(
      none.red === undefined && none.lines.join('|') === `${PREFIX}${STEP}-red count=0 leaf=leaf-x checked=0`,
      `a leaf with no digests passes with a zero count: ${none.lines.join('|')}`
    );
    const foreign = await digestVerdict(root, 'main');
    assertDigest(
      foreign.red === undefined && foreign.lines.join('|') === `${PREFIX}${STEP}-red count=0 leaf=none checked=0`,
      `a non-item branch has no leaf: ${foreign.lines.join('|')}`
    );

    const content = Buffer.from('trace bytes\n');
    const artifact = path.join(root, EVIDENCE_DIR, 'flows', 'checkout.zip');
    fs.mkdirSync(path.dirname(artifact), { recursive: true });
    fs.writeFileSync(artifact, content);
    const sha256 = crypto.createHash('sha256').update(content).digest('hex');
    const good: DigestRecord = { path: 'flows/checkout.zip', bytes: content.byteLength, sha256 };
    writeDigest(leafDir, 'checkout', good);
    const matching = await digestVerdict(root, 'worktree-leaf-x');
    assertDigest(
      matching.red === undefined && matching.lines.join('|') === `${PREFIX}${STEP}-red count=0 leaf=leaf-x checked=1`,
      `a matching digest is green: ${matching.lines.join('|')}`
    );

    const label = 'issues/open/leaf-x/evidence/checkout.digest.md';
    writeDigest(leafDir, 'checkout', { ...good, path: 'flows/absent.zip' });
    await expectDigestRed(root, 'file', label, 'a digest whose file is missing reds naming the digest');
    writeDigest(leafDir, 'checkout', { ...good, bytes: good.bytes + 1 });
    await expectDigestRed(root, 'bytes', label, 'a wrong byte size reds naming the digest');
    writeDigest(leafDir, 'checkout', { ...good, sha256: 'a'.repeat(64) });
    await expectDigestRed(root, 'sha256', label, 'a wrong hash reds naming the digest');
    fs.writeFileSync(path.join(leafDir, 'evidence', 'checkout.digest.md'), '# No fields here\n');
    await expectDigestRed(root, 'format', label, 'an unparsable digest reds naming the digest');
    await runEscapeSelfTests(root, leafDir, good, label);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}
