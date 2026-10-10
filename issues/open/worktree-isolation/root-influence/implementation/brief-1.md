# Worker brief: root-influence U1 — optimizer binary boundary

Worktree (edit, test and commit ONLY here): `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/root-influence-u1`

## 1. Goal

Leaf `root-influence`, unit U1: the video intake optimizer must load ffmpeg/ffprobe only from `<its own checkout>/node_modules/<pkg>` and refuse any binary whose real path sits outside that package's canonical directory. Plan decisions D1, D2, D4. Brief done-criteria 1-5 and 7.

## 2. Acceptance criteria

1. With both packages present in the checkout's `node_modules`, the optimizer CLI succeeds with cwd and specRoot outside the checkout.
2. With `NODE_PATH` pointing at a folder holding a usable ffmpeg-static, a checkout missing the package still fails naming it.
3. With `FFMPEG_BIN` pointing outside the ffmpeg-static package, the optimizer refuses and names the resolved path.
4. A package symlink whose real target is outside the checkout's `node_modules` is refused with the resolved path named; a symlink into `<checkout>/node_modules/.bun` is accepted.
5. In a test-owned root holding the copied optimizer closure, each missing package fails naming that package although a usable copy sits in a parent folder inside the test root. A PATH marker executable never runs. No rename or removal touches any install outside the test root, and the root is gone after the run.
7. The optimizer header comment states what the code enforces.

Each criterion is proven by a real CLI spawn (`bun --no-install <script> --spec-root <root>`), never a stub. A bug fix shows its test red before and green after: FFMPEG_BIN-outside, outside-package-symlink and criterion-1 are the discriminating red cases against today's source; C8-missing and NODE_PATH may already pass at HEAD (record which were red either way).

## 3. Read-first list

- `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/_shared/scripts/video-intake-optimizer.ts` — `binaryPath` (:178-196), header (:1-8), `PROJECT_ROOT` (:175), D4 comment (:176-178).
- `.claude/hooks/tests/video-intake-optimizer.test.ts` — C8 (:~607-645), `NODE_MODULES` (:37), `OPTIMIZER_SRC` (:36), C9-CLI two-run judgment pattern (:~700), `genSilentH264`, `okJudge`.

## 4. Change list and needed interfaces

Owns: `.claude/skills/_shared/scripts/video-intake-optimizer.ts`, `.claude/hooks/tests/video-intake-optimizer.test.ts`. No prerequisites; no shared test resource.

In `binaryPath(pkg, exportName)` — signature unchanged:

- Keep `require_(path.join(PROJECT_ROOT, 'node_modules', pkg))` (exact path, no bare-name walk; ancestors and NODE_PATH cannot satisfy it) and the existing existsSync "no usable binary" throw.
- Then two ordered checks: (a) `fs.realpathSync(<pkg dir>)` must lie inside `fs.realpathSync(PROJECT_ROOT + '/node_modules')`; (b) `fs.realpathSync(candidate)` must lie inside the canonical package dir from (a). Containment = `child === parent || child.startsWith(parent + path.sep)`. Refusals name the package, the resolved path and the expected root. Isolated-linker symlinks (`node_modules/<pkg>` → `<root>/node_modules/.bun/...`) pass both. `FFMPEG_BIN` pointing outside resolves outside and is refused.
- Header comment (:6-8) and the D4 comment above `binaryPath` are corrected to state what the code now enforces (criterion 7).

In the test file — replace C8 and add the refusal cases:

