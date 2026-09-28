# Brief-3: lock/seed repairs plus claude, seed, worktree, markerless fixtures

## 1. Goal

Land three plan-literal repairs in `root-files.ts` (R2-R4 below) and prove A3-A5, A12-A13 plus the repairs with four new fixture files and two added `root-lock` cases (leaf `root-files`). Briefs 1-2 landed core, wiring, registry and package/lock fixtures; this unit builds on them without changing frozen interfaces.

## 2. Numbered acceptance criteria

1. R2: the `engines.bun` range check runs even when no `bun.lock` exists anywhere (plan D6 unconditional); new `root-lock` no-lock engines case fails before, passes after.
2. R3: marked-run rule-1 lock equality is false when the installed tree lacks the lock (plan N8), markerless still compares against HEAD; new `root-lock` lock-adding divergent case fails before, passes after, plus a simple lock-adding anchor case.
3. R4: skipped seeds report note `seed-skipped` (kept consumer file, ignored retirement); `root-seed` asserts a `--check` line for it.
4. `root-claude.fixtures.ts` green: A3 (sections survive, consumer-in-block and emptied-block refuse exit 1 with and without `--overwrite` naming the move-outside fix, missing-end and duplicate-begin refuse exit 1, cross-version block replace) plus A13 `CLAUDE.md` drop (block stripped, consumer text kept; file removed when only whitespace remains).
5. `root-seed.fixtures.ts` green: A4 (two-server `.mcp.json` and `README.md` survive a changing release byte-identical, absent-from-HEAD-and-disk created, dropped `README.md` stays) plus the R4 `--check` assert.
6. `root-worktree.fixtures.ts` green: A5, every case without and with `--overwrite` (untracked `.mcp.json` and ignored `README.md` absent from HEAD left byte-identical and unstaged, symlink over tracked `.gitignore` refuses exit 1, uncommitted edit outside the `CLAUDE.md` block refuses exit 1, tree/index/marker unchanged after every refusal).
7. `root-markerless.fixtures.ts` green: A12 success mix in one consumer (older-release-equal block replaced, older-release-equal script takes incoming, consumer-only script/dep stay, incoming-only name added, older-than-incoming-only key kept) plus never-shipped block and key values each refusing exit 1.
8. No regressions: all existing `root-*`, `lifecycle-edits`, `lifecycle-clean`, `check-mode` fixtures pass; `bun run skills:typecheck` and the §7 command pass.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/update-ownership/root-files/plan.md` (D3, D4, D6-D8, N8)
- `.claude/skills/admin-factory-update/scripts/root-files.ts` (`planLock`, seed branch of `planSharedRoot`)
- `.claude/skills/admin-factory-update/test/root-lock.fixtures.ts` (append R2/R3 cases here)
- `.claude/skills/admin-factory-update/test/root-gitignore.fixtures.ts` and `root-registry.ts` (patterns to copy)
- `.claude/skills/admin-factory-update/test/install.fixtures.ts` (manual framework advance + `publishRelease` + fetch pattern for multi-release history)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` (smallest diff; reuse harness asserts)

## 4. Change list and needed interfaces

Files relative to `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/root-files`:

- `.claude/skills/admin-factory-update/scripts/root-files.ts` (R2-R4 only; exports and output lines frozen).
- `.claude/skills/admin-factory-update/test/root-lock.fixtures.ts` (append R2/R3 cases; keep existing cases green).
- `.claude/skills/admin-factory-update/test/root-claude.fixtures.ts` (new).
- `.claude/skills/admin-factory-update/test/root-seed.fixtures.ts` (new).
- `.claude/skills/admin-factory-update/test/root-worktree.fixtures.ts` (new).
- `.claude/skills/admin-factory-update/test/root-markerless.fixtures.ts` (new).

Binding facts:

