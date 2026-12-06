import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import * as crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { afterEach, expect, test } from 'bun:test';
import type { CopyFinding } from '../../workflow/scripts/record-fixture-weave';
import { parseMarkdownDocument } from '../../skills/write-satellite-content/scripts/content-weaver-contract';

const repo: string = path.resolve(import.meta.dir, '../../..');
const recorderRel: string = '.claude/workflow/scripts/record-fixture-weave.ts';
const fixtureRel: string = '.claude/workspaces/seo/satellite-network/test/fixture-network';
const grant: string = 'fixture-weave re-record under the 2026-11-11 operator grant';
const roots: string[] = [];

afterEach((): void => {
  for (const root of roots.splice(0)) fs.rmSync(root, { recursive: true, force: true });
});

function recordingFixture(seams: string): string {
  const root: string = fs.mkdtempSync(path.join(os.tmpdir(), 'fixture-weave-repair-'));
  roots.push(root);
  const scripts: string = path.join(root, '.claude/workflow/scripts');
  fs.mkdirSync(scripts, { recursive: true });
  fs.copyFileSync(path.join(repo, recorderRel), path.join(root, recorderRel));
  for (const rel of ['lib', 'run-satellite-live-replay.ts']) {
    fs.symlinkSync(path.join(repo, '.claude/workflow/scripts', rel), path.join(scripts, rel));
  }
  fs.symlinkSync(path.join(repo, '.claude/skills'), path.join(root, '.claude/skills'));
  fs.symlinkSync(path.join(repo, 'node_modules'), path.join(root, 'node_modules'));
  const runnerDir: string = path.join(root, path.dirname(fixtureRel));
  fs.mkdirSync(runnerDir, { recursive: true });
  fs.symlinkSync(path.join(repo, path.dirname(fixtureRel), 'run-fixture-network.ts'), path.join(runnerDir, 'run-fixture-network.ts'));
  for (const rel of ['control', '00-network']) {
    fs.cpSync(path.join(repo, fixtureRel, rel), path.join(root, fixtureRel, rel), { recursive: true });
  }
  for (const site of fs.readdirSync(path.join(repo, fixtureRel, 'sites'))) {
    fs.cpSync(path.join(repo, fixtureRel, 'sites', site, '04-content'), path.join(root, fixtureRel, 'sites', site, '04-content'), { recursive: true });
    const buildDir: string = path.join(root, fixtureRel, 'sites', site, '07-build');
    fs.mkdirSync(buildDir, { recursive: true });
    fs.copyFileSync(path.join(repo, fixtureRel, 'sites', site, '07-build/build-record.json'), path.join(buildDir, 'build-record.json'));
    normalizeRecordedAttribution(
      path.join(root, fixtureRel, 'sites', site, '04-content'),
      path.join(root, fixtureRel, '00-network', 'provider-observations.json')
    );
  }
  execFileSync('git', ['init', '-q'], { cwd: root });
  execFileSync('git', ['-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.test', 'commit', '-q', '--allow-empty', '-m', 'fixture'], { cwd: root });
  fs.writeFileSync(path.join(root, '.claude.json'), '{"projects":{}}');
  fs.writeFileSync(path.join(root, 'preload.ts'), `
import { mock } from 'bun:test';
import * as fs from 'node:fs';
import * as path from 'node:path';
const root: string = ${JSON.stringify(root)};
const repo: string = ${JSON.stringify(repo)};
const os = await import('os');
mock.module('os', () => ({ ...os, homedir: () => root }));
const recordEvent = (event: string): void => fs.appendFileSync(path.join(root, 'events.jsonl'), JSON.stringify(event) + '\\n');
const consumerPath: string = path.join(repo, '.claude/workflow/scripts/lib/satellite-replay-consumer.ts');
const consumerModule = await import(consumerPath);
mock.module(consumerPath, () => ({ ...consumerModule, createReplayConsumer: async (evidenceDir: string) => {
  const consumer: string = path.join(evidenceDir, 'consumer');
  fs.mkdirSync(path.join(consumer, '.claude'), { recursive: true });
  fs.writeFileSync(path.join(consumer, '.claude/settings.json'), '{}');
  for (const rel of ['skills', 'hooks', 'workflow', 'workspaces', 'schemas']) {
    fs.symlinkSync(path.join(repo, '.claude', rel), path.join(consumer, '.claude', rel));
  }
  fs.symlinkSync(path.join(repo, 'node_modules'), path.join(consumer, 'node_modules'));
  consumerModule.acceptConsumerTrust(consumer, path.join(root, '.claude.json'));
  return { root: consumer, revision: 'fixture-recording', env: {}, trap_log_path: '', trap_preload_flag: '', tracked_bytes: [] };
} }));
const replayPath: string = path.join(repo, '.claude/workflow/scripts/run-satellite-live-replay.ts');
const replayModule = await import(replayPath);
const replay = { ...replayModule };
const refuseLaunch = (): never => { throw new Error('UNEXPECTED_PAID_LAUNCH'); };
${seams}
`);
  return root;
}

// Recorded pages predate design 3a's credit rules, and their dossier
// providers now carry a profile read: Google-form bindings credit through a
// link to the provider's google_business_profile value, never a named host.
// The shared-line form (`Source: [Name](profile-url), YYYY-MM-DD`) credits a
// provider for the whole page, which also covers table rows where the link
// scanner sees no anchors. Emit one shared line per provider whose rating
// or count prints on the page; keep `maps.example` text so fact-kind
// bindings still credit by host name, drop bare Source lines, and restamp
// the manifest and evidence body hashes so the copied tree stays
// self-consistent.
function normalizeRecordedAttribution(contentDir: string, observationsPath: string): void {
  const sha256 = (text: string): string => crypto.createHash('sha256').update(text).digest('hex');
  const pagesDir: string = path.join(contentDir, 'pages');
  const manifestPath: string = path.join(contentDir, 'weave-manifest.json');
  if (!fs.existsSync(manifestPath)) return;
  const manifest: { pages: { slug: string; generation?: { body_sha256?: string }; anchor_judgments_body_sha256?: string }[] } =
    JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  type Obs = { name: string; google_rating: { value: number } | null; google_review_count: { value: number } | null; google_business_profile: { value: string } | null };
  const observations: Obs[] = (JSON.parse(fs.readFileSync(observationsPath, 'utf8')) as { observations: Obs[] }).observations;
  const providerFor = new Map<number, Obs>();
  for (const obs of observations) {
    if (obs.google_business_profile === null) continue;
    if (obs.google_rating !== null) providerFor.set(obs.google_rating.value, obs);
    if (obs.google_review_count !== null) providerFor.set(obs.google_review_count.value, obs);
  }
  const injectHost = (line: string): string => line
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => {
      if (!/\d+\.\d|\b\d{3}\b/.test(sentence) || sentence.includes('maps.example')) return sentence;
      const terminal: RegExpMatchArray | null = sentence.match(/([.!?]+['"]?)$/);
      return terminal === null
        ? sentence + ', per maps.example'
        : sentence.slice(0, sentence.length - terminal[0].length) + ', per maps.example' + terminal[0];
    })
    .join(' ');
  let touched: boolean = false;
  for (const entry of manifest.pages) {
    const pagePath: string = path.join(pagesDir, entry.slug + '.md');
    const raw: string = fs.readFileSync(pagePath, 'utf8');
    const normalized: string = raw
      .replace(/\. Source: maps\.example, 2026-05-01\./g, ', per maps.example.')
      .split('\n')
      .filter((line) => !/^\s*Source: maps\.example, 2026-05-01\.?\s*$/.test(line))
      .map(injectHost)
      .join('\n');
    const body = parseMarkdownDocument(normalized).body;
    const printed = new Set([...body.matchAll(/\d+\.\d+|\b\d{3}\b/g)].map((match) => Number(match[0])));
    const shared = [...printed]
      .map((num) => providerFor.get(num))
      .filter((obs): obs is Obs => obs !== undefined)
      .filter((obs, index, all) => all.indexOf(obs) === index)
      .map((obs) => `Source: [${obs.name}](${(obs.google_business_profile as { value: string }).value}), 2026-05-01`);
    const withShared = shared.length === 0 ? normalized : normalized.replace(/\n?$/, '\n\n' + shared.join('\n') + '\n');
    if (withShared === raw) continue;
    fs.writeFileSync(pagePath, withShared);
    const bodyHash: string = sha256(parseMarkdownDocument(withShared).body);
    if (entry.generation?.body_sha256 !== undefined) entry.generation.body_sha256 = bodyHash;
    if (entry.anchor_judgments_body_sha256 !== undefined) entry.anchor_judgments_body_sha256 = bodyHash;
    // The page's evidence file hashes the same body: restamp it too or the
    // seal's evidence check reads the normalized page as a body the evidence
    // never described.
    const evidencePath: string = path.join(contentDir, 'evidence', entry.slug + '.json');
    if (fs.existsSync(evidencePath)) {
      const evidence: { generation?: { body_sha256?: string }; anchor_judgments_body_sha256?: string } = JSON.parse(fs.readFileSync(evidencePath, 'utf8'));
      if (evidence.generation?.body_sha256 !== undefined) evidence.generation.body_sha256 = bodyHash;
      if (evidence.anchor_judgments_body_sha256 !== undefined) evidence.anchor_judgments_body_sha256 = bodyHash;
      fs.writeFileSync(evidencePath, JSON.stringify(evidence, null, 2) + '\n');
    }
    touched = true;
  }
  if (touched) fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
}

function fixtureBytes(root: string): Map<string, string> {
  const bytes: Map<string, string> = new Map();
  const walk = (dir: string): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const file: string = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(file);
      else bytes.set(path.relative(root, file), Bun.hash(fs.readFileSync(file)).toString(16));
    }
  };
  walk(path.join(root, fixtureRel));
  return bytes;
}

