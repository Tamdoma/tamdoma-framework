## 1. Goal
Fix real canonical browser adapter daemon startup failure encountered during this leaf spine proof. User authorized fixing browser failures ourselves.
## 2. Numbered acceptance criteria
1. Calling canonical browser-core.mjs navigate/eval can launch its internal per-tab daemon.
2. Daemon process invokes the actual CDP engine, regardless of process.argv[1] being canonical adapter.
3. Existing direct engine and daemon ownership contracts remain.
## 3. Read-first list
/home/ivan/.codex/skills/implement-issue/ponytail.md; .claude/browser-core/scripts/cdp-core.mjs getOrStartTabDaemon; scripts/browser-core.mjs dispatch and tests under .claude/browser-core.
## 4. Change list and needed interfaces
Worktree /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-launch-u11 at 818d1d0b4d0d15cd15020465f0d102c010fec256. Own only necessary browser-core source/test. Root found getOrStartTabDaemon spawns process.execPath with [process.argv[1], '_daemon', targetId]. Canonical caller argv[1] is browser-core.mjs, which rejects _daemon as unknown command. Direct foreground reproduction exited2. Root uses isolated BROWSER_CORE_RUNTIME_DIR, no shared user browser. Other workers own cache and domain.
## 5. Do-not, reasons and exceptions
Never read/write .env/.env.*. Do not use or close shared browser. No global install, cleanup, refactor, feature or API expansion. Commit only your unit, no co-author. Parent handles real browser proof and evidence. Minimal fix should use existing CDP engine path constant/import.meta.url. Exception only revised brief from parent. Reasons: preserve canonical external operation surface and avoid user session interference.
## 6. Ordered steps
Install frozen deps. Derive smallest regression showing canonical-caller argv cannot be the daemon executable. Record red/green, make minimal internal spawn fix. Existing targeted tests. Commit and return. About2 files, under12 turns. Root will verify with actual isolated canonical open/navigate/eval and spine.
## 7. Commands
AKROGON_BASE=e756948db7c46ca57e353214c46ecd2ec0225ef2 bun test [existing browser-core test you extend]; bun run hooks:parity; bun run contracts:verify. Parent owns criterion proof and configured checks.
## 8. Done-when, evidence and report
Return commit and red/green test output, changes/reasons, known limitations and unverified criteria. Explicitly identify exact internal daemon executable before/after.
Changed files and reasons:
- Commit `10e374c4a` changes `.claude/browser-core/scripts/cdp-core.mjs` to spawn its existing `ADAPTER_PATH` instead of the caller's `process.argv[1]`. Before, canonical calls launched `.claude/browser-core/scripts/browser-core.mjs _daemon <target>` and the adapter rejected `_daemon`. After, they launch `.claude/browser-core/scripts/cdp-core.mjs _daemon <target>`.
- `.claude/browser-core/tests/unit/daemon-ownership.test.mjs` intercepts the actual spawn while the caller path names the canonical adapter and verifies the engine executable and preserved detached/stdio contract. Existing ownership tests remain green.
Tests run:
- Frozen dependency installation: exit 0, 599 packages installed.
- Red: `node --test .claude/browser-core/tests/unit/daemon-ownership.test.mjs`, 6 pass, 1 fail. Spawn arguments contained `browser-core.mjs`, expected `cdp-core.mjs`.
- Green: `node --test .claude/browser-core/tests/unit/daemon-ownership.test.mjs .claude/browser-core/tests/unit/adapter.test.mjs .claude/browser-core/tests/unit/cdp-core-cli.test.mjs`, 21 pass, 0 fail, 164 ms.
- `bun run hooks:parity`: 17 pass, 0 fail, exit 0.
- `AKROGON_BASE=e756948db7c46ca57e353214c46ecd2ec0225ef2 bun run contracts:verify`: contracts ok, exit 0, existing malformed outputs_written warnings outside this unit.
- `git diff --check`: exit 0.
- The initially guessed `bun test` command had 6 pass and 1 timeout because Bun cannot intercept the imported Node builtin spawn through `syncBuiltinESMExports`. Parent explicitly resolved the command to the package's native Node runner. No spawned unit daemon remained after this attempted run.
Known limitations:
- Regression uses a captured spawn rather than a live browser. No shared browser was operated or closed and no global installation was made.
Unverified criteria:
- Actual isolated canonical navigate/eval and full spine proof remain assigned to the parent. Executable selection and unchanged ownership behavior have passing unit proof.
