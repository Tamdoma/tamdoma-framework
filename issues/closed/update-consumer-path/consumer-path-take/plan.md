# Plan: consumer-path-take

Slot A, plan.synthesis, 2026-11-26. Worktree `/home/ivan/.akrogon/worktrees/framework/consumer-path-take`, base `5c6a01bc14`. Synthesized from `brief.md` and the locked `design.md`; no brief/design conflict found. The design's "Open for the plan" line is answered under D6.

## Read-first paths

- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` — `planUpdate` (rows in order: `consumer-path` refusal, equality, clean-add, `n !== undefined && i !== undefined` write+local-edit, retire), the `Refusal` type union, `failBoth` (writes both streams today), the top-level catch (same), `runUpdateWithGenesis` (exit-1-before-exit-2 ordering, `refuseWorktreeClashes` feeding `dirty`, the exit-2 stop line build, the commit body's `Overwrote local edits:` list reading `plan.localEdits`).
- `.claude/skills/admin-factory-update/test/fixture-harness.ts` — `setupPair` (synthetic framework/consumer temp repos), `runRunner`/`runRunnerWithGenesis` (spawn the real updater as a subprocess), `snapshotInventory`/`assertTreeUnchanged`, `publishRelease`. Nothing here changes.
- `.claude/skills/admin-factory-update/test/consumer-path.fixtures.ts` — rewritten at planning into the six per-criterion cases.
- `.claude/skills/admin-factory-update/test/history-read-retired-path.fixtures.ts` — pre-existing direct-jump retirement coverage for the byte-identical shape (R0→R2 straight, no sequential update).
- `.claude/skills/admin-factory-update/test/replay-consumer.ts` — `runAdoption` line ~595 reads the exit-2 stop list; moved to stderr at planning; runs in no check (design `## Unproven`), the reviewer reads the change.
- `.claude/skills/admin-factory-update/SKILL.md` — `## Stopped runs`, `## Flags`.
- `issues/chart/update-consumer-path/forks/stop-recovery.md` (main checkout) — the 1a/2a/3a picks and binding avoidance mechanisms.
- `learnings/history/2026-11-18-publish-release-reads-main-not-checkout.md` — `publishRelease` builds from `refs/heads/main`; fixture B's R2 publish is a plain tip publish, unaffected.
- `learnings/history/2026-09-26-doc-gate-misses-second-changed-claim.md` — grep the doc for every claim describing a changed surface; SKILL.md is the only doc hit (verified below).
- `docs/reference-index.md` (configured `grounding.index` in `issues/config.yaml`) → `.claude/skills/AREA.md` (fixture tests live beside the skill; `framework:verify:cheap` wiring) and `.claude/guides/testing.md` (cheaper-proof rule, merge-cost duty).

## Interface inventory (needed, all existing)

- `planUpdate(input)` / `Refusal` / `UpdatePlan` / `ownedPaths` — edited in place; the markerless branch and all other rows keep their exact semantics.
- `failBoth(message, code)` — every exit path funnels through it; one edit covers all refusal/stop/error writes.
- `entriesEqual(h, i)` — the byte equality test the equality row already uses.
- Fixture harness as above; no new helper needed beyond the rewritten fixture file's local `expectExactStderr`.
- `runRunnerWithGenesis` — no longer needed by the rewritten consumer-path fixtures: every sequential run shape stays free of retired-candidate provenance walks (verified: `custom/p.md` is owned at every step, so `readShippedTuples` returns early on the empty path set). The retirement leg is therefore covered by the sequential shape the criterion names.

## Credentials

`akrogon status consumer-path-take` prints no `Missing:` lines; `env_names` is empty. The design names no credential. No grants, no paid operations; every proof is local fixture spawns. No operator blocker.

## Decisions

