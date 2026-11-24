# Correction check: merge-suite-truth / verify-load (slot C)

Checked on HEAD `cd021adb3d`.

1. **Q3 correction names the wrong done-criterion proof (`forks/verify-load.md` `## Taken`, bullet `Correction 2026-11-23 after the final-shape checks`):**
   - The correction states: `Proven by P-851-fix. Done-criterion proof: the P-851 command passes.`
   - The `P-851` command (`## Charting proofs`, entry `P-851`) runs `bwrap --dev-bind / / --ro-bind /dev/null /usr/bin/bun env PATH=/usr/bin:/bin <copied bun> test ./.claude/hooks/tests/backlink-capture-seeds.test.ts`. Because `PATH=/usr/bin:/bin` omits `<copied bun>`'s directory, changing `backlink-capture-seeds.test.ts:24` to `env: { ...process.env }` with no spawn edits still passes a bun-less `PATH` into `scriptEnv(consumer)`, and `capture-audit.ts:196` (`spawnSync("bun", ...)`) still fails on HEAD `cd021adb3d` (verified on a patched scratch copy under the exact `P-851` command: exit 1, `TypeError: undefined is not an object (evaluating 'build.stderr.trim')` at `capture-audit.ts:205`).
   - The command that passes is `P-851-fix` (`env PATH=<scratch>/bin:/usr/bin:/bin <scratch>/bin/bun test ...`, where bun lives on `PATH` outside `/usr/bin`), not `P-851`.

No defects in `P-851-fix` itself, in `env: { ...process.env }` under `hooks:typecheck` (`tsc --noEmit -p tsconfig.hooks.json` exits 0), or in the Q1 correction deleting `verify-history-free.test.ts:131-150`.
