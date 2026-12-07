import { afterAll, afterEach, beforeEach } from 'bun:test';
import { spawnSync } from 'node:child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { resetWorkspaceCache, setTestSpecRoot } from '../../infrastructure/paths';
import { restoreVariable, saveVariable, type SavedVariable } from './temp-project-root';

// ---- K1 refusal surface (verify-scoped-collapse) ----
// Every bun test process, seats included, gets .claude/hooks/k1-stubs first
// on PATH (astro/wrangler/workerd/playwright/chromium/vite/lighthouse shimmed
// to refuse with exit 1) and TAMDOMA_REFUSE_BUILD_BOOT_BROWSER set, which the
// launcher libraries (browser-owner, kit/emdash local-dev, the astro build
// wrapper) check before any side effect. Set before the re-exec below so the
// supervisor child inherits both. The `=0` escape exists only for the
// on-demand entries that must reach real tooling when run by hand
// (real-cloudflare smoke, renderer sweep); nothing inside framework:verify
// sets it.
if (process.env.TAMDOMA_REFUSE_BUILD_BOOT_BROWSER !== '0') {
  const k1StubDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../k1-stubs');
  process.env.TAMDOMA_REFUSE_BUILD_BOOT_BROWSER = '1';
  process.env.PATH = `${k1StubDir}:${process.env.PATH ?? ''}`;
}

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
  // Scoped death supervision: the re-exec runs under a small supervisor
  // shell — itself in its own session through setsid — that births the inner
  // runner as its own child — so the inner pid is known exactly ($!), with no
  // process scan and no scan race — and a background watcher kills that inner
  // when this outer runner dies. Outer death is detected through
  // /proc/<outer>/task/<outer>/children rather than kill -0: a SIGKILLed outer
  // can linger as a zombie (kill -0 still succeeds on zombies), but its
  // children are reparented at death, so the file reads empty for zombie and
  // reaped alike, and is non-empty for the whole life of the run because the
  // supervisor itself is always that child; each nesting level's watcher
  // observes only its own outer through its own file. The cascade handles
  // nesting: the supervisor runs in its own session so it and its watcher
  // survive the upper level's group kill; the inner is itself setsid'd, so its
  // runners share its group and die with it, while deeper inners — themselves
  // setsid'd by the same preload — are indistinguishable from detached lanes
  // at their own level, escape every upper sweep, and die by their own
  // level's watcher when their own outer dies. Detached lanes (browser-owner's
  // cleanup reapers) form their own groups outside every inner's group, which
  // is what keeps them alive through every sweep (F1). The watcher repeats its
  // kill over about a second, covering the first-milliseconds race where the
  // outer dies before the inner has spawned. The kill scope is one known group
  // plus the direct pid as a fallback if setsid did not take — never a pattern
  // — and a zombie inner can neither be re-killed nor have its pid reused, so
  // the sweep is safe by construction. On normal completion the inner exits
  // first, wait returns its status, the watcher is stopped before it can ever
  // fire, and the supervisor exits with the inner's status, which is what this
  // process reports. The supervisor's argv deliberately carries no standalone
  // 'test' element (the word lives inside the script text) so no runner scan
  // can mistake it for a test runner, while the positional args keep the
  // scratch paths visible in its cmdline for the parent-chain witness.
  const supervisorScript =
    'o=$1; b=$2; shift 2;' +
    ' setsid "$b" test --isolate "$@" & inner=$!;' +
    ' (while [ -n "$(cat /proc/$o/task/$o/children 2>/dev/null)" ]; do sleep 0.05; done; for i in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20; do kill -9 -- -$inner 2>/dev/null; kill -9 $inner 2>/dev/null; sleep 0.05; done) &' +
    ' watcher=$!;' +
    ' wait $inner;' +
    ' status=$?;' +
    ' kill $watcher 2>/dev/null;' +
    ' wait $watcher 2>/dev/null;' +
    ' exit $status';
  const child = spawnSync('setsid', ['sh', '-c', supervisorScript, 'sup', String(process.pid), process.execPath, ...argsAfterTest], {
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