- **D1 (design, locked): delete the `consumer-path` refusal row and reason.** In `planUpdate`'s marked branch remove the `h !== undefined && i === undefined && n !== undefined` → `consumer-path` row and drop `"consumer-path"` from the `Refusal` reason union. Verified: the reason appears only in the runner and the old fixture file (grep 2026-11-26); `.claude/hooks/infrastructure/default-browser-policy.ts` imports `loadReleaseTrees`/`ReleaseIdentityMissing` and never the `Refusal` type.
- **D2 (design, locked): widen the write row.** After the equality row (`n` and `h` present and equal → nothing, unchanged) and the clean-add row (`h === undefined && i === undefined && n !== undefined` → write, no local edit, unchanged and above), the row `n !== undefined && i !== undefined` widens to `n !== undefined`, pushing a write plus a local edit when `h === undefined || i === undefined || !entriesEqual(h, i)`. Resulting invariant (design): with a marker, a write is a local edit iff HEAD and installed differ, where absent HEAD matches only absent installed. The markerless branch (`installed === null`) is untouched.
- **D3 (design, locked): byte-equal is no operation.** The equality row already covers 2a: byte-identical consumer entries produce no operation, no local edit, no commit-body entry. No new code for this; the case proves it.
- **D4 (design, locked): one write per failure, stderr only.** `failBoth` writes the message once to stderr and exits with the code (the stdout write is deleted). The top-level catch writes `Error: <message>` once to stderr, exit 1. `outLine` (exit-0 output) stays on stdout. The test-only `run-with-genesis.ts` catch is out of the design's named surfaces and unchanged: it fires only on unexpected errors, not on any refusal or stop shape.
- **D5 (design, locked): nothing else moves.** The exit-1-before-exit-2 ordering, `refuseWorktreeClashes` (which now receives the new write operation, so `dirty` covers uncommitted changes at claimed paths), the exit-2 stop list format, and the commit body assembly reading `plan.localEdits` are all unchanged. Root-files `SharedStop` text and other refusal reasons keep their text (signpost 3a).
- **D6 (design "Open for the plan", answered): no caller in this repo reads the updater's non-zero stdout.** Verified by grep over the repo outside `test/`: the only consumers are `.claude/skills/admin-fetchmerge/scripts/run-root-artifact-merge.ts` (spawns the runner inheriting stdio and forwarding argv — stream-agnostic), `runReleaseRunner` (child stdio inherited, confirmed pass-through), and the hook import (library functions only). The exit-2 stop list's only programmatic reader is `replay-consumer.ts` `runAdoption`, moved to stderr in the test commit. External consumer scripts are not inspected (design).
- **D7 per-case failure collection in the rewritten fixture.** `consumer-path.fixtures.ts` wraps each of the six cases in its own pair with cleanup in `finally`, collects failures, and throws one aggregate error. Rationale over the house style of aborting at first failure: the runner collects per file already, and one red run at planning shows every case instead of only the first — required because the cases are independent criteria proofs. The implementer gets complete failure attribution in one log.
- **D8 deliberate breaks are the natural reds.** Standing design asks each new behavior to show one deliberate break turning its fixture red, naming "restore the refusal row" and "restore the stdout write". At planning the refusal row is present and the stdout write is present — the natural red evidence below is exactly those two break states. Recording them as the demonstration; no post-implementation temporary break adds information.
- **D9 genesis fixture correction.** The `genesis.fixtures.ts` "output names no commit" assertion passed only because the doubled write repeated the genesis SHA; the ls-tree-first error shape carries exactly one commit (probed: `git ls-tree` on an absent object fails `fatal: not a tree object` naming nothing). The assertion is dropped with an in-file note. This is a correction to a test whose premise the stream fix voids, not a criterion change.
- **D10 SKILL.md edit.** `## Stopped runs` gains the clause that the exit-2 list includes consumer files at paths the release newly ships and that `--overwrite` takes them; `## Flags --overwrite` keeps its wording (it still fits: completes a stopped run, overwritten edits listed in the commit body). No other doc names the changed surfaces (grep over `docs/`, `.claude/README.md`, `.claude/guides/`, all `SKILL.md`s, `CLAUDE.md`, `README.md` — zero hits for `consumer-path`, the stop text or exit-2 semantics outside the skill itself).

## Waves