function runRecorder(root: string, units: string, params: string[] = []): { code: number; stderr: string; stdout: string } {
  const result: Bun.ReadableSyncSubprocess = Bun.spawnSync({
    cmd: [process.execPath, '--preload', path.join(root, 'preload.ts'), path.join(root, recorderRel), '--grant', grant, '--units', units, ...params],
    cwd: root,
    stdout: 'pipe',
    stderr: 'pipe',
  });
  return { code: result.exitCode, stderr: result.stderr.toString(), stdout: result.stdout.toString() };
}

test('F1: baseline precedes writing and a new outside finding refuses without fixture changes', (): void => {
  const root: string = recordingFixture(`
let wrote: boolean = false;
mock.module(replayPath, () => ({ ...replay,
  advanceChecked: (cwd: string, from: string, _flag: string, _arg: string, to: string) => replay.advanceOrdinary(cwd, from, to),
  runBatchChunk: async () => { wrote = true; recordEvent('batch'); return []; },
  runRepairSession: refuseLaunch, launchChecked: refuseLaunch,
  spawnBun: (args: string[], cwd: string) => {
    if (!args[0].endsWith('verify-network.ts')) return replay.spawnBun(args, cwd);
    recordEvent(wrote ? 'verify-written' : 'verify-untouched');
    const handoff = JSON.parse(fs.readFileSync(args[2], 'utf8'));
    fs.mkdirSync(handoff.outputs.report_dir, { recursive: true });
    const repairs = [{ unit_id: 'site-3/home', kind: 'paragraphs', items: ['body_h1: recorded body'] }];
    if (wrote) repairs[0].items.push('cross_site_heading_repeat: new collision from the named page');
    fs.writeFileSync(path.join(handoff.outputs.report_dir, 'repairs.json'), JSON.stringify({ repairs }));
    return { code: 0, stdout: '', stderr: '' };
  },
}));
`);
  const before: Map<string, string> = fixtureBytes(root);
  const result: ReturnType<typeof runRecorder> = runRecorder(root, 'site-3/our-story', ['--max-sessions', '4']);
  expect(result.code).toBe(1);
  expect(result.stderr).toContain('new findings outside named units');
  expect(fs.readFileSync(path.join(root, 'events.jsonl'), 'utf8').trim().split('\n').map((line: string): string => JSON.parse(line) as string))
    .toEqual(['verify-untouched', 'batch', 'verify-written']);
  expect(fixtureBytes(root)).toEqual(before);
}, 120_000);

// Gate after repair (plan amendment 2026-11-04): a cross-site finding
// attributed to the named unit plus unnamed units clears when the named
// unit's repair lands — the refusal runs only once no named repair is
// pending. verify-untouched is the baseline round (body_h1 is residue),
// verify-written flags named + unnamed, repair runs the named wave, and
// verify-repaired accepts; write-back lands the recording.
test('gate-after-repair: a named repair clears co-attributed outside findings and records', (): void => {
  const root: string = recordingFixture(`
let wrote: boolean = false;
let repaired: boolean = false;
const tracePath: string = path.join(repo, '.claude/workflow/scripts/lib/session-trace.ts');
const traceModule = await import(tracePath);
mock.module(tracePath, () => ({ ...traceModule, checkChildTier: () => ({ pass: true, failure: null }) }));
mock.module(replayPath, () => ({ ...replay,
  advanceChecked: (cwd: string, from: string, _flag: string, _arg: string, to: string) => replay.advanceOrdinary(cwd, from, to),
  runBatchChunk: async () => { wrote = true; recordEvent('batch'); return []; },
  runRepairSession: async (consumer: { root: string }, _phase: string, _file: string, _events: object, sessions: object[]) => {
    repaired = true;
    recordEvent('repair');
    fs.writeFileSync(path.join(consumer.root, 'repair.jsonl'), '');
    const capture: string = path.join(consumer.root, '.temp/hook-capture');
    fs.mkdirSync(capture, { recursive: true });
    fs.writeFileSync(path.join(capture, 'result-repair-proof.json'), JSON.stringify({ total_cost_usd: 0.11 }));
    sessions.push({ argv: [], cwd: consumer.root, session_id: 'repair-proof', dispatches: [{
      session_id: 'repair-proof', skill: 'write-satellite-batch', handoff_path: '', tool_use_id: 'repair-proof-tool',
      agent_id: 'repair-proof-agent', child_transcript_path: path.join(consumer.root, 'repair.jsonl'), dispatched_at: '', stopped_at: '',
    }] });
  },
  launchChecked: async (launch: { consumer: string }) => {
    recordEvent('judgment');
    const transcript: string = path.join(launch.consumer, 'judgment.jsonl');
    fs.writeFileSync(transcript, '');
    const capture: string = path.join(launch.consumer, '.temp/hook-capture');
    fs.mkdirSync(capture, { recursive: true });
    fs.writeFileSync(path.join(capture, 'result-judgment-proof.json'), JSON.stringify({ total_cost_usd: 0.12 }));
    return { argv: [], cwd: launch.consumer, session_id: 'judgment-proof', dispatches: [{
      session_id: 'judgment-proof', skill: 'write-satellite-content', handoff_path: '', tool_use_id: 'judgment-proof-tool',
      agent_id: 'judgment-proof-agent', child_transcript_path: transcript, dispatched_at: '', stopped_at: '',
    }] };
  },
  spawnBun: (args: string[], cwd: string) => {
    if (!args[0].endsWith('verify-network.ts')) return replay.spawnBun(args, cwd);
    recordEvent(!wrote ? 'verify-untouched' : (repaired ? 'verify-repaired' : 'verify-written'));
    const handoff: { id: string; inputs: { network_root: string }; outputs: { report_dir: string; log_path: string } } = JSON.parse(fs.readFileSync(args[2], 'utf8'));
    const network: string = replay.consumerPaths(cwd, 'fixture-network-2026-q1').artifactRoot;
    const named: string = 'site-3/our-story';
    const repairs: object[] = [
      { unit_id: 'site-3/home', kind: 'paragraphs', items: ['body_h1: recorded body'] },
      ...(wrote && !repaired ? [
        { unit_id: named, path: 'site-3/04-content/pages/our-story.md', spec_path: path.join(network, 'site-3/04-content/briefs/our-story.json'), group: 'site-3', kind: 'paragraphs', items: ['cross_site_heading_repeat: repeated heading on the named page'] },
        { unit_id: 'site-3/home', kind: 'paragraphs', items: ['body_h1: recorded body', 'cross_site_heading_repeat: repeated heading on the named page'] },
        { unit_id: 'site-4/water-heaters', kind: 'paragraphs', items: ['cross_site_heading_repeat: repeated heading on the named page'] },
      ] : []),
    ];
    fs.mkdirSync(handoff.outputs.report_dir, { recursive: true });
    fs.writeFileSync(path.join(handoff.outputs.report_dir, 'repairs.json'), JSON.stringify({ blueprint: 'satellite-network-v2', gate_handoff_id: handoff.id, output_dir: handoff.inputs.network_root, repairs }));
    const gateLog: string = path.join(cwd, handoff.outputs.log_path);
    fs.mkdirSync(path.dirname(gateLog), { recursive: true });
    fs.writeFileSync(gateLog, ['---', 'skill: write-satellite-content', 'result: DONE', 'coverage: complete', '---'].join('\\n'));
    return { code: 0, stdout: '', stderr: '' };
  },
}));
`);
  const result: ReturnType<typeof runRecorder> = runRecorder(root, 'site-3/our-story', ['--max-sessions', '4']);
  expect(result.stderr).toBe('');
  expect(result.code).toBe(0);
  expect(fs.readFileSync(path.join(root, 'events.jsonl'), 'utf8').trim().split('\n').map((line: string): string => JSON.parse(line) as string))
    .toEqual(['verify-untouched', 'batch', 'verify-written', 'repair', 'verify-repaired', 'judgment', 'verify-repaired']);
  // The recording landed: the named unit's write-back files exist with the
  // run's bytes, and only manifest/meta moved beside them. Its capture
  // command records the session limit the run was given.
  const meta: { capture_command: string[] } = JSON.parse(fs.readFileSync(path.join(root, fixtureRel, 'sites/site-3/04-content/recording-meta.json'), 'utf8'));
  expect(meta.capture_command).toContain('--max-sessions');
  expect(meta.capture_command).toContain('4');
}, 120_000);