- R2: hoist the `Bun.semver.satisfies(Bun.version, bunRange)` refusal above the `incomingText === undefined` early return in `planLock`. New case: no lock in installed/incoming/HEAD, incoming `engines.bun` `>=999.0.0` → exit 1 naming engines, unchanged tree/index/marker, also with `--overwrite`. Red shape pre-fix: exit 0 (release applied).
- R3: `locksMatch` becomes `markerless ? incomingText === headText : (installedText !== undefined && incomingText === installedText)`; thread a markerless flag (`installed === null` at the call site) into `planLock`. Divergent case (marked): installed release lockless with `package.json` P1; consumer adds an extra registry dep plus generated lock Lc (committed); incoming release keeps P1 and ships `bun.lock` bytes exactly equal to Lc (copy the string into `frameworkUpdate`) → correct behavior rebuilds (rule 3): exit 0, `Built bun.lock` in the body, registry up for the run. Pre-fix red: no rebuild, no body line. Anchor case: plain consumer, lockless installed release, incoming adds a lock → rule 2 takes incoming bytes.
- R4: seed branch of `planSharedRoot`: HEAD-present cases (kept file, ignored retirement) push note `seed-skipped` instead of `unchanged`; keep `seed-created` for the write path (wiring still downgrades disk-present seeds) and `unchanged` only when HEAD and incoming both lack the file. `root-seed` asserts `--check` prints `shared: .mcp.json seed-skipped` for the kept-file case.
- `root-claude` setups: installed/incoming blocks at different versions (`v2.0.0` vs `v2.0.1`) prove the N5 begin pattern; emptied-block means HEAD block is begin line + end line only while installed was non-empty; drop cases delete `CLAUDE.md` in `frameworkUpdate` only.
- `root-worktree` setups: plant post-setup states (untracked file, `.git/info/exclude` entry for the ignored `README.md`, symlink swap, uncommitted edit), snapshot inventory AFTER planting, then run without and with `--overwrite`; assert bytes/status plus `assertTreeUnchanged`, old marker SHA and zero new commits on refusals. Untracked/ignored seed files must remain unstaged (`git status --porcelain` shows no `A` entry for them).
- `root-markerless` history: `setupPair({marker:"none", frameworkBase: v0, frameworkUpdate: v1})` then manual framework v2 commit + `publishRelease` + consumer fetch; run with `runRunnerWithGenesis(dir, args, pair.oldReleaseSha)`; success mix in one pair, one pair per refusal. Success asserts pin exactStays/exact takes per A12; refusals assert exit 1 and unchanged tree/index/marker.

## 5. Do-not, reasons and exceptions

- Do not touch `root-check`, `root-meta`, existing-fixture migrations, root `.gitignore`, either `SKILL.md`, or `admin-factory-update/SKILL.md`: brief-4 owns them. Exception: a revised brief from B.
- Do not change any frozen interface or output line: R2-R4 are rule alignments inside the existing signatures and D8 vocabulary (`seed-skipped` is already in D8). Anything more returns a mismatch with conflict, code evidence and the smallest correction. Exception: a revised brief from B.
- Do not run the full suite: still red until brief-4 migrations land. Run only §7 plus the named fixture files.
- Do not commit, do not write under `issues/` in the worktree, do not open or write `.env*`, delete scratch and stop every `Bun.serve` registry before finishing.
- Restated: listed files only (brief-4 owns the rest); interfaces frozen (R2-R4 inside them, mismatch outside); targeted checks only (full suite is B's); no commits, no worktree `issues/`, no `.env`, no leftover scratch or listeners.

## 6. Ordered steps

1. Show R2/R3 red: add the two `root-lock` cases, run, record both failures (criteria 1-2).
2. Apply R2, R3, R4 in `root-files.ts`; rerun `root-lock` to green (criteria 1-3).
3. Write the four new fixture files, run each to green (criteria 4-7).
4. Rerun all `root-*` fixtures plus `lifecycle-edits`, `lifecycle-clean`, `check-mode`, `skills:typecheck` and §7 (criterion 8).

Advisory size: about 7 files, under 55 turns.

## 7. Commands

Changed-test command (run with this exact base):

```bash
export AKROGON_BASE=d7d4d0b4f4ba948e6e2f1b0a6d80b0673a9084d7
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted verification for this unit (not the full suite): `bun run skills:typecheck` and `bun <file>` for `root-lock`, `root-claude`, `root-seed`, `root-worktree`, `root-markerless`, `root-gitignore`, `root-package-keep`, `root-package-conflict`, `root-package-fields`, `lifecycle-edits`, `lifecycle-clean`, `check-mode` from `.claude/skills/admin-factory-update/test/`.

## 8. Done-when, evidence and report

Done when criteria 1-8 hold with pasted red/green outputs for R2/R3, command results for all named fixtures, typecheck and changed-test output. Name the new and edited fixture paths as end-to-end artifacts. Keep limitations and unverified criteria explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
