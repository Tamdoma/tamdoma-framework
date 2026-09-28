# Brief 1: runner rewrite (plan step 1)

## 1. Goal

Rewrite `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (U) around file-level ownership. Plan decisions D1, D2, D3, D4, D5, D7, D8, D9, D10, D11, D13 and notes N2, N6. Outcome: the updater owns individual files, refuses git-invisible clashes before any write, and adopts markerless consumers from release history.

## 2. Numbered acceptance criteria

- A1: `rg -n "MARKER_EXCLUDE|owned\.join\(\" \"\)|FACTORY_UPDATE_RELEASE_GENESIS|checkCollisions|computeOwned" .claude/skills/admin-factory-update/scripts/run-factory-update.ts` returns no match, and every `ls-tree --name-only` call in U carries `-r`. Paste both rg outputs.
- A2: these existing fixture files each exit 0 run singly: `lifecycle-noop`, `lifecycle-clean`, `untouched`, `refusals`, `lifecycle-retired`, `lifecycle-edits`, `install`. Paste each result line.
- A3: `check-mode` fails only on the old diff-stat wording and `lifecycle-first-adoption` fails only on the diverged case expecting exit 2 (brief 8 rewrites both per N3/N4). Paste the failing assertion lines as evidence. Any other failure is a runner bug in this brief.
- A4: manual scenario in /tmp (never the live worktree): consumer tracks `.github/workflows/deploy.yml` plus dirty `issues/plan.md`; incoming changes `.github/workflows/build.yml` and retires `shared/old.ts`. Update exits 0, `deploy.yml` and `issues/plan.md` byte-identical, `build.yml` replaced, `old.ts` removed. Paste commands and results.

## 3. Read-first list

- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (current U, ~440 lines, keep its `gitTry`/`failBoth`/`parseArgs` skeletons)
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/update-ownership/file-ownership/plan.md` sections Decisions, Verification
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/update-ownership/file-ownership/design.md` sections Leaf architecture, Per-path rules, Markerless rules, Worktree clash refusals, Git transport, Marker
- `.claude/skills/admin-factory-update/test/fixture-harness.ts` lines 1-80 (`RUNNER_PATH`, `runRunner` invocation)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy: U's own `gitTry` plus explicit `maxBuffer: 64 * 1024 * 1024`. Open the index only on a gap.

## 4. Change list and needed interfaces

One file: `.claude/skills/admin-factory-update/scripts/run-factory-update.ts`.

```ts
type TreeEntry = { path: string; mode: string; blob: string };
type Tree = ReadonlyMap<string, TreeEntry>;
type Operation = { kind: "write"; path: string } | { kind: "remove"; path: string };
type Refusal = { path: string; reason: "file-dir-clash" | "consumer-path" | "unmatched-overlap" | "dirty" | "reserved" };
type UpdatePlan = { operations: Operation[]; localEdits: string[]; refusals: Refusal[] };
type PlanInput = { head: Tree; incoming: Tree; installed: Tree | null; shipped: ReadonlySet<string> | null; excluded: ReadonlySet<string> };
type Worktree = { tracked: ReadonlySet<string>; untracked: ReadonlySet<string>; ignored: ReadonlySet<string>; dirty: ReadonlySet<string>; types: ReadonlyMap<string, "file" | "dir" | "symlink"> };
export const planUpdate = (input: PlanInput): UpdatePlan => { /* pure */ };
export const refuseWorktreeClashes = (ops: readonly Operation[], worktree: Worktree): Refusal[] => { /* pure */ };
export const readShippedTuples = (incoming: string, genesis: string, paths: ReadonlySet<string>): ReadonlySet<string> => { /* first-parent walk */ };
export const runUpdateWithGenesis = (genesis: string): void => { /* full run; main passes RELEASE_GENESIS */ };
```

Fixed facts: `RELEASE_GENESIS = "b8026b2b444f4c860851be637ad91b706f0a4ac7"`, no env var or flag changes it. Owned set D1. Per-path table in design order with `consumer-path` before equality. Refusals exit 1 first, then local edits exit 2 with the existing seed line. `--check` prints `write: <p>`, `remove: <p>`, `local-edit: <p>` sorted by path per section, exit 0. Refusals print `refusal: <path> <reason>`, exit 1, before any write. One checkout: `git --literal-pathspecs checkout --no-overlay <incoming> --pathspec-from-file=<mkdtemp-file> --pathspec-file-nul`. Whole-tree reads carry `-- . ':(exclude).spec' ':(exclude)issues'`. Recovery text is the fixed `git diff --cached --name-only -z | git --literal-pathspecs restore --source=HEAD --staged --worktree --pathspec-from-file=- --pathspec-file-nul`. Marker written after checkout and install succeed, staged, committed in the update commit; capture prior bytes-or-absent first and restore marker worktree-plus-index on staging or commit failure, leaving other staged changes. Markerless with zero operations still writes the marker and commits. Temp files via `mkdtempSync` plus join, never pid names. Keep: canonical-URL guard, unfinished-op handling with the abort exception, empty-index entry check, `needsInstall`/`runInstall`, already-at short-circuit, `-F` commit body via mkdtemp file, N2 legacy-flag tolerance, submodule (`160000`) refusal, reserved checks (marker in incoming or installed tree, top-level `.spec`/`issues` in either). `excluded` is always empty here.

## 5. Do-not, reasons and exceptions

- Do not touch harness, replay, fixtures, package.json, SKILL.md (briefs 2 and 8 own them; parallel edits in one worktree collide). Exception: none.
- Do not add env vars, flags, or config for genesis (C11 forbids it). Exception: none.
- Do not change the seed line or commit subject format (fixtures assert them). Exception: none.
- Do not run the runner against the live worktree (it fetches, checks out, and commits). Exception: none; A4 uses /tmp repos.
- Do not invent output formats beyond section 4 (fixtures assert exact prefixes). Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface. Exception: a revised brief from B authorizing that change.
- Restated: exclusions stand because fixtures, C11, live-tree safety, and brief order depend on them; the only exception path is a revised brief from B.

## 6. Ordered steps

1. Read U, plan Decisions, design sections (all criteria).
2. Rewrite types, `readTree` (`ls-tree -r -z --full-tree`, 64 MB buffer, submodule refusal), `RELEASE_GENESIS`, `gitTry` maxBuffer (A1).
3. Implement `planUpdate`, `readWorktree`, `refuseWorktreeClashes`, `readShippedTuples` with shallow deepen (A2-A4).
4. Rewire main flow, transport, marker write-or-restore, `--check`, recovery text; delete `MARKER_EXCLUDE`, `computeOwned`, `checkCollisions`, argv pathspecs (A1).
5. Run the A1 rg checks; fix until clean.
6. Run each A2 fixture singly; fix runner bugs. Record A3 outputs verbatim without editing those fixtures.
7. Build the A4 /tmp scenario by hand (init framework repo, publish two releases via the harness `publishRelease` pattern, clone consumer, run U with bun); paste evidence.
8. Run section 7 commands.
- Advisory: 1 file, under 12 turns (a rewrite costs more than the per-file rate; beyond it return a mismatch, not a hard cutoff).

## 7. Commands

From the worktree root. Never `bun run test:factory-update` (B runs the full suite).

```
AKROGON_BASE=30eb2e894ceb92ebe98e0fbb92b437875205610b
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun .claude/skills/admin-factory-update/test/lifecycle-noop.fixtures.ts
bun .claude/skills/admin-factory-update/test/lifecycle-clean.fixtures.ts
bun .claude/skills/admin-factory-update/test/untouched.fixtures.ts
bun .claude/skills/admin-factory-update/test/refusals.fixtures.ts
bun .claude/skills/admin-factory-update/test/lifecycle-retired.fixtures.ts
bun .claude/skills/admin-factory-update/test/lifecycle-edits.fixtures.ts
bun .claude/skills/admin-factory-update/test/install.fixtures.ts
bun .claude/skills/admin-factory-update/test/check-mode.fixtures.ts
bun .claude/skills/admin-factory-update/test/lifecycle-first-adoption.fixtures.ts
```

## 8. Done-when, evidence and report

Done when A1 rg outputs are clean, A2 fixtures exit 0, A3 shows only the two predicted failures with pasted lines, A4 pasted, and section 7 run. Report exact export names if they differ from section 4 (brief 2 depends on `runUpdateWithGenesis`).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
