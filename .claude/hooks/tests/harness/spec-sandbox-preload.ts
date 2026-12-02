import { afterAll, afterEach, beforeEach } from 'bun:test';
import { spawnSync } from 'node:child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { resetWorkspaceCache, setTestSpecRoot } from '../../infrastructure/paths';
import { restoreVariable, saveVariable, type SavedVariable } from './temp-project-root';

// A plain `bun test` re-runs as `bun test --isolate --no-orphans` and this
// process exits with the child's status. Must run before mkdtempSync and any
// hook registration: process.exit under `bun test` runs no afterAll, so the
// outer runner would leak its spec root. process.argv under a preload does not
// hold the raw runner args, so /proc/self/cmdline is the source; when it
// cannot be read the preload runs on unchanged.
let cmdline: string[] = [];
try {
  cmdline = fs.readFileSync('/proc/self/cmdline', 'utf8').split('\0').filter((part) => part.length > 0);
} catch {
  cmdline = [];
}
const firstPositional = cmdline.slice(1).find((arg) => !arg.startsWith('-'));
const alreadyDecided = cmdline.some(
  (arg) =>
    arg === '--isolate' || arg === '--no-isolate' || arg === '--test-worker' || arg === '--parallel' || arg.startsWith('--parallel=')
);
if (firstPositional === 'test' && !alreadyDecided) {
  const testIndex = cmdline.indexOf('test');
  const argsAfterTest = cmdline.slice(testIndex + 1);
  const child = spawnSync(process.execPath, ['test', '--isolate', '--no-orphans', ...argsAfterTest], {
    stdio: 'inherit',
    env: process.env
  });
  process.exit(child.status ?? 1);
}

process.env.GIT_CEILING_DIRECTORIES = fs.realpathSync(os.tmpdir());
process.env.TAMDOMA_TEST_RUN ??= 'bun-test';

const specRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'tamdoma-hooks-spec-'));
const removeSpecRoot = (): void => fs.rmSync(specRoot, { recursive: true, force: true });
// Each case starts from the env it found, even if the previous case threw or skipped cleanup().
let caseBaseline: { projectDir: SavedVariable; specRoot: SavedVariable } = {
  projectDir: { kind: 'absent' },
  specRoot: { kind: 'absent' }
};
// Both preload modes own this root's removal. Under `bun test` exit handlers
// never fire (runner exits natively), so removal must run in afterAll; when
// the preload lands in a plain `bun --preload` process, afterAll throws and
// process.on('exit') does run there, so it removes the root instead.
try {
  afterAll(removeSpecRoot);
  beforeEach(() => {
    caseBaseline = { projectDir: saveVariable('CLAUDE_PROJECT_DIR'), specRoot: saveVariable('TAMDOMA_TEST_SPEC_ROOT') };
  });
  afterEach(() => {
    restoreVariable('CLAUDE_PROJECT_DIR', caseBaseline.projectDir);
    restoreVariable('TAMDOMA_TEST_SPEC_ROOT', caseBaseline.specRoot);
    resetWorkspaceCache();
  });
} catch {
  process.on('exit', removeSpecRoot);
}
setTestSpecRoot(specRoot);
// Hooks spawned by tests inherit this spec root; git automation must stay inert there.
fs.mkdirSync(path.join(specRoot, 'orchestrator'));
fs.writeFileSync(path.join(specRoot, 'orchestrator', 'git-config.yaml'), 'git_automation:\n  enabled: false\n');
