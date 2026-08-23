import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { runExecFileSync, runSpawn, runSpawnSync, type SpawnSyncReturns } from './child-process.ts';

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(`child-process self-test: ${message}`);
}

function setPlatform(platform: NodeJS.Platform): void {
  Object.defineProperty(process, 'platform', { configurable: true, value: platform });
}

async function waitForSuccessfulExit(child: ReturnType<typeof runSpawn>): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    child.once('error', reject);
    child.once('close', (code, signal) => {
      if (code === 0 && signal === null) resolve();
      else reject(new Error(`child exited unexpectedly ${JSON.stringify({ code, signal })}`));
    });
  });
}

function cruiseViolationNames(fixtureRoot: string, file: string): string[] {
  const cruiser = path.join(import.meta.dir, 'node_modules/dependency-cruiser/bin/dependency-cruise.mjs');
  const config = path.join(import.meta.dir, 'quality/dependency-cruiser.config.cjs');
  const result = runSpawnSync(process.execPath, [cruiser, '--config', config, '--output-type', 'json', file], {
    cwd: fixtureRoot,
    encoding: 'utf8'
  });
  const report = JSON.parse(result.stdout) as {
    summary: { violations: readonly { rule: { name: string } }[] };
  };
  return report.summary.violations.map((violation) => violation.rule.name);
}

function runArchitectureFixtures(): void {
  const fixtureRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'child-process-self-test-'));
  try {
    const sources = [
      ['issues/.scripts/child-process.ts', 'export {};\n'],
      ['issues/.scripts/negative-child-process-bare.ts', "import 'child_process';\n"],
      ['issues/.scripts/negative-child-process-node.ts', "import 'node:child_process';\n"],
      ['issues/.scripts/negative-child-process-boundary.ts', "import './child-process';\n"],
      ['issues/.scripts/lifecycle/repository-effects.ts', "import '../child-process';\n"]
    ] as const;
    sources.forEach(([file, source]) => {
      fs.mkdirSync(path.dirname(path.join(fixtureRoot, file)), { recursive: true });
      fs.writeFileSync(path.join(fixtureRoot, file), source);
    });
    fs.writeFileSync(
      path.join(fixtureRoot, 'tsconfig.json'),
      JSON.stringify({ include: sources.map(([file]) => file) })
    );
    ['issues/.scripts/negative-child-process-bare.ts', 'issues/.scripts/negative-child-process-node.ts'].forEach(
      (file) => {
        assert(
          cruiseViolationNames(fixtureRoot, file).includes('child-process-imports-are-centralized'),
          `architecture rule did not reject ${file}`
        );
      }
    );
    assert(
      cruiseViolationNames(fixtureRoot, 'issues/.scripts/negative-child-process-boundary.ts').includes(
        'child-process-capability-imports-are-adapted'
      ),
      'architecture rule did not reject the direct shared-boundary fixture'
    );
    assert(
      !cruiseViolationNames(fixtureRoot, 'issues/.scripts/lifecycle/repository-effects.ts').includes(
        'child-process-capability-imports-are-adapted'
      ),
      'architecture rule rejected the exempt adapter fixture'
    );
  } finally {
    fs.rmSync(fixtureRoot, { recursive: true, force: true });
  }
}

const originalPlatform = process.platform;
try {
  setPlatform('win32');
  const textOutput: string = runExecFileSync(process.execPath, ['-e', 'process.stdout.write("text")'], {
    encoding: 'utf8'
  });
  assert(textOutput === 'text', 'win32 defaulting changed string output');
  const bufferOutput: Buffer = runExecFileSync(process.execPath, ['-e', 'process.stdout.write("buffer")'], {
    encoding: 'buffer'
  });
  assert(Buffer.isBuffer(bufferOutput) && bufferOutput.toString('utf8') === 'buffer', 'buffer encoding failed');
  const bufferlessOutput: Buffer = runExecFileSync(process.execPath, ['-e', 'process.stdout.write("bufferless")']);
  assert(
    Buffer.isBuffer(bufferlessOutput) && bufferlessOutput.toString('utf8') === 'bufferless',
    'bufferless call did not return Buffer'
  );

  setPlatform('linux');
  const passthrough: SpawnSyncReturns<string> = runSpawnSync(
    process.execPath,
    ['-e', 'process.stdout.write("passthrough")'],
    {
      encoding: 'utf8'
    }
  );
  assert(passthrough.status === 0 && passthrough.stdout === 'passthrough', 'non-win32 passthrough failed');

  setPlatform('win32');
  const bufferSync: SpawnSyncReturns<Buffer> = runSpawnSync(
    process.execPath,
    ['-e', 'process.stdout.write("buffer-sync")'],
    { encoding: 'buffer' }
  );
  assert(
    bufferSync.status === 0 &&
      Buffer.isBuffer(bufferSync.stdout) &&
      bufferSync.stdout.toString('utf8') === 'buffer-sync',
    'buffer spawnSync encoding failed'
  );
  const defaultSync = runSpawnSync(process.execPath, ['-e', 'process.stdout.write("default-sync")']);
  assert(
    defaultSync.status === 0 && defaultSync.stdout?.toString() === 'default-sync',
    'win32 spawnSync default failed'
  );
  const child = runSpawn(process.execPath, ['-e', 'process.exit(0)'], {
    stdio: 'ignore',
    windowsHide: false
  });
  await waitForSuccessfulExit(child);
  const defaultChild = runSpawn(process.execPath, ['-e', 'process.exit(0)']);
  await waitForSuccessfulExit(defaultChild);
  runArchitectureFixtures();
} finally {
  setPlatform(originalPlatform);
}