// Residue variant: the post-repair round still flags an unnamed unit, so the
// gate refuses after the named repair ran — fixture bytes unchanged.
test('gate-after-repair: surviving novel outside findings refuse without fixture changes', (): void => {
  const root: string = recordingFixture(`
let wrote: boolean = false;
let repaired: boolean = false;
const tracePath: string = path.join(repo, '.claude/workflow/scripts/lib/session-trace.ts');
const traceModule = await import(tracePath);
mock.module(tracePath, () => ({ ...traceModule, checkChildTier: () => ({ pass: true, failure: null }) }));
mock.module(replayPath, () => ({ ...replay,
  advanceChecked: (cwd: string, from: string, _flag: string, _arg: string, to: string) => replay.advanceOrdinary(cwd, from, to),
  runBatchChunk: async () => { wrote = true; recordEvent('batch'); return []; },
  runRepairSession: async (consumer: { root: string }, _phase: string, _file: string, _events: object, sessions: object[]) => {
    repaired = true;
    recordEvent('repair');
    fs.writeFileSync(path.join(consumer.root, 'repair.jsonl'), '');
    const capture: string = path.join(consumer.root, '.temp/hook-capture');
    fs.mkdirSync(capture, { recursive: true });
    fs.writeFileSync(path.join(capture, 'result-repair-proof.json'), JSON.stringify({ total_cost_usd: 0.11 }));
    sessions.push({ argv: [], cwd: consumer.root, session_id: 'repair-proof', dispatches: [{
      session_id: 'repair-proof', skill: 'write-satellite-batch', handoff_path: '', tool_use_id: 'repair-proof-tool',
      agent_id: 'repair-proof-agent', child_transcript_path: path.join(consumer.root, 'repair.jsonl'), dispatched_at: '', stopped_at: '',
    }] });
  },
  launchChecked: refuseLaunch,
  spawnBun: (args: string[], cwd: string) => {
    if (!args[0].endsWith('verify-network.ts')) return replay.spawnBun(args, cwd);
    recordEvent(!wrote ? 'verify-untouched' : (repaired ? 'verify-repaired' : 'verify-written'));
    const handoff: { id: string; inputs: { network_root: string }; outputs: { report_dir: string; log_path: string } } = JSON.parse(fs.readFileSync(args[2], 'utf8'));
    const network: string = replay.consumerPaths(cwd, 'fixture-network-2026-q1').artifactRoot;
    const named: string = 'site-3/our-story';
    const repairs: object[] = [
      { unit_id: 'site-3/home', kind: 'paragraphs', items: ['body_h1: recorded body'] },
      ...(wrote && !repaired ? [
        { unit_id: named, path: 'site-3/04-content/pages/our-story.md', spec_path: path.join(network, 'site-3/04-content/briefs/our-story.json'), group: 'site-3', kind: 'paragraphs', items: ['cross_site_heading_repeat: repeated heading on the named page'] },
      ] : []),
      ...(wrote ? [
        { unit_id: 'site-3/home', kind: 'paragraphs', items: ['body_h1: recorded body', 'cross_site_heading_repeat: repeated heading on the named page'] },
        { unit_id: 'site-4/water-heaters', kind: 'paragraphs', items: ['cross_site_heading_repeat: repeated heading on the named page'] },
      ] : []),
    ];
    fs.mkdirSync(handoff.outputs.report_dir, { recursive: true });
    fs.writeFileSync(path.join(handoff.outputs.report_dir, 'repairs.json'), JSON.stringify({ blueprint: 'satellite-network-v2', gate_handoff_id: handoff.id, output_dir: handoff.inputs.network_root, repairs }));
    const gateLog: string = path.join(cwd, handoff.outputs.log_path);
    fs.mkdirSync(path.dirname(gateLog), { recursive: true });
    fs.writeFileSync(gateLog, ['---', 'skill: write-satellite-content', 'result: DONE', 'coverage: complete', '---'].join('\\n'));
    return { code: 0, stdout: '', stderr: '' };
  },
}));
`);
  const before: Map<string, string> = fixtureBytes(root);
  const result: ReturnType<typeof runRecorder> = runRecorder(root, 'site-3/our-story', ['--max-sessions', '4']);
  expect(result.code).toBe(1);
  expect(result.stderr).toContain('new findings outside named units');
  const events: string[] = fs.readFileSync(path.join(root, 'events.jsonl'), 'utf8').trim().split('\n').map((line: string): string => JSON.parse(line) as string);
  expect(events).toEqual(['verify-untouched', 'batch', 'verify-written', 'repair', 'verify-repaired']);
  expect(fixtureBytes(root)).toEqual(before);
}, 120_000);

