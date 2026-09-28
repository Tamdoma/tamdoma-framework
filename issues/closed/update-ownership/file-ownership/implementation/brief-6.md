# Brief 6: markerless fixtures C9a (plan step 5, group D)

## 1. Goal

Add five markerless-adoption fixture files: clean adoption, same blob at two paths, first-parent-only version, main-history-only refusal, shallow history. Plan criterion C9 (first five cases) and decisions D4, D5, D6. Outcome: each file exits 0 singly; genuine red shown by running each adoption first through plain `runRunner` (exit 1, production genesis unreachable) before the green `runRunnerWithGenesis` run.

## 2. Numbered acceptance criteria

- C9a1: `markerless-adoption.fixtures.ts` exit 0: consumer with no marker that copied an older release's files (plain `setupPair({ marker: "none", frameworkUpdate })`): red via `runRunner` exit 1, green via `runRunnerWithGenesis(dir, [], pair.oldReleaseSha)` exit 0; matched files replaced; new incoming files installed; marker written naming the release; `issues/` consumer file survives (no retirement on adoption).
- C9a2: `markerless-two-paths.fixtures.ts` exit 0: `frameworkBase` ships identical content at `a/dup.md` and `b/dup.md` (one blob, two paths); `frameworkUpdate` changes both to new identical content; markerless adoption exits 0 with both paths equal to the new content. Trap covered: a per-blob map that keeps one path per blob would refuse one path.
- C9a3: `markerless-first-parent.fixtures.ts` exit 0: craft a release commit whose tree carries blob B at `shared/fp.md` while no main commit has it (copy the `GIT_INDEX_FILE` read-tree plus update-index plus commit-tree plus update-ref pattern from `release-publisher.ts`; parents `[main0]`, ref `refs/heads/release`, then `frameworkUpdate` and a second publish for R1 keeping the path). Markerless consumer with `shared/fp.md` equal to B adopts exit 0, proving the walk reads first-parent release snapshots rather than main history.
- C9a4: `markerless-main-only.fixtures.ts` exit 0: after setup, commit `shared/v.md` version v3 on framework main without publishing, and commit identical v3 bytes in the markerless consumer; adoption via `runRunnerWithGenesis` exits 1 with reason `unmatched-overlap`, tree, index, and no-marker state unchanged. The v3 blob exists only in main history, never in a published release.
- C9a5: `markerless-shallow.fixtures.ts` exit 0: (a) after setup, `git -C consumer fetch --depth=1 tamdomasource <release>` makes the consumer shallow (assert `git rev-parse --is-shallow-repository` prints true); adoption completes exit 0 via automatic deepen; (b) adoption with a bogus genesis (`0000000000000000000000000000000000000001`) exits 1 naming the missing history, with tree unchanged and no marker file created.
- Paste per file: the red `runRunner` output line, the green ok lines, and the first setup failure met, if any.

## 3. Read-first list

- `.claude/skills/admin-factory-update/test/fixture-harness.ts` (`setupPair` with `marker: "none"`, `runRunnerWithGenesis`, `publishRelease`, asserts)
- `.claude/skills/admin-factory-update/test/release-publisher.ts` (index-file release pattern to copy for C9a3)
- `.claude/skills/admin-factory-update/test/lifecycle-first-adoption.fixtures.ts` (adoption assert shape)
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/update-ownership/file-ownership/plan.md` C9, D4-D6
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the index only on a gap.

## 4. Change list and needed interfaces

Five new files in `.claude/skills/admin-factory-update/test/`: `markerless-adoption.fixtures.ts`, `markerless-two-paths.fixtures.ts`, `markerless-first-parent.fixtures.ts`, `markerless-main-only.fixtures.ts`, `markerless-shallow.fixtures.ts`. Filenames must end `.fixtures.ts`.

Use `setupPair({ marker: "none", ... })` and `runRunnerWithGenesis(dir, args, pair.oldReleaseSha)` (signature in the brief-2 return; if it differs, stop and report, do not guess). Extra consumer commits after setup require re-reading head for delta asserts. Framework-side commits after setup require `git(consumerDir, ["fetch", "-q", "tamdomasource"])` before running. No-marker assert: `existsSync(path.join(dir, ".claude/installed-release"))` is false. For C9a3 the crafted release must precede the normal second publish so the chain stays first-parent linear.

## 5. Do-not, reasons and exceptions

- Do not edit U, harness, replay, or existing fixtures (a failure caused by those files is a mismatch with pasted evidence). Exception: a revised brief from B.
- Do not skip the red run (fail-first is the proof the green run exercises provenance, not luck). Exception: none.
- Do not assert exact missing-history wording beyond naming a commit or the cause. Exception: none.
- Do not run the full `test:factory-update` glob (B runs it). Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface. Exception: a revised brief from B authorizing that change.
- Restated: exclusions stand because shared files belong to other briefs and red-then-green is this unit's proof; the only exception path is a revised brief from B.

## 6. Ordered steps

1. Read harness, release-publisher, first-adoption fixture, plan C9/D4-D6 (all criteria).
2. Write `markerless-adoption.fixtures.ts`: red run, green run, replacement plus install plus marker plus no-retirement asserts (C9a1).
3. Write `markerless-two-paths.fixtures.ts` per section 2 (C9a2).
4. Write `markerless-first-parent.fixtures.ts`: craft the release commit, verify with `git show`, then adopt (C9a3).
5. Write `markerless-main-only.fixtures.ts`: main-only commit plus consumer twin, refusal asserts (C9a4).
6. Write `markerless-shallow.fixtures.ts`: shallow case plus bogus-genesis case (C9a5).
7. Run each file singly; paste red line, first failure, and ok lines per file.
8. Run section 7 commands.
- Advisory: 5 files, under 20 turns; beyond it return a mismatch, not a hard cutoff.

## 7. Commands

From the worktree root. Never `bun run test:factory-update` (B runs the full suite).

```
AKROGON_BASE=30eb2e894ceb92ebe98e0fbb92b437875205610b
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun .claude/skills/admin-factory-update/test/markerless-adoption.fixtures.ts
bun .claude/skills/admin-factory-update/test/markerless-two-paths.fixtures.ts
bun .claude/skills/admin-factory-update/test/markerless-first-parent.fixtures.ts
bun .claude/skills/admin-factory-update/test/markerless-main-only.fixtures.ts
bun .claude/skills/admin-factory-update/test/markerless-shallow.fixtures.ts
```

## 8. Done-when, evidence and report

Done when all five files exit 0 singly, each with a pasted red line and green ok lines, and section 7 run. One mechanism line per file in the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
