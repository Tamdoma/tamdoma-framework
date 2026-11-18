import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, expect, test } from 'bun:test';

const root: string = path.resolve(import.meta.dir, '../../..');
const scratch: string = fs.mkdtempSync(path.join(os.tmpdir(), 'recording-cleanup-'));
const fixtureDrivers: readonly string[] = [
  'csp-spine/scripts/capture.ts',
  'declared-surfaces/scripts/capture.ts',
  'finished-site-review/scripts/capture.ts',
  'gate-route-binding/scripts/record-build-verify.ts',
  'image-slot-assignment/scripts/capture.ts',
  'motion-probe-judgment/scripts/record.ts',
  'schema-spine/scripts/capture.ts',
  'video-intake/scripts/record.ts',
  'writer-proof/scripts/capture-writer-proof.ts',
];
const drivers: readonly string[] = [
  ...fixtureDrivers.map((driver: string): string => '.claude/hooks/tests/fixtures/' + driver),
  '.claude/workflow/scripts/run-shape-inline-trace.ts',
];

afterAll((): void => fs.rmSync(scratch, { recursive: true, force: true }));

function driverFunction(file: string, name: string): string {
  const source: string = fs.readFileSync(path.join(root, file), 'utf8');
  const match: RegExpMatchArray | null = source.match(new RegExp('^(?:export )?(?:async )?function ' + name + '\\([\\s\\S]*?^}', 'm'));
  if (match === null) throw new SyntaxError('Missing driver function ' + name + ' in ' + file);
  return match[0];
}

for (const [index, driver] of drivers.entries()) {
  test(driver + ' failure unwinds through cleanup', (): void => {
    const lane: string = path.join(scratch, String(index));
    fs.mkdirSync(lane);
    fs.writeFileSync(path.join(lane, 'installed.txt'), 'consumer');
    const runner: string = path.join(scratch, 'failure-' + index + '.ts');
    fs.writeFileSync(runner, [
      'import * as fs from "fs";',
      driverFunction(driver, 'fail'),
      'try { fail("proof output missing"); } finally { fs.rmSync(' + JSON.stringify(lane) + ', { recursive: true }); }',
    ].join('\n'));
    const result: ReturnType<typeof Bun.spawnSync> = Bun.spawnSync([process.execPath, runner], { stdout: 'pipe', stderr: 'pipe' });
    expect(result.exitCode).toBe(1);
    expect(fs.existsSync(lane)).toBe(false);
  });
}

for (const driver of ['record-mockup-bundle.ts', 'record-mockup-video.ts']) {
  test(driver + ' failed initialization disposes the acquired consumer', (): void => {
    const lane: string = path.join(scratch, driver);
    fs.mkdirSync(lane);
    fs.writeFileSync(path.join(lane, 'installed.txt'), 'consumer');
    const runner: string = path.join(scratch, 'seed-' + driver);
    fs.writeFileSync(runner, [
      'import * as fs from "fs";',
      'const ROOT = "source", CONSUMER = ' + JSON.stringify(lane) + ', CHAR_NL = "\\n";',
      'const runGit = () => "", log = () => {}, fail = (message: string): never => { throw new Error(message); };',
      'async function createAcceptanceConsumer() { return { dispose() { fs.rmSync(CONSUMER, { recursive: true }); } }; }',
      'async function rematerializeConsumer() { throw new Error("ffmpeg seed failed"); }',
      driverFunction('.claude/workflow/scripts/' + driver, 'buildConsumer'),
      'await buildConsumer();',
    ].join('\n'));
    const result: ReturnType<typeof Bun.spawnSync> = Bun.spawnSync([process.execPath, runner], { stdout: 'pipe', stderr: 'pipe' });
    expect(result.exitCode).toBe(1);
    expect(result.stderr!.toString()).toContain('ffmpeg seed failed');
    expect(fs.existsSync(lane)).toBe(false);
  });
}

test('successful composition capture reports evidence that survives disposal', (): void => {
  const source: string = '.claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts';
  const project: string = path.join(scratch, 'success-source');
  const lane: string = path.join(scratch, 'success-consumer');
  const runner: string = path.join(scratch, 'success.ts');
  fs.mkdirSync(project);
  fs.mkdirSync(lane);
  fs.writeFileSync(runner, [
    'import * as fs from "fs"; import * as path from "path";',
    'const ROOT = ' + JSON.stringify(project) + ', CONSUMER = ' + JSON.stringify(lane) + ';',
    'const REC_REL = "recordings", FAMILY_REL = "family", SPINE_TMP = "runtime", LAUNCH = {};',
    'const spawnSync = () => ({ stdout: "fixture-version" }), execFileSync = () => "fixture-revision";',
    'async function buildConsumer() { return { dispose() { fs.rmSync(CONSUMER, { recursive: true }); } }; }',
    'async function runSession() { const file = path.join(CONSUMER, SPINE_TMP, "out-composer/templates/service.json"); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify({ template: "service" })); }',
    ...['fail', 'writeJson', 'copyFile', 'copyDir', 'seedFamilyConsumer', 'stage2'].map((name: string): string => driverFunction(source, name)),
    'await stage2();',
  ].join('\n'));
  const result: ReturnType<typeof Bun.spawnSync> = Bun.spawnSync([process.execPath, runner], { stdout: 'pipe', stderr: 'pipe' });
  expect(result.exitCode, result.stderr!.toString()).toBe(0);
  expect(fs.existsSync(lane)).toBe(false);
  const line: string = result.stdout!.toString().trim();
  const reported: string = line.slice(line.indexOf(': ') + 2);
  expect(fs.existsSync(reported), reported).toBe(true);
  expect(fs.readFileSync(reported, 'utf8')).toBe('{"template":"service"}');
});