test('D14: carry recorded unrelated copy findings and repair only named members of a mixed finding', async (): Promise<void> => {
  const { scopeCopyReview } = await import('../../workflow/scripts/record-fixture-weave');
  type CopyFinding = ReturnType<typeof scopeCopyReview>['carried'][number];
  type RepairEntry = ReturnType<typeof scopeCopyReview>['entries'][number];
  const recorded: { findings: CopyFinding[] } = JSON.parse(fs.readFileSync(path.join(import.meta.dir, 'fixtures/fixture-weave-recorder/copy-verdict.json'), 'utf8'));
  const entriesFor = (findings: CopyFinding[]): RepairEntry[] => findings.flatMap((finding: CopyFinding): RepairEntry[] => finding.pages
    .filter((page): boolean => page.site_id === 'site-3')
    .map((page): RepairEntry => ({ unit_id: page.site_id + '/' + page.slug, kind: 'paragraphs', items: ['cross_site_copy_review: ' + finding.finding] })));
  const named: ReadonlySet<string> = new Set(['site-3/our-story']);
  const carried: ReturnType<typeof scopeCopyReview> = scopeCopyReview(entriesFor(recorded.findings), recorded.findings, named);
  expect(carried.entries).toEqual([]);
  expect(carried.carried).toEqual(recorded.findings);

  const mixed: CopyFinding = { finding: 'The named page repeats an unnamed page.', pages: [
    { ...recorded.findings[0].pages[0], site_id: 'site-3', slug: 'our-story' },
    recorded.findings[0].pages[0],
  ] };
  const findings: CopyFinding[] = [...recorded.findings, mixed];
  const scoped: ReturnType<typeof scopeCopyReview> = scopeCopyReview(entriesFor(findings), findings, named);
  expect(scoped.entries.map((entry: RepairEntry): string => entry.unit_id)).toEqual(['site-3/our-story']);
  expect(scoped.carried).toEqual(recorded.findings);
  const mechanical: RepairEntry = { unit_id: 'site-3/home', kind: 'paragraphs', items: ['body_h1: recorded body'] };
  expect(scopeCopyReview([...entriesFor(findings), mechanical], findings, named).entries).toContainEqual(mechanical);
});

test('F3: chrome-only recording reaches the real chrome repair handoff without page sessions', (): void => {
  const root: string = recordingFixture(`
mock.module(replayPath, () => ({ ...replay,
  runBatchChunk: refuseLaunch,
  launchChecked: refuseLaunch,
  runRepairSession: async (_consumer: object, _phase: string, file: string) => {
    const handoff: { work: { items: { unit_id: string }[] } } = JSON.parse(fs.readFileSync(file, 'utf8'));
    recordEvent(JSON.stringify(handoff.work.items.map((item) => item.unit_id)));
    throw new Error('PROOF_CHROME_REPAIR_REACHED');
  },
}));
`);
  const before: Map<string, string> = fixtureBytes(root);
  const result: ReturnType<typeof runRecorder> = runRecorder(root, 'site-3/chrome', ['--max-sessions', '4']);
  expect(result.code).toBe(1);
  expect(result.stderr).toContain('PROOF_CHROME_REPAIR_REACHED');
  expect(fs.readFileSync(path.join(root, 'events.jsonl'), 'utf8').trim().split('\n').map((line: string): string => JSON.parse(line) as string))
    .toEqual(['["site-3/chrome"]']);
  expect(fixtureBytes(root)).toEqual(before);
}, 120_000);

test('B-F3: a three-handoff copy repair launches within the shared batch pool and records nothing', (): void => {
  const root: string = recordingFixture(`
let wrote: boolean = false;
let judged: boolean = false;
const pages: { site_id: string; slug: string }[] = [
  { site_id: 'site-1', slug: 'awards-and-recognition' },
  { site_id: 'site-2', slug: 'licensed-bonded-and-insured' },
  { site_id: 'site-3', slug: 'our-story' },
];
mock.module(replayPath, () => ({ ...replay,
  advanceChecked: (cwd: string, from: string, _flag: string, _arg: string, to: string) => replay.advanceOrdinary(cwd, from, to),
  runBatchChunk: async () => { wrote = true; recordEvent('batch'); return []; },
  runRepairSession: async () => { recordEvent('repair-launched'); refuseLaunch(); },
  launchChecked: async (launch: { consumer: string }) => {
    judged = true;
    recordEvent('judgment');
    return { argv: [], cwd: launch.consumer, session_id: 'budget-proof', dispatches: [{ skill: 'write-satellite-content' }] };
  },
  spawnBun: (args: string[], cwd: string) => {
    if (!args[0].endsWith('verify-network.ts')) return replay.spawnBun(args, cwd);
    const handoff: { id: string; inputs: { network_root: string }; outputs: { report_dir: string; log_path: string } } = JSON.parse(fs.readFileSync(args[2], 'utf8'));
    const network: string = replay.consumerPaths(cwd, 'fixture-network-2026-q1').artifactRoot;
    fs.writeFileSync(path.join(network, '00-network/copy-evidence.json'), JSON.stringify({ evidence_sha256: 'budget-proof', sites: [] }));
    fs.writeFileSync(path.join(network, '00-network/copy-verdict.json'), JSON.stringify({ findings: [{ finding: 'Repeated copy across the named about pages.', pages }] }));
    const repairs: { unit_id: string; path: string; spec_path: string; group: string; kind: string; items: string[] }[] = wrote && judged
      ? pages.map((page) => ({ unit_id: page.site_id + '/' + page.slug, path: page.site_id + '/04-content/pages/' + page.slug + '.md', spec_path: path.join(network, page.site_id, '04-content/briefs', page.slug + '.json'), group: page.site_id, kind: 'paragraphs', items: ['cross_site_copy_review: Repeated copy across the named about pages.'] }))
      : [];
    fs.mkdirSync(handoff.outputs.report_dir, { recursive: true });
    fs.writeFileSync(path.join(handoff.outputs.report_dir, 'repairs.json'), JSON.stringify({ blueprint: 'satellite-network-v2', gate_handoff_id: handoff.id, output_dir: handoff.inputs.network_root, repairs }));
    const gateLog: string = path.join(cwd, handoff.outputs.log_path);
    fs.mkdirSync(path.dirname(gateLog), { recursive: true });
    fs.writeFileSync(gateLog, ['---', 'skill: write-satellite-content', 'result: DONE', 'coverage: complete', '---'].join('\\n'));
    return { code: 0, stdout: '', stderr: '' };
  },
}));
`);
  const before: Map<string, string> = fixtureBytes(root);
  const result: ReturnType<typeof runRecorder> = runRecorder(root, 'site-1/awards-and-recognition,site-2/licensed-bonded-and-insured,site-3/our-story', ['--max-sessions', '24']);
  expect(result.code).toBe(1);
  expect(result.stderr).toContain('UNEXPECTED_PAID_LAUNCH');
  const events: string[] = fs.readFileSync(path.join(root, 'events.jsonl'), 'utf8').trim().split('\n').map((line: string): string => JSON.parse(line) as string);
  expect(events).toEqual(['batch', 'judgment', 'repair-launched']);
  expect(fixtureBytes(root)).toEqual(before);
}, 120_000);

