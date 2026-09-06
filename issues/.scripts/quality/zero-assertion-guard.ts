import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { instrumentEntry, parseEntryExecutionLine } from './entry-execution.ts';
import {
  createCommand,
  createCommandBudget,
  type CommandRequest,
  type CommandResult,
  type CommandRunner
} from './quality-command.ts';
import type { QualityReport } from './quality-contract.ts';

// The zero-assertion guard over the self-test tiers: every live-run entrypoint is spawned under the
// execution preload, reports how many of its top-level statements executed, and an entry reporting
// zero reds the gate with a signature the report line and the raised error share. Shaped on the
// B18/M4 incident and nothing wider: it asks whether the declared entrypoint ran at all, not what
// it asserted, so no expect-expect lint and no mutation testing enter.
export const ENTRY_EXECUTION_PRELOAD = path.join(import.meta.dir, 'entry-execution-preload.ts');

export class ZeroAssertionError extends Error {}

export function zeroAssertionSignature(step: string, entry: string): string {
  return `quality: step=${step} zero-assertion entry=${entry} executed=0`;
}

export function guardedEntryRequest(command: CommandRequest): CommandRequest {
  return { ...command, args: ['--preload', ENTRY_EXECUTION_PRELOAD, ...command.args] };
}

export async function runGuardedEntry(
  runner: CommandRunner,
  command: CommandRequest,
  report: QualityReport
): Promise<CommandResult> {
  const entry = command.entry ?? command.args[1];
  const result = await runner(guardedEntryRequest(command));
  const executed = parseEntryExecutionLine(result.stdout);
  if (executed === undefined) {
    throw new Error(`quality step ${command.step} entry ${entry} exited without an execution report`);
  }
  report(command.step, `quality: step=${command.step} entry=${entry} executed=${executed}`);
  if (executed === 0) {
    const signature = zeroAssertionSignature(command.step, entry);
    report(command.step, signature);
    throw new ZeroAssertionError(
      `Quality command failed: ${JSON.stringify({ step: command.step, zeroAssertion: signature })}`
    );
  }
  return result;
}

// --- fixtures ---

function assertGuard(condition: boolean, message: string): void {
  if (!condition) throw new Error(`quality zero-assertion self-test: ${message}`);
}

// The B18/M4 shape verbatim: a declared entrypoint (the discovery strings are present) whose only
// `import.meta.main` sits inside a quoted fixture string, with declarations and nothing else.
const VANITY_ENTRY = [
  "import * as path from 'node:path';",
  '',
  'const FIXTURE_ENTRY =',
  "  \"export const value = 1;\\nif (import.meta.main && process.argv.includes('--self-test')) console.log('ok');\\n\";",
  '',
  'export function runConsumerSelfTest(root: string): string {',
  '  return path.join(root, FIXTURE_ENTRY.length.toString());',
  '}',
  ''
].join('\n');

// Round-1 F9: the assertion runs inside a top-level `const` initializer.
const INITIALIZER_ENTRY = [
  "import { helper } from './helper.ts';",
  '',
  'function assertEqual(actual: number, expected: number): number {',
  '  if (actual !== expected) throw new Error(`expected ${expected}, got ${actual}`);',
  '  return actual;',
  '}',
  '',
  'export const checked = assertEqual(helper(3), 6);',
  ''
].join('\n');

const ASSERTING_ENTRY = [
  "import { helper } from './helper.ts';",
  '',
  'function assertEqual(actual: number, expected: number): void {',
  '  if (actual !== expected) throw new Error(`expected ${expected}, got ${actual}`);',
  '}',
  '',
  "if (import.meta.main && process.argv.includes('--self-test')) {",
  '  assertEqual(helper(2), 4);',
  '}',
  ''
].join('\n');