Implement mode: **serial-solo**. Every grouping attempt collapses to one unit per wave: the runner change (D1, D2, D4) is one small diff in one file the implementing seat can verify in minutes, and the SKILL.md edit is one clause; splitting them across workers buys nothing and the test-first commit already exists. implement-issue's rule applies: A implements the plan itself with no workers.

File/criterion checklist:

1. `scripts/run-factory-update.ts` — D1, D2, D4 (criteria 1–5 mechanism).
2. `.claude/skills/admin-factory-update/SKILL.md` — D10 (doc for criteria 1 and 3).
3. Test files: already committed at planning in `953c48511a` (criteria 1–6 proofs). No further test edits.
4. Docs: `.claude/skills/admin-factory-update/SKILL.md` is the one affected agent doc; no human doc is affected.

## Criteria, observations and proof

Every proof command is `akrogon run-check --name <label> -- bun run test:factory-update` from the worktree root, run once at implement end after the product change; the fixture file judges exit codes, stderr/stdout content, file bytes, markers, inventory and commit bodies. Boundary: the real `run-factory-update.ts` as a subprocess against temp framework/consumer git repos — the real product boundary, per standing design. Size: minutes (65 files, ~100 s measured at base). Rerun trigger: any change to `run-factory-update.ts`, `root-files.ts`, the fixture harness or any fixture file. No paid runs exist in this leaf. No restart boundaries: the suite is a single bounded foreground run.

| criterion | case(s) in `consumer-path.fixtures.ts` | state before → after, product failure caught |
| --- | --- | --- |
| 1 differing bytes: stop, preview, overwrite | `criterion-1-differing-bytes` | before: exit 1 `consumer-path` refusal, no recovery path. after: plain exit 2 with stderr exactly `custom/p.md\n<seed line>\n`, stdout empty, tree/marker untouched; `--check` exit 0 printing `write:`/`local-edit:` lines; `--overwrite` exit 0, file holds release bytes, commit body lists the path under `Overwrote local edits:`, marker names the release. Catches: the #932 dead end and any regression that stops listing or stops overwriting. |
| 2 identical bytes: no operation; later retirement | `criterion-2-identical-bytes`, `criterion-2-retirement` | before: refusal even for identical bytes. after: `--check` names no write or local edit for the path; plain run exit 0, bytes untouched, no commit-body entry; the R2 drop removes the file with no body entry, inventory delta exactly `removed:custom/p.md` (+marker). Catches: zero-change bytes producing stops, and dropped paths surviving. |
| 3 #932 rename shape | `criterion-3-rename-shape` | before: `--overwrite` exits 1 on `consumer-path` for Y. after: one `--overwrite` run exits 0 with both `.claude/skills/x-skill/SKILL.md` (release X bytes) and `.claude/skills/y-skill/SKILL.md` (release Y bytes). Catches: the operator decision being impossible. |
| 4 dirty at a claimed path | `criterion-4-dirty` | before and after: exit 1, but the reason changes from the masking `consumer-path` to `dirty` — with and without `--overwrite`, stderr exactly `refusal: custom/p.md dirty\n`, tree unchanged. Catches: silent overwrite of uncommitted work at newly writable paths (the binding avoidance mechanism). |
| 5 one write, stderr only | `criterion-5-streams` plus the exact-stderr assertions inside criteria 1 and 4 | before: every refusal/stop line written to both streams. after: exit-1 and exit-2 shapes write exactly once on stderr, stdout empty, pinned on file-dir-clash and plain-local-edit shapes independent of the consumer-path rows. Catches: doubled output and stdout pollution breaking stream consumers. |
| 6 markerless refusals unchanged | existing fixtures (`markerless-*`, `clashes`, `check-output` clash case, `root-*` refusals) with reads moved to stderr | before and after: `unmatched-overlap` and `file-dir-clash` refuse exit 1 with and without `--overwrite`. Catches: the widened row leaking into the markerless branch. |