test('F2: baseline residue still requires copy judgment and a verifying rerun before recording', (): void => {
  const root: string = recordingFixture(`
let wrote: boolean = false;
let judged: boolean = false;
const tracePath: string = path.join(repo, '.claude/workflow/scripts/lib/session-trace.ts');
const traceModule = await import(tracePath);
mock.module(tracePath, () => ({ ...traceModule, checkChildTier: () => ({ pass: true, failure: null }) }));
mock.module(replayPath, () => ({ ...replay,
  advanceChecked: (cwd: string, from: string, _flag: string, _arg: string, to: string) => replay.advanceOrdinary(cwd, from, to),
  runBatchChunk: async () => { wrote = true; recordEvent('batch'); return []; },
  runRepairSession: refuseLaunch,
  launchChecked: async (launch: { consumer: string }) => {
    const paths = replay.consumerPaths(launch.consumer, 'fixture-network-2026-q1');
    const handoff: string = path.join(paths.handoffDir, 'content-verify-copy-judgment-1.json');
    const code: string = 'const m=await import(' + JSON.stringify(path.join(repo, '.claude/hooks/validation/validate-handoff-schema.ts')) + ');'
      + 'const fs=await import("node:fs");const file=' + JSON.stringify(handoff) + ';'
      + 'const result=m.validateHandoffSchema(JSON.parse(fs.readFileSync(file,"utf8")),"write-satellite-content",m.createHandoffValidationContext(undefined,{handoffPath:file}));'
      + 'if(!result.valid){console.error(JSON.stringify(result.errors));process.exit(1);}';
    const validation = replay.spawnBun(['-e', code], launch.consumer);
    if (validation.code !== 0) throw new Error(validation.stdout + validation.stderr);
    judged = true;
    recordEvent('judgment');
    const transcript: string = path.join(launch.consumer, 'judgment.jsonl');
    fs.writeFileSync(transcript, '');
    const capture: string = path.join(launch.consumer, '.temp/hook-capture');
    fs.mkdirSync(capture, { recursive: true });
    fs.writeFileSync(path.join(capture, 'result-copy-proof.json'), JSON.stringify({ total_cost_usd: 0.37 }));
    return { argv: [], cwd: launch.consumer, session_id: 'copy-proof', dispatches: [{
      session_id: 'copy-proof', skill: 'write-satellite-content', handoff_path: '', tool_use_id: 'copy-proof-tool',
      agent_id: 'copy-proof-agent', child_transcript_path: transcript, dispatched_at: '', stopped_at: '',
    }] };
  },
  spawnBun: (args: string[], cwd: string) => {
    if (!args[0].endsWith('verify-network.ts')) return replay.spawnBun(args, cwd);
    recordEvent(wrote ? (judged ? 'verify-judged' : 'verify-written') : 'verify-untouched');
    const handoff = JSON.parse(fs.readFileSync(args[2], 'utf8'));
    const network: string = replay.consumerPaths(cwd, 'fixture-network-2026-q1').artifactRoot;
    fs.writeFileSync(path.join(network, '00-network/copy-evidence.json'), JSON.stringify({ evidence_sha256: 'copy-proof-evidence', sites: [] }));
    const copy: { findings: { finding: string; pages: { site_id: string; slug: string }[] }[] } = judged
      ? JSON.parse(fs.readFileSync(path.join(repo, '.claude/hooks/tests/fixtures/fixture-weave-recorder/copy-verdict.json'), 'utf8'))
      : { findings: [] };
    if (judged) fs.writeFileSync(path.join(network, '00-network/copy-verdict.json'), JSON.stringify({ ...copy, bound_evidence_sha256: 'copy-proof-evidence' }));
    const units: string[] = [...new Set(['site-3/home', ...copy.findings.flatMap((finding) => finding.pages.filter((page) => page.site_id === 'site-3').map((page) => page.site_id + '/' + page.slug))])];
    const repairs = units.map((unit: string) => ({ unit_id: unit, kind: 'paragraphs', items: [
      ...(unit === 'site-3/home' ? ['body_h1: recorded body'] : []),
      ...copy.findings.filter((finding) => finding.pages.some((page) => page.site_id + '/' + page.slug === unit)).map((finding) => 'cross_site_copy_review: ' + finding.finding),
    ] }));
    fs.mkdirSync(handoff.outputs.report_dir, { recursive: true });
    fs.writeFileSync(path.join(handoff.outputs.report_dir, 'repairs.json'), JSON.stringify({ repairs }));
    return { code: 0, stdout: '', stderr: '' };
  },
}));
`);
  const before: Map<string, string> = fixtureBytes(root);
  const result: ReturnType<typeof runRecorder> = runRecorder(root, 'site-3/our-story', ['--max-sessions', '4']);
  expect(result.stderr).toBe('');
  expect(result.code).toBe(0);
  expect(fs.readFileSync(path.join(root, 'events.jsonl'), 'utf8').trim().split('\n').map((line: string): string => JSON.parse(line) as string))
    .toEqual(['verify-untouched', 'batch', 'verify-written', 'judgment', 'verify-judged']);
  const meta: { copy_judgment_sessions: number; total_cost_usd: number; carried_copy_findings: CopyFinding[] } = JSON.parse(fs.readFileSync(path.join(root, fixtureRel, 'sites/site-3/04-content/recording-meta.json'), 'utf8'));
  expect(meta.copy_judgment_sessions).toBe(1);
  expect(meta.total_cost_usd).toBe(0.37);
  const recordedCopy: { findings: CopyFinding[] } = JSON.parse(fs.readFileSync(path.join(import.meta.dir, 'fixtures/fixture-weave-recorder/copy-verdict.json'), 'utf8'));
  expect(meta.carried_copy_findings).toEqual(recordedCopy.findings);
  const after: Map<string, string> = fixtureBytes(root);
  for (const [file, hash] of before) {
    // about-identity-title: the named unit's write-back files legitimately
    // move when the regenerated inputs differ from the recording — the about
    // brief's title now carries the identity about_title. Keep-set files and
    // other units' write-backs still compare byte-for-byte.
    const writeBack = /\/(briefs|pages|evidence)\/our-story\.(json|md)$/.test(file);
    if (!file.endsWith('/weave-manifest.json') && !file.endsWith('/recording-meta.json') && !writeBack) expect(after.get(file)).toBe(hash);
  }
}, 120_000);

// weave-recorder-session-limit: helpers and criterion-3 deliberate breaks.
// Each case runs the real recorder under the mock seams and proves the run
// launches exactly --max-sessions sessions, the next one never starts, and
// the scratch consumer and fixture tree are untouched. runBun stays real
// (advanceOrdinary reaches it internally); only the create-emission label is
// stubbed so the case controls how many create handoffs exist.

function events(root: string): string[] {
  const file: string = path.join(root, 'events.jsonl');
  if (!fs.existsSync(file)) return [];
  return fs.readFileSync(file, 'utf8').trim().split('\n').map((line: string): string => JSON.parse(line) as string);
}

function scratchRoot(stdout: string): string {
  return stdout.match(/^.*scratch root: (\S+)/m)?.[1] ?? '';
}

test('session limit trips on a create batch over the limit', (): void => {
  const root: string = recordingFixture(`
const tracePath: string = path.join(repo, '.claude/workflow/scripts/lib/session-trace.ts');
const traceModule = await import(tracePath);
mock.module(tracePath, () => ({ ...traceModule,
  checkChildTier: () => ({ pass: true, failure: null }),
  launchSkillSessionAsync: async () => {
    recordEvent('batch');
    return { done: Promise.resolve({ argv: [], cwd: '', session_id: 'stub-batch', dispatches: [] }) };
  },
}));
mock.module(replayPath, () => ({ ...replay,
  advanceChecked: (cwd: string, from: string, _flag: string, _arg: string, to: string) => replay.advanceOrdinary(cwd, from, to),
  runBatchChunk: async (_c: object, _p: object, _ph: string, jobs: object[], seams: { launch: (job: object) => Promise<unknown> }) => {
    for (const job of jobs) await seams.launch(job);
    return [];
  },
  runRepairSession: async () => { recordEvent('repair'); refuseLaunch(); },
  launchChecked: async () => { recordEvent('judgment'); refuseLaunch(); },
  runBun: (args: string[], cwd: string, label: string) => {
    if (label === 'batch-lane create round-2') {
      const roundDir: string = path.join(replay.consumerPaths(cwd, 'fixture-network-2026-q1').controlRoot, 'content-handoffs', 'round-2');
      fs.mkdirSync(roundDir, { recursive: true });
      fs.writeFileSync(path.join(roundDir, 'a.json'), '{}');
      fs.writeFileSync(path.join(roundDir, 'b.json'), '{}');
      return { code: 0, stdout: '', stderr: '' };
    }
    return replay.runBun(args, cwd, label);
  },
  spawnBun: (args: string[], cwd: string) => {
    if (!args[0].endsWith('verify-network.ts')) return replay.spawnBun(args, cwd);
    recordEvent('verify');
    const handoff = JSON.parse(fs.readFileSync(args[2], 'utf8'));
    fs.mkdirSync(handoff.outputs.report_dir, { recursive: true });
    fs.writeFileSync(path.join(handoff.outputs.report_dir, 'repairs.json'), JSON.stringify({ repairs: [] }));
    return { code: 0, stdout: '', stderr: '' };
  },
}));
`);
  const before: Map<string, string> = fixtureBytes(root);
  const result: ReturnType<typeof runRecorder> = runRecorder(root, 'site-3/our-story', ['--max-sessions', '1']);
  expect(result.code).toBe(1);
  expect(result.stderr).toContain('session guard: session 2 exceeds --max-sessions 1');
  expect(events(root)).toEqual(['verify', 'batch']);
  expect(fs.existsSync(scratchRoot(result.stdout))).toBe(false);
  expect(fixtureBytes(root)).toEqual(before);
}, 120_000);

