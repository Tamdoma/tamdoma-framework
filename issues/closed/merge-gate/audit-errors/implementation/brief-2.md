# Brief 2 — audit-errors: repair checks-blocking C8 failure in video-intake-optimizer

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/audit-errors-u2

## 1. Goal

Repair the one `hooks:selftest` failure found at implement end. The defect is real and pre-existing in `video-intake-optimizer.ts`, exposed only inside akrogon leaf worktrees. Scope: one file, ~8 lines.

## 2. Acceptance criteria

1. `bun test --isolate ./.claude/hooks/tests/video-intake-optimizer.test.ts` passes 19/19 in this worktree (currently 18/19, C8 red).
2. `bun .claude/skills/_shared/scripts/video-intake-optimizer.ts --spec-root <tmp>` still works end-to-end when packages are installed (no regression in the success path).
3. No behavior change anywhere except `binaryPath` resolution; the thrown error still names the missing package.

## 3. Read-first list

- `.claude/skills/_shared/scripts/video-intake-optimizer.ts` — `binaryPath` at :178–200 (after `const require_ = createRequire(import.meta.url);` at :173). The D4 comment at :175–177 states the intent: "project-local binaries only... a missing package or missing binary fails the run naming the dependency."
- `.claude/hooks/tests/video-intake-optimizer.test.ts` — C8 at :625–639: hides `<leaf>/node_modules/{ffmpeg-static,ffprobe-static}` via rename, spawns `bun OPTIMIZER_SRC --spec-root <tmp>`, expects non-zero exit naming the package.
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Defect evidence (verified by A):

- `createRequire(import.meta.url)` walks ancestor directories. Leaf worktrees live at `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/<slug>`, inside the repo. With the worktree's `node_modules/ffmpeg-static` renamed, `require_('ffmpeg-static')` resolves `/home/ivan/Work/infra/tamdoma/framework/node_modules/ffmpeg-static/index.js` (the main checkout) — proven with `bun -e` printing that path. C8's "missing" package is thus never missing in a leaf worktree: exit 0 instead of non-zero.
- Base selftest at `5cb74c3c6` passes 3491/3491 in a detached tmp worktree (`/tmp/akrogon-1000/...`) because no ancestor `node_modules` exists there. This is an environment-coupled defect, not a flake.

Fix (exact approach):

In `binaryPath`, stop resolving `pkg` by bare specifier. Resolve it project-locally:

```ts
const PROJECT_ROOT = path.resolve(import.meta.dir, '..', '..', '..', '..');
// .claude/skills/_shared/scripts -> repo root
const loaded: unknown = require_(path.join(PROJECT_ROOT, 'node_modules', pkg));
```

Keep `require_` (an absolute-path require still works). A missing/absent package dir throws `MODULE_NOT_FOUND` whose message contains `node_modules/ffmpeg-static`, so the existing catch still produces `video-intake-optimizer requires the '<pkg>' package: ...` naming the dep. Keep the `candidate` string/`existsSync` checks unchanged. Verify `import.meta.dir` resolves the script's own dir (it does under bun). Do NOT use `require_(pkg, {paths:...})` or `resolve` with paths — ancestor walking survives both; the absolute path is the only airtight anchor.

## 5. Do-not, reasons and exceptions

- Do NOT edit the C8 test or any other test — the test's contract is correct; the product code violates its own D4 comment.
- Do NOT change `spawnSync` paths, PATH handling, or any other function — the defect is resolution anchoring only.
- Do NOT touch run-fixtures.ts or anything from unit 1 — that work already landed on the lane; your worktree starts from it.
- A mismatch (fix needs something outside `video-intake-optimizer.ts`) returns to A with evidence, not a widened diff; the exception is a revised brief from A.

Restated: one file, resolution anchor only, no test edits; conflicts return as mismatch.

## 6. Ordered steps

1. Reproduce red first: `bun test --isolate ./.claude/hooks/tests/video-intake-optimizer.test.ts` → expect 1 fail (C8, "Expected: not 0"). Paste it.
2. Confirm mechanism: `bun -e "const {createRequire}=require('node:module'); const r=createRequire(process.cwd()+'/.claude/skills/_shared/scripts/video-intake-optimizer.ts'); console.log(r.resolve('ffmpeg-static'))"` with the worktree package renamed — expect the parent checkout path. Restore the rename.
3. Apply the section-4 fix.
4. Re-run the single test file → 19/19 pass. Paste it.
5. Success-path probe: `bun .claude/skills/_shared/scripts/video-intake-optimizer.ts --spec-root $(mktemp -d)` with all packages installed → expect the JSON summary line, exit 0 (or its normal usage output — record actual).
6. Commit. Message: `fix(shared): anchor video-intake binary resolution to project root` — no Test-Change trailer (no existing test file edited).

Advisory size: 1 file, under 20 turns.

## 7. Commands

Changed-tests gate (run from worktree root, export `AKROGON_BASE=5cb74c3c6002f12a5d463e5728dd5763cd828188` first):

```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Plus the targeted: `bun test --isolate ./.claude/hooks/tests/video-intake-optimizer.test.ts`.

## 8. Done-when, evidence and report

- Section 2 criteria hold with pasted outputs (red before, green after).
- Return commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