Red at planning (natural, equals the design's two deliberate breaks per D8): `check plan-red-suite2: 1 implementation/check-plan-red-suite2-1795688874698-379779.log` — 64 passed, 0 skipped, 1 failed; the one failure is `consumer-path.fixtures.ts` throwing all six case failures in one run: criterion-1 `expected exit 2, got 1 err=refusal: custom/p.md consumer-path`; criterion-2-identical `--check expected exit 0, got 1`; criterion-2-retirement `update to R1 expected exit 0, got 1`; criterion-3 `--overwrite expected exit 0, got 1 err=refusal: .claude/skills/y-skill/SKILL.md consumer-path`; criterion-4 stderr is the `consumer-path` refusal instead of `dirty`; criterion-5 `non-empty stdout: refusal: docs/added.md file-dir-clash`. The same run proves every other fixture green with its reads moved, so the sweep broke nothing. An earlier run `check plan-red-suite: 1 implementation/check-plan-red-suite-1795688644693-343461.log` exposed the genesis assertion defect corrected under D9.

### Conditions traced beside each criterion

Decisions whose reach is checked: D1/D2 (the widened row), D4 (stream writes).

- C1 "plain run exits 2 writing nothing": the write-nothing half cannot be broken by D1/D2 — traced: the exit-2 stop fires before the checkout/install/marker section in program order, and a non-empty `localEdits` forces the stop whenever `--overwrite` is absent, so the decision's new rows never reach a mutation on the plain run. The exit-2 half is naturally red (shown). The exact-stderr assertion (path line, then seed line, nothing else) fails on any extra or missing line.
- C1 "--overwrite writes release bytes and lists the path": naturally red (shown). The commit-body mechanism (`editList = plan.localEdits`) is shared with the pre-existing `lifecycle-edits` proof, which stays green — the decision cannot break the body listing without breaking that fixture too.
- C2 "identical bytes untouched, no body entry": the widened row can reachably break this if the equality row is bypassed or reordered — the case's natural red cannot show that violation (the refusal preempts everything). Traced instead: the equality row sits above the widened row in row order and is evaluated first on identical h/n tuples; the case's `--check` assertion (`write:`/`local-edit:` absent) plus the plain-run body assertion catch any reordering at implement end.
- C2 retirement: the n-absent removal row is outside D1/D2's reach — traced: `n === undefined` never enters the widened `n !== undefined` row, so the retire semantics are byte-identical to base; direct-jump retirement stays covered by the pre-existing `history-read-retired-path` fixture.
- C3 rename shape: naturally red (shown). X's local-edit classification (HEAD absent vs installed present) and Y's (HEAD present vs installed absent) both flow through the same widened row, so the single overwrite run is the discriminating observation.
- C4 dirty: the reason ordering (consumer-path masking dirty) is naturally red — the case asserts `dirty` specifically. The dirty-refusal mechanism itself is pre-existing and unchanged (refusals are computed over the new write operation because `refuseWorktreeClashes` receives `plan.operations` wholesale).
- C5 exactly once on stderr: naturally red (shown) — stdout non-empty today. "exactly once" is proven by the exact-match assertions, which fail on duplication within stderr as well as on stdout bytes.
- C6: regression coverage, green before and after by construction (the reads move, not the expectations); the widened row cannot reach the markerless branch because that branch returns before it (row order, unchanged).

## Verification at implement end

1. `akrogon run-check --name impl-suite -- bun run test:factory-update` green — all criteria proofs ride this one command per the brief.
2. `akrogon run-check --name impl-cheap -- bun run framework:verify:cheap` green (configured leaf check `cheap`); the merge gate runs `framework:verify` itself — the plan adds no whole-suite requirement the brief does not name.
3. Diff review: `git diff` shows the runner rows exactly per D1/D2/D4, nothing else in `scripts/`; `run-with-genesis.ts`, `root-files.ts`, and all other scripts byte-identical.

## Implementation notes

(planning) Test-first commit `c9e48edaa0 test(factory-update): consumer-path-take criterion fixtures and stderr stream reads` on the leaf branch before any product code, carrying one `Test-Change:` trailer per touched fixture path. Amended once at planning: the first version missed the blank line before the trailer block, so git parsed zero trailers and the phase gate refused; the amend inserts only that blank line.