test('session limit trips on a repair batch over the limit', (): void => {
  const root: string = recordingFixture(`
const tracePath: string = path.join(repo, '.claude/workflow/scripts/lib/session-trace.ts');
const traceModule = await import(tracePath);
mock.module(tracePath, () => ({ ...traceModule,
  checkChildTier: () => ({ pass: true, failure: null }),
  launchSkillSessionAsync: async () => {
    recordEvent('batch');
    return { done: Promise.resolve({ argv: [], cwd: '', session_id: 'stub-batch', dispatches: [] }) };
  },
}));
mock.module(replayPath, () => ({ ...replay,
  advanceChecked: (cwd: string, from: string, _flag: string, _arg: string, to: string) => replay.advanceOrdinary(cwd, from, to),
  runBatchChunk: async (_c: object, _p: object, _ph: string, jobs: object[], seams: { launch: (job: object) => Promise<unknown> }) => {
    for (const job of jobs) await seams.launch(job);
    return [];
  },
  runRepairSession: async () => { recordEvent('repair'); refuseLaunch(); },
  launchChecked: async () => { recordEvent('judgment'); refuseLaunch(); },
  runBun: (args: string[], cwd: string, label: string) => {
    if (label === 'batch-lane create round-2') {
      const roundDir: string = path.join(replay.consumerPaths(cwd, 'fixture-network-2026-q1').controlRoot, 'content-handoffs', 'round-2');
      fs.mkdirSync(roundDir, { recursive: true });
      fs.writeFileSync(path.join(roundDir, 'a.json'), '{}');
      return { code: 0, stdout: '', stderr: '' };
    }
    return replay.runBun(args, cwd, label);
  },
  spawnBun: (args: string[], cwd: string) => {
    if (!args[0].endsWith('verify-network.ts')) return replay.spawnBun(args, cwd);
    recordEvent('verify');
    const handoff: { id: string; inputs: { network_root: string }; outputs: { report_dir: string; log_path: string } } = JSON.parse(fs.readFileSync(args[2], 'utf8'));
    const network: string = replay.consumerPaths(cwd, 'fixture-network-2026-q1').artifactRoot;
    const repairs: object[] = args[2].endsWith('content-verify-baseline.json')
      ? []
      : [{ unit_id: 'site-3/our-story', path: 'site-3/04-content/pages/our-story.md', spec_path: path.join(network, 'site-3/04-content/briefs/our-story.json'), group: 'site-3', kind: 'paragraphs', items: ['body_h1: flagged once'] }];
    fs.mkdirSync(handoff.outputs.report_dir, { recursive: true });
    fs.writeFileSync(path.join(handoff.outputs.report_dir, 'repairs.json'), JSON.stringify({ blueprint: 'satellite-network-v2', gate_handoff_id: handoff.id, output_dir: handoff.inputs.network_root, repairs }));
    const gateLog: string = path.join(cwd, handoff.outputs.log_path);
    fs.mkdirSync(path.dirname(gateLog), { recursive: true });
    fs.writeFileSync(gateLog, ['---', 'skill: write-satellite-content', 'result: DONE', 'coverage: complete', '---'].join('\\n'));
    return { code: 0, stdout: '', stderr: '' };
  },
}));
`);
  const before: Map<string, string> = fixtureBytes(root);
  const result: ReturnType<typeof runRecorder> = runRecorder(root, 'site-3/our-story', ['--max-sessions', '1']);
  expect(result.code).toBe(1);
  expect(result.stderr).toContain('session guard: session 2 exceeds --max-sessions 1');
  expect(events(root)).toEqual(['verify', 'batch', 'verify']);
  expect(fs.existsSync(scratchRoot(result.stdout))).toBe(false);
  expect(fixtureBytes(root)).toEqual(before);
}, 120_000);

test('session limit trips on a copy judgment over the limit', (): void => {
  const root: string = recordingFixture(`
const tracePath: string = path.join(repo, '.claude/workflow/scripts/lib/session-trace.ts');
const traceModule = await import(tracePath);
mock.module(tracePath, () => ({ ...traceModule,
  checkChildTier: () => ({ pass: true, failure: null }),
  launchSkillSessionAsync: async () => {
    recordEvent('batch');
    return { done: Promise.resolve({ argv: [], cwd: '', session_id: 'stub-batch', dispatches: [] }) };
  },
}));
mock.module(replayPath, () => ({ ...replay,
  advanceChecked: (cwd: string, from: string, _flag: string, _arg: string, to: string) => replay.advanceOrdinary(cwd, from, to),
  runBatchChunk: async (_c: object, _p: object, _ph: string, jobs: object[], seams: { launch: (job: object) => Promise<unknown> }) => {
    for (const job of jobs) await seams.launch(job);
    return [];
  },
  runRepairSession: async () => { recordEvent('repair'); refuseLaunch(); },
  launchChecked: async (launch: { consumer: string }) => {
    recordEvent('judgment');
    return { argv: [], cwd: launch.consumer, session_id: 'judgment-proof', dispatches: [{ skill: 'write-satellite-content' }] };
  },
  runBun: (args: string[], cwd: string, label: string) => {
    if (label === 'batch-lane create round-2') {
      const roundDir: string = path.join(replay.consumerPaths(cwd, 'fixture-network-2026-q1').controlRoot, 'content-handoffs', 'round-2');
      fs.mkdirSync(roundDir, { recursive: true });
      fs.writeFileSync(path.join(roundDir, 'a.json'), '{}');
      return { code: 0, stdout: '', stderr: '' };
    }
    return replay.runBun(args, cwd, label);
  },
  spawnBun: (args: string[], cwd: string) => {
    if (!args[0].endsWith('verify-network.ts')) return replay.spawnBun(args, cwd);
    recordEvent('verify');
    const handoff = JSON.parse(fs.readFileSync(args[2], 'utf8'));
    fs.mkdirSync(handoff.outputs.report_dir, { recursive: true });
    if (args[2].endsWith('content-verify-gate-2.json')) {
      return { code: 1, stdout: '', stderr: 'COPY_VERDICT_MISSING: no copy-verdict.json' };
    }
    fs.writeFileSync(path.join(handoff.outputs.report_dir, 'repairs.json'), JSON.stringify({ repairs: [] }));
    return { code: 0, stdout: '', stderr: '' };
  },
}));
`);
  const before: Map<string, string> = fixtureBytes(root);
  const result: ReturnType<typeof runRecorder> = runRecorder(root, 'site-3/our-story', ['--max-sessions', '2']);
  expect(result.code).toBe(1);
  expect(result.stderr).toContain('session guard: session 3 exceeds --max-sessions 2');
  expect(events(root)).toEqual(['verify', 'batch', 'verify', 'judgment', 'verify']);
  expect(fs.existsSync(scratchRoot(result.stdout))).toBe(false);
  expect(fixtureBytes(root)).toEqual(before);
}, 120_000);