function runInstrumentationSelfTest(): void {
  const instrumented = instrumentEntry(VANITY_ENTRY, 'vanity.ts');
  assertGuard(instrumented === VANITY_ENTRY, 'a declarations-only entry gains no hook call');
  const counted = instrumentEntry(ASSERTING_ENTRY, 'asserting.ts');
  assertGuard(
    counted.split('globalThis.__qualityEntryExecuted();').length === 2 &&
      counted.includes('globalThis.__qualityEntryExecuted();if (import.meta.main'),
    `the executable top-level statement alone is hooked: ${counted}`
  );
  const mixed = instrumentEntry('try {\n  run();\n} finally {\n  done();\n}\nconst x = 1;\nmain();\n', 'mixed.ts');
  assertGuard(
    mixed.split('globalThis.__qualityEntryExecuted();').length === 3,
    'try and expression statements count, literal variables do not'
  );
  const initializers = instrumentEntry(
    "const table = ['a', 'b'] as const;\nconst later = (): void => check();\nconst verdict = assertEqual(helper(2), 4);\nexport const built = new Builder();\nconst deferred = { run: () => go() };\n",
    'initializers.ts'
  );
  assertGuard(
    initializers.split('globalThis.__qualityEntryExecuted();').length === 3 &&
      initializers.includes('globalThis.__qualityEntryExecuted();const verdict') &&
      initializers.includes('globalThis.__qualityEntryExecuted();export const built'),
    `initializers doing executable work count, literals and declared functions do not: ${initializers}`
  );
}

async function guardVerdict(
  root: string,
  file: string,
  report: string[]
): Promise<{ red: string | undefined; executed: string | undefined }> {
  const command: CommandRequest = {
    step: 'test-self-unit',
    operation: process.execPath,
    args: ['--no-install', path.join(root, file), '--self-test'],
    cwd: root,
    entry: file
  };
  try {
    await runGuardedEntry(createCommand(createCommandBudget(1)), command, (_step, line) => {
      report.push(line);
    });
    return { red: undefined, executed: report.find((line) => line.includes(' executed=')) };
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return { red: error.message, executed: report.find((line) => line.includes(' executed=')) };
  }
}

export async function runZeroAssertionGuardSelfTest(): Promise<void> {
  runInstrumentationSelfTest();
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'quality-zero-assertion-'));
  try {
    fs.writeFileSync(path.join(root, 'vanity.ts'), VANITY_ENTRY);
    fs.writeFileSync(
      path.join(root, 'helper.ts'),
      'export function helper(value: number): number {\n  return value * 2;\n}\n'
    );
    fs.writeFileSync(path.join(root, 'asserting.ts'), ASSERTING_ENTRY);
    const vanityReport: string[] = [];
    const vanity = await guardVerdict(root, 'vanity.ts', vanityReport);
    const signature = zeroAssertionSignature('test-self-unit', 'vanity.ts');
    assertGuard(
      vanity.red !== undefined && vanity.red.includes(signature) && vanityReport.includes(signature),
      `the B18/M4 shape reds with the reported signature: ${vanity.red} / ${vanityReport.join('|')}`
    );
    const assertingReport: string[] = [];
    const asserting = await guardVerdict(root, 'asserting.ts', assertingReport);
    assertGuard(
      asserting.red === undefined &&
        asserting.executed === 'quality: step=test-self-unit entry=asserting.ts executed=1',
      `a real asserting entrypoint is green with its count: ${asserting.red} / ${assertingReport.join('|')}`
    );
    fs.writeFileSync(path.join(root, 'initializer.ts'), INITIALIZER_ENTRY);
    const initializerReport: string[] = [];
    const initializer = await guardVerdict(root, 'initializer.ts', initializerReport);
    assertGuard(
      initializer.red === undefined &&
        initializer.executed === 'quality: step=test-self-unit entry=initializer.ts executed=1',
      `an entry asserting inside a const initializer is green with its count: ${initializer.red} / ${initializerReport.join('|')}`
    );
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}