- Helper building a fresh test-owned root per case: `mkdtemp` under a test-created parent dir (never `os.tmpdir` directly as the ancestor). Copy `video-intake-optimizer.ts`, `photo-intake-optimizer.ts`, `integrations/lens/mockup-types.ts` at their original relative layout (`.claude/skills/_shared/scripts/...`, `integrations/lens/...`). Write `bunfig.toml` with `[install]\nauto = "disable"` at the root. `mkdir root/node_modules`; `fs.symlinkSync` `sharp` and `@img` into it, plus each binary package the case needs.
- The parent dir holds a usable `ffmpeg-static` in `parent/node_modules/` (a symlink to the checkout's package counts — a bare-name walk would resolve it), proving no ancestor walk occurs.
- Spawns: `spawnSync(process.execPath, ['--no-install', <copied script>, '--spec-root', <root>], {cwd: <root>, env})`. PATH carries a dir with executable `ffmpeg`/`ffprobe` shims (chmod 0755) that each write a sentinel file; assert the sentinel is absent. Assert the missing package is named in output; assert nothing outside the test root was renamed (checkout `node_modules/<pkg>` still exists and resolves); `rm -rf` the whole parent in `finally`.
- Criterion 1: run the copied CLI (or real `OPTIMIZER_SRC`) with cwd set to a temp dir outside the checkout and `--spec-root` a second temp dir; two-run pattern from the existing C9 CLI test (first run produces a held candidate, write `judgments/<use_id>.json` binding its hashes, rerun exits 0 with the use produced).
- Criterion 4 `.bun` acceptance: copy the real package into `<root>/node_modules/.bun/ffmpeg-static@<ver>/node_modules/ffmpeg-static` and symlink `root/node_modules/ffmpeg-static` to it; run to success (same two-run pattern). Refuse case: symlink `root/node_modules/ffmpeg-static` to a real package copy outside the root.
- Criterion 3: `FFMPEG_BIN` set to an existing file outside the package → refuse naming its realpath.
- Criterion 2: omit `ffmpeg-static` from the test root, set `NODE_PATH` to the parent's `node_modules` → fail naming `ffmpeg-static`.

## 5. Do-not, reasons and exceptions

- Do NOT use a bare-name `require` or any copied ffmpeg-static platform table: the exact-path load plus realpath checks is the whole mechanism. Exception: none.
- Do NOT rename, remove or write into the real checkout's `node_modules` or any path outside the test-owned parent: that mutation is the bug being removed. Exception: none.
- Do NOT place the ancestor package in `os.tmpdir` itself or any folder that is an ancestor of the checkout: the no-walk proof needs a parent inside the test root. Exception: none.
- Do NOT weaken existing C1-C9/B-F tests or delete them: they guard real regressions. Exception: only the C8 block being replaced.
- Do NOT change `binaryPath`'s signature or touched files outside the owned list: other units and callers depend on them. Exception: return a mismatch with evidence to A instead.
- On conflict: return a mismatch naming the conflicting requirement, the actual code/interface or scale evidence, and the smallest brief correction — never change scope yourself. The exception is a revised brief from A.

## 6. Ordered steps

Advisory size: 2 files, under ~60 turns.

1. Install deps once: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'` in the worktree.
2. Write the new/changed tests first. Run the discriminating ones against the unmodified optimizer and paste which are red: `bun test --isolate ./.claude/hooks/tests/video-intake-optimizer.test.ts -t '<name>'`.
3. Implement the `binaryPath` checks and header correction.
4. Run the whole file green: `bun test --isolate ./.claude/hooks/tests/video-intake-optimizer.test.ts` (it is minutes-scale: real encodes).
5. Run the section-7 gate command.
6. `git add` the two files and commit with the trailer below.

## 7. Commands

Required gate (run from the worktree root):

```
AKROGON_BASE=35bd4ce02db82187c70f687f8e65d9fcc378eecf flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && AKROGON_BASE=35bd4ce02db82187c70f687f8e65d9fcc378eecf sh -c 'bun run hooks:parity && bun run contracts:verify'
```

## 8. Done-when, evidence and report

Commit message: one commit, e.g. `fix(video-intake): bind ffmpeg/ffprobe to the checkout package boundary`; final trailer block MUST include:

```
Test-Change: .claude/hooks/tests/video-intake-optimizer.test.ts leaf root-influence: C8 rewritten to copied-closure test root; added NODE_PATH/FFMPEG_BIN/symlink refusal and acceptance cases
```

Return the commit ID plus the filled-in lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results, including which cases were red before the source change>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