// Criterion 5: the copy-judgment ceiling still stops a run at 2 judgments
// when --max-sessions is set higher (24). Two judgments launch; the third
// refuses on the existing bound.
test('judgment ceiling stops a third copy judgment above the session limit', (): void => {
  const root: string = recordingFixture(`
const tracePath: string = path.join(repo, '.claude/workflow/scripts/lib/session-trace.ts');
const traceModule = await import(tracePath);
mock.module(tracePath, () => ({ ...traceModule,
  checkChildTier: () => ({ pass: true, failure: null }),
  launchSkillSessionAsync: async () => {
    recordEvent('batch');
    return { done: Promise.resolve({ argv: [], cwd: '', session_id: 'stub-batch', dispatches: [] }) };
  },
}));
mock.module(replayPath, () => ({ ...replay,
  advanceChecked: (cwd: string, from: string, _flag: string, _arg: string, to: string) => replay.advanceOrdinary(cwd, from, to),
  runBatchChunk: async (_c: object, _p: object, _ph: string, jobs: object[], seams: { launch: (job: object) => Promise<unknown> }) => {
    for (const job of jobs) await seams.launch(job);
    return [];
  },
  runRepairSession: async () => { recordEvent('repair'); refuseLaunch(); },
  launchChecked: async (launch: { consumer: string }) => {
    recordEvent('judgment');
    return { argv: [], cwd: launch.consumer, session_id: 'judgment-proof', dispatches: [{ skill: 'write-satellite-content' }] };
  },
  runBun: (args: string[], cwd: string, label: string) => {
    if (label === 'batch-lane create round-2') {
      const roundDir: string = path.join(replay.consumerPaths(cwd, 'fixture-network-2026-q1').controlRoot, 'content-handoffs', 'round-2');
      fs.mkdirSync(roundDir, { recursive: true });
      fs.writeFileSync(path.join(roundDir, 'a.json'), '{}');
      return { code: 0, stdout: '', stderr: '' };
    }
    return replay.runBun(args, cwd, label);
  },
  spawnBun: (args: string[], cwd: string) => {
    if (!args[0].endsWith('verify-network.ts')) return replay.spawnBun(args, cwd);
    recordEvent('verify');
    const handoff = JSON.parse(fs.readFileSync(args[2], 'utf8'));
    fs.mkdirSync(handoff.outputs.report_dir, { recursive: true });
    if (args[2].endsWith('content-verify-baseline.json') || args[2].endsWith('content-verify-gate-1.json')) {
      fs.writeFileSync(path.join(handoff.outputs.report_dir, 'repairs.json'), JSON.stringify({ repairs: [] }));
      return { code: 0, stdout: '', stderr: '' };
    }
    return { code: 1, stdout: '', stderr: 'COPY_VERDICT_MISSING: no copy-verdict.json' };
  },
}));
`);
  const before: Map<string, string> = fixtureBytes(root);
  const result: ReturnType<typeof runRecorder> = runRecorder(root, 'site-3/our-story', ['--max-sessions', '24']);
  expect(result.code).toBe(1);
  expect(result.stderr).toContain('session guard: copy judgment session 3 exceeds bound 2');
  expect(events(root)).toEqual(['verify', 'batch', 'verify', 'judgment', 'verify', 'judgment', 'verify']);
  expect(fs.existsSync(scratchRoot(result.stdout))).toBe(false);
  expect(fixtureBytes(root)).toEqual(before);
}, 120_000);

// verify-reviews-repairs criterion 6 second half: the recorder end to end
// with verify-network.ts unmocked — a real gate over the recorded network.
// Only the copy judgment session is mocked (writing the pass verdict bound
// to the evidence sha the real gate just wrote); prep creates the record
// and the skip seal fills it, so the consumer copy-review.json ends with
// real entries keyed <site>/<slug>.
test('recorder with real verify-network leaves a sealed copy-review record', (): void => {
  const root: string = recordingFixture(`
const tracePath: string = path.join(repo, '.claude/workflow/scripts/lib/session-trace.ts');
const traceModule = await import(tracePath);
mock.module(tracePath, () => ({ ...traceModule, checkChildTier: () => ({ pass: true, failure: null }) }));
mock.module(replayPath, () => ({ ...replay,
  advanceChecked: (cwd: string, from: string, _flag: string, _arg: string, to: string) => replay.advanceOrdinary(cwd, from, to),
  runBatchChunk: async () => { recordEvent('batch'); return []; },
  runRepairSession: refuseLaunch,
  launchChecked: async (launch: { consumer: string }) => {
    recordEvent('judgment');
    const network: string = replay.consumerPaths(launch.consumer, 'fixture-network-2026-q1').artifactRoot;
    const evidenceFile: string = path.join(network, '00-network/copy-evidence.json');
    const evidence = JSON.parse(fs.readFileSync(evidenceFile, 'utf8')) as { evidence_sha256?: string };
    fs.writeFileSync(path.join(network, '00-network/copy-verdict.json'), JSON.stringify({
      _schema_version: '1.0.0',
      verdict: 'pass',
      bound_evidence_sha256: evidence.evidence_sha256,
      provenance: 'hand-written',
      findings: [],
    }, null, 2) + '\\n');
    const transcript: string = path.join(launch.consumer, 'judgment.jsonl');
    fs.writeFileSync(transcript, '');
    const capture: string = path.join(launch.consumer, '.temp/hook-capture');
    fs.mkdirSync(capture, { recursive: true });
    fs.writeFileSync(path.join(capture, 'result-copy-proof.json'), JSON.stringify({ total_cost_usd: 0.01 }));
    return { argv: [], cwd: launch.consumer, session_id: 'copy-proof', dispatches: [{
      session_id: 'copy-proof', skill: 'write-satellite-content', handoff_path: '', tool_use_id: 'copy-proof-tool',
      agent_id: 'copy-proof-agent', child_transcript_path: transcript, dispatched_at: '', stopped_at: '',
    }] };
  },
}));
`);
  const result: ReturnType<typeof runRecorder> = runRecorder(root, 'site-3/our-story', ['--max-sessions', '4']);
  expect(result.stderr).toBe('');
  expect(result.code).toBe(0);
  // The scratch consumer is removed after the run, so the proof rides the
  // seal command's own stdout line: seal-copy-review prints COPY_REVIEW_SEALED
  // <n> only after writing n entries keyed <site>/<slug> through the real
  // proof chain (check passes, DONE+complete log, evidence check per page).
  const sealLines: string[] = result.stdout.split('\n').filter((line) => line.startsWith('COPY_REVIEW_SEALED '));
  expect(sealLines.length, 'the skip seal ran at least once: ' + result.stdout.slice(-800)).toBeGreaterThan(0);
  expect(sealLines.some((line) => /COPY_REVIEW_SEALED [1-9]/.test(line)), 'the seal wrote a non-empty entry set: ' + sealLines.join(' | ')).toBe(true);
}, 120_000);

// review-B.md F2, verify-reviews-repairs check.fix exception 2: the verify
// loop reruns the real gate after a body-changing repair, and the initial
// weave-verify seal keys entries on the pre-repair body hash — the rerun's
// review-due halt (VERIFY_COPY_REVIEW_DUE) is fatal in runVerifyRound unless
// the recorder re-seals. Plant+clear pair: the create-write mock prepends one
// unique h1 line to site-3/our-story.md's body (restamping evidence hashes,
// or finalize's unstamped-evidence preflight halts); the real verify's
// body_h1 check flags exactly that unit deterministically — unique lowercase
// text, no digits, so no cross-site, claim or proper-noun check can join in.
// The repair mock removes exactly the planted bytes (inverse insertion, so
// the page restores its recorded bytes) and restamps evidence again. The
// pre-fix run dies at the gate-2 rerun; the fixed run re-seals, routes the
// verdict-needed round to the one judgment and accepts at gate-3.
test('review-B F2: a body-changing repair reseals the copy review before the real verify rerun', (): void => {
  const root: string = recordingFixture(`
const tracePath: string = path.join(repo, '.claude/workflow/scripts/lib/session-trace.ts');
const traceModule = await import(tracePath);
mock.module(tracePath, () => ({ ...traceModule, checkChildTier: () => ({ pass: true, failure: null }) }));
const cryptoX = await import('node:crypto');
const contractPath: string = path.join(repo, '.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts');
const contractModule = await import(contractPath);
const sha256t = (text: string): string => cryptoX.createHash('sha256').update(text).digest('hex');
const H1_LINE: string = '# weave recorder repair lane seed defect';
const pageRel: string = 'site-3/04-content/pages/our-story.md';
const evidenceRel: string = 'site-3/04-content/evidence/our-story.json';
const editBody = (consumerRoot: string, remove: boolean): void => {
  const net: string = replay.consumerPaths(consumerRoot, 'fixture-network-2026-q1').artifactRoot;
  const pageFile: string = path.join(net, pageRel);
  const raw: string = fs.readFileSync(pageFile, 'utf8');
  const fenceEnd: number = raw.indexOf('\\n---\\n', 3) + '\\n---\\n'.length;
  if (fenceEnd < '\\n---\\n'.length) throw new Error('frontmatter fence not found');
  const head: string = raw.slice(0, fenceEnd);
  const body: string = raw.slice(fenceEnd);
  const planted: string = '\\n' + H1_LINE + '\\n\\n';
  let next: string;
  if (!remove) {
    next = head + planted + body;
  } else {
    if (!body.startsWith(planted)) throw new Error('planted h1 not found at body start');
    next = head + body.slice(planted.length);
  }
  fs.writeFileSync(pageFile, next);
  const bodyHash: string = sha256t(contractModule.parseMarkdownDocument(next).body);
  const evidenceFile: string = path.join(net, evidenceRel);
  const evidence = JSON.parse(fs.readFileSync(evidenceFile, 'utf8'));
  evidence.generation.body_sha256 = bodyHash;
  evidence.anchor_judgments_body_sha256 = bodyHash;
  fs.writeFileSync(evidenceFile, JSON.stringify(evidence, null, 2) + '\\n');
};
mock.module(replayPath, () => ({ ...replay,
  advanceChecked: (cwd: string, from: string, _flag: string, _arg: string, to: string) => replay.advanceOrdinary(cwd, from, to),
  runBatchChunk: async (consumer: { root: string }) => {
    recordEvent('batch');
    editBody(consumer.root, false);
    recordEvent('planted');
    return [];
  },
  runRepairSession: async (consumer: { root: string }, _phase: string, file: string, _events: object, sessions: object[]) => {
    const handoff: { work: { items: { unit_id: string }[] } } = JSON.parse(fs.readFileSync(file, 'utf8'));
    const ids: string[] = handoff.work.items.map((item) => item.unit_id);
    if (ids.join(',') !== 'site-3/our-story') throw new Error('repair handoff units: ' + ids.join(','));
    recordEvent('repair');
    editBody(consumer.root, true);
    recordEvent('cleared');
    fs.writeFileSync(path.join(consumer.root, 'repair.jsonl'), '');
    const capture: string = path.join(consumer.root, '.temp/hook-capture');
    fs.mkdirSync(capture, { recursive: true });
    fs.writeFileSync(path.join(capture, 'result-repair-proof.json'), JSON.stringify({ total_cost_usd: 0.11 }));
    sessions.push({ argv: [], cwd: consumer.root, session_id: 'repair-proof', dispatches: [{
      session_id: 'repair-proof', skill: 'write-satellite-batch', handoff_path: '', tool_use_id: 'repair-proof-tool',
      agent_id: 'repair-proof-agent', child_transcript_path: path.join(consumer.root, 'repair.jsonl'), dispatched_at: '', stopped_at: '',
    }] });
  },
  launchChecked: async (launch: { consumer: string }) => {
    recordEvent('judgment');
    const network: string = replay.consumerPaths(launch.consumer, 'fixture-network-2026-q1').artifactRoot;
    const evidenceFile: string = path.join(network, '00-network/copy-evidence.json');
    const evidence = JSON.parse(fs.readFileSync(evidenceFile, 'utf8')) as { evidence_sha256?: string };
    fs.writeFileSync(path.join(network, '00-network/copy-verdict.json'), JSON.stringify({
      _schema_version: '1.0.0',
      verdict: 'pass',
      bound_evidence_sha256: evidence.evidence_sha256,
      provenance: 'hand-written',
      findings: [],
    }, null, 2) + '\\n');
    const transcript: string = path.join(launch.consumer, 'judgment.jsonl');
    fs.writeFileSync(transcript, '');
    const capture: string = path.join(launch.consumer, '.temp/hook-capture');
    fs.mkdirSync(capture, { recursive: true });
    fs.writeFileSync(path.join(capture, 'result-copy-proof.json'), JSON.stringify({ total_cost_usd: 0.01 }));
    return { argv: [], cwd: launch.consumer, session_id: 'copy-proof', dispatches: [{
      session_id: 'copy-proof', skill: 'write-satellite-content', handoff_path: '', tool_use_id: 'copy-proof-tool',
      agent_id: 'copy-proof-agent', child_transcript_path: transcript, dispatched_at: '', stopped_at: '',
    }] };
  },
}));
`);
  const before: Map<string, string> = fixtureBytes(root);
  const result: ReturnType<typeof runRecorder> = runRecorder(root, 'site-3/our-story', ['--max-sessions', '4']);
  expect(result.stderr).toBe('');
  expect(result.code).toBe(0);
  // Judgment runs only after the repair wave: the post-repair rerun reached
  // the verdict gate instead of dying at the review-due halt.
  expect(fs.readFileSync(path.join(root, 'events.jsonl'), 'utf8').trim().split('\n').map((line: string): string => JSON.parse(line) as string))
    .toEqual(['batch', 'planted', 'repair', 'cleared', 'judgment']);
  // Two COPY_REVIEW_SEALED lines are the baseline and initial weave-verify
  // seals every run emits; the third is the post-repair reseal, which only
  // exists once the recorder re-seals before the verify rerun.
  const sealLines: string[] = result.stdout.split('\n').filter((line) => line.startsWith('COPY_REVIEW_SEALED '));
  expect(sealLines.length, 'initial seals plus the post-repair reseal: ' + result.stdout.slice(-800)).toBeGreaterThanOrEqual(3);
  // The repair is the exact inverse of the plant, so the page write-back
  // restores recorded bytes; briefs/evidence carry regenerated stamps (same
  // exceptions as the existing write-back comparisons). Verify accepted in
  // three gate rounds: findings, verdict-needed, accepted.
  const meta: { verify_gate_rounds: number } = JSON.parse(fs.readFileSync(path.join(root, fixtureRel, 'sites/site-3/04-content/recording-meta.json'), 'utf8'));
  expect(meta.verify_gate_rounds).toBe(3);
  const after: Map<string, string> = fixtureBytes(root);
  for (const [file, hash] of before) {
    const writeBack = /\/(briefs|pages|evidence)\/our-story\.(json|md)$/.test(file);
    if (!file.endsWith('/weave-manifest.json') && !file.endsWith('/recording-meta.json') && !writeBack) expect(after.get(file)).toBe(hash);
  }
}, 120_000);
