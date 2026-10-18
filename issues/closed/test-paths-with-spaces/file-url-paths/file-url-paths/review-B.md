# Slot B review: file-url-paths

Date: 2026-10-18
Base: `e8668e9fc9fceb661695d1297989c2de3748478f`
Reviewed head: `722fee4d0e9d4f8a7a4a44f766a9c1102a052c00`
Verdict: **fix**

## F1 — Criterion-4 proof rejects the committed plugin itself

Location: `.claude/skills/test-verify/test/file-url-lint.test.ts:85-98`.

Real source: running the plan's `bun test ./.claude/skills/test-verify/test/file-url-lint.test.ts` against the committed head. The broad `git grep` includes `.claude/scripts/file-url-pathname.grit`, although `biome.json` includes TypeScript files only. Its comment and two GritQL pattern strings survive the test's exclusions and fail `expect(hits).toEqual([])`.

Consequence today: the planned criterion-4 proof is red on the reviewed head (5 pass, 1 fail), despite the report's earlier 6-pass claim. This blocks the planned proof for brief criterion 4. The plugin implementation itself passes all four diagnostic/allowed-input cases in the same current run.

Repair: make the proof inspect actual Biome scope and distinguish executable constructions from rule/test literals, then rerun the planned command on the committed repaired head and correct the report. Any correction of this existing test expectation follows the skill's handoff-to-A rule.

Evidence (read back using `akrogon log`):

`check review-B-file-url-lint: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/test-paths-with-spaces/file-url-paths/file-url-paths/implementation/check-review-B-file-url-lint-1792275297763-3374996.log`

The three unexpected matches are `.claude/scripts/file-url-pathname.grit:1`, `:7`, and `:8`. This failure comes directly from the leaf's new plugin and proof, so the unrelated-red retry/known-red procedure does not apply.

## Verification and scope

- The full diff mechanically replaces raw and decoded file-URL pathname sites, including the two multiline sites, without changing existing consumer expectations. No product-code defect found in those replacements. HTTP pathnames and historical issue probes remain outside the migration as designed.
- Read `brief.md`, `design.md`, `plan.md`, `implementation/report.md`, the skill references, `docs/reference-index.md`, `.claude/skills/AREA.md`, the consumer and test-verify skill pages, and `.claude/guides/testing.md`. No documented behavior changed. No AREA.md changed, no lesson removal, and no skipped/disabled planned runner configuration in the diff. Debate is off, so B debate artifacts are absent as expected.
- Read back `check-spaced-checkout-1792275119386-3285718.log`: 2 pass, including positive consumers and the deliberately reverted-site case, on final head as recorded by the report. Read back the red-plan log `check-spaced-checkout-1792274647971-2972646.log`: real consumer errors contain encoded checkout paths and missing runner/fixtures. Current spaced-copy test and upgrade helper inputs have not changed since that green proof. Keep that evidence rather than repeat the expensive run.
- Read back `check-file-url-lint-1792274211408-2778022.log`: missing plugin/registration and unmigrated sites were red. Read back the reported green `check-file-url-lint-1792274801063-3062038.log` (6 pass), but the current committed-head rerun supersedes it for criterion 4. The old green does not prove the tracked plugin is excluded correctly.
- Read back the kept `check-cheap-1792275248682-3346081.log` from the report's successful final-head `akrogon verify`: configured lint ran (1560 files, warnings/infos, no plugin errors), typechecks and other configured checks ran. No full-check rerun needed for this review-only pass. Cheap checks do not include the red criterion proof.
- `check review-B-inventory: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/test-paths-with-spaces/file-url-paths/file-url-paths/implementation/check-review-B-inventory-1792275278971-3369073.log` records the clean worktree, reviewed head, complete file inventory and commit trailers. No code edited or committed during review.

## Test-Change trailers

Judged against the installed `src/test-files.ts` path rule. All existing changed test/helper paths have trailers. Mechanical migrations cite design D1 and preserve assertions. The upgrade addition cites criterion 1 and keeps previous expectations. The clone correction cites actual consumer git operations required by criterion 1. Excluding synthetic test literals is justified by criterion 4's construction scope, but its incomplete scope handling is F1.

### `722fee4d0e9d4f8a7a4a44f766a9c1102a052c00`

```text
Test-Change: .claude/skills/dev-build-emdash/test/gates/script-execution-base-url.test.ts leaf design D1 mechanical migration; no expectation changed
```

### `9aaf234b8d3b255f233c34b9c51ef89354f320a3`

```text
Test-Change: .claude/skills/test-verify/test/spaced-checkout.test.ts real git operations in consumers need a clone, not a file copy
```

### `35b2e7b961296958be05838be3abf295719e0271`

```text
Test-Change: .claude/skills/test-verify/test/file-url-lint.test.ts excluded the two new test files' literal strings from the scope grep; real constructions still fail lint through the plugin
```

### `f594702d48a99dfb022d2a2b321edbb31db733e9`

```text
Test-Change: .claude/hooks/tests/fixture-install.test.ts leaf design D1 mechanical migration, decodeURIComponent dropped; no expectation changed
Test-Change: .claude/skills/admin-factory-update/test/fixture-harness.ts leaf design D1 mechanical migration; no expectation changed
Test-Change: .claude/skills/admin-factory-update/test/replay-consumer.ts leaf design D1 mechanical migration; no expectation changed
Test-Change: .claude/skills/admin-factory-update/test/root-meta.fixtures.ts leaf design D1 mechanical migration; no expectation changed
Test-Change: .claude/skills/admin-factory-update/test/schema-gate.fixtures.ts leaf design D1 mechanical migration; no expectation changed
Test-Change: .claude/skills/admin-factory-update/test/transition-five.fixtures.ts leaf design D1 mechanical migration; no expectation changed
Test-Change: .claude/skills/admin-factory-update/test/transition-single.fixtures.ts leaf design D1 mechanical migration; no expectation changed
Test-Change: .claude/skills/dev-build-emdash/test/fixture-structure.test.ts leaf design D1 mechanical migration, decodeURIComponent dropped; no expectation changed
Test-Change: .claude/skills/dev-build-emdash/test/gates/conversion-dist-root.test.ts leaf design D1 mechanical migration; no expectation changed
Test-Change: .claude/skills/dev-build-emdash/test/gates/run-gates.test.ts leaf design D1 mechanical migration; no expectation changed
Test-Change: .claude/skills/dev-build-emdash/test/gates/script-dist-binding.test.ts leaf design D1 mechanical migration; no expectation changed
Test-Change: .claude/skills/dev-build-emdash/test/gates/sitemap-emdash.test.ts leaf design D1 mechanical migration; no expectation changed
Test-Change: .claude/skills/dev-build-emdash/test/helpers/copy-fixture.test.ts leaf design D1 mechanical migration, decodeURIComponent dropped; no expectation changed
Test-Change: .claude/skills/dev-build-emdash/test/helpers/index.ts leaf design D1 mechanical migration, decodeURIComponent dropped; no expectation changed
Test-Change: .claude/skills/dev-build-emdash/test/preload/ssr-family-as-collection.ts leaf design D1 mechanical migration, decodeURIComponent dropped; no expectation changed
```

### `09031634570da42d3547ddce2451c7d40ac4ed3f`

```text
Test-Change: .claude/skills/dev-build-emdash/test/upgrade.test.ts added one case proving default deps resolve real file paths; no existing expectation changed
```

## Operator actions

None.

## 2026-10-18 check.repair

Read both initial reviews, the current brief/design/plan/report, and the skill references. Head remains `722fee4d0e9d4f8a7a4a44f766a9c1102a052c00`, with a clean worktree and no repair diff. Neither review identifies a product-code Fix for B. No operator action is open.

Evidence, read back with `akrogon log`:

`check repair-B-handoff-head: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/test-paths-with-spaces/file-url-paths/file-url-paths/implementation/check-repair-B-handoff-head-1792275375151-3402573.log`

No code changed or commits created. No proofs or full checks rerun because this pass only routes the two existing proof corrections; the current red criterion-4 evidence above remains applicable. A must rerun the affected planned proofs on its repaired head and run `akrogon verify` before returning for review.

### Handed to A

- **A-F1** (`review-A.md` F1): criterion 1 lacks the spaced-copy case for `script-execution-base-url.test.ts`. Exception: a missing case runnable through existing machinery. Add that suite to the existing `consumerSteps` list in `spaced-checkout.test.ts`, then run the planned spaced-checkout proof. No runner or fixture factory is missing.
- **B-F1** (this review's F1): the criterion-4 grep rejects the committed GritQL pattern strings outside Biome's TypeScript scope. Exception: correction of an existing test expectation. Correct the scope proof in `file-url-lint.test.ts`, rerun its planned command on the committed repaired head, and update the implementation report's superseded green claim.

A's N1–N3 remain nonblocking observations, not additional repair requirements. No changes to locked brief/design or live grants are needed. Requested next phase: `check.fix`, slot A.

## 2026-10-18 check.review after check.fix

Prior base/head: `e8668e9fc9fceb661695d1297989c2de3748478f` / `722fee4d0e9d4f8a7a4a44f766a9c1102a052c00`.
Handed-off base/head: `edf36f8068d93091b068a5da2ed46b66cbcc8ec9` / `dc04522a159731382e46741fecbd8a7f84ab9449`.
Verdict: **ready**. Both blocking findings resolved. No new repair defect or operator action found.

Computed `git range-diff` between those two ranges: the original five commits are unchanged, with only `0134ac41f` and `dc04522a1` added. Reviewed those two repair commits only. No conflict resolutions, AREA changes, lesson changes, or documented behavior changes. Read the current brief/design/plan/report and skill references again.

- **B-F1 resolved** by `0134ac41f81b2be4571b9e25aa5f3b158cf13d46`: scope comes from the committed Biome includes, whose current glob forms the matcher handles. GritQL strings are excluded by scope, proof literals remain excluded, and no-match no longer throws through git grep. The configured lint plugin still checks executable constructions, including multiline expressions and the two proof files. Read back `check-file-url-lint-1792275492447-3458033.log`: 6 pass, 0 fail after repair and refresh, superseding the earlier green claim.
- **A-F1 resolved** by `dc04522a159731382e46741fecbd8a7f84ab9449`: `script-execution-base-url.test.ts` is in the real spaced-copy consumer list. The exclusions comment now correctly describes raw sites. Read back `check-spaced-checkout-1792275484147-3425601.log`: positive case and deliberate reverted-site case both pass (2 pass, 0 fail). This run follows the final test edit. Compared pre-refresh repair head `3aebe20b0` with handed-off head: main added phase-capture/client-voice-spine work, with no change to this proof's consumer scripts, tests, fixtures, install config or lockfile. Keep the current green evidence without a redundant rerun.

Read back the reported post-refresh `akrogon verify` log `check-cheap-1792275522218-3458875.log`: configured lint/typechecks/checks completed, with no plugin errors. The report records the green receipt on `dc04522a1`. No code edited or committed during this re-check.

Review command evidence, each read back using `akrogon log`:

`check recheck-B-range: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/test-paths-with-spaces/file-url-paths/file-url-paths/implementation/check-recheck-B-range-1792275543462-3478805.log`

`check recheck-B-proof-inputs: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/test-paths-with-spaces/file-url-paths/file-url-paths/implementation/check-recheck-B-proof-inputs-1792275556246-3482919.log`

The latter also confirms a clean worktree and passing `git diff --check`. A's prior N1 and N3 are resolved by these repairs. N2 is outside the repair diff and remains a prior nonblocking observation; B holds no new reusable Nit from this re-check.

### Repair Test-Change trailers

Both changed paths match `src/test-files.ts`. Both trailers cite the corresponding review finding and its brief outcome. The unchanged rebased commits retain the previously reviewed trailers, as confirmed by range-diff and the recorded log.

```text
0134ac41f81b2be4571b9e25aa5f3b158cf13d46
Test-Change: .claude/skills/test-verify/test/file-url-lint.test.ts review-B F1: scope proof matched non-TS plugin file and never distinguished literal strings; corrected to biome files.includes scope

dc04522a159731382e46741fecbd8a7f84ab9449
Test-Change: .claude/skills/test-verify/test/spaced-checkout.test.ts review-A F1: missing spaced consumer for the two multi-line migrated sites; exclusion comment corrected to raw
```

## 2026-10-18 merge: applied stack rejected

Attempt: `3a638d55-4c08-4d03-9b59-a9d15daca222`.
Rebase target / built_on: `d1dcc899d144c39107fa4f3b06c7fadd003696a6`.
Tested stack head: `2ad1f1af21742bb5f12daff1bc15a4cfc528da00`.
Prior reviewed holder head: `dc04522a159731382e46741fecbd8a7f84ab9449`.
Members: unit-runtime, upgrade-replay, dilutor-liveness, cadence-inputs, admin-csp, extracted-entries, pages-replay, frozen-assignment, frozen-status-read, inventory-projection, launch-inputs, image-delivery, media-range.

The applied top matched the prompt and had a clean worktree. No fetch, rebase, edits, commits or push performed by B. Read the current leaf context and gathered completion-owner briefs for the stack, but no completion or broadcast is authorized by a red run.

Ran exactly `akrogon verify --attempt 3a638d55-4c08-4d03-9b59-a9d15daca222`.
Setup succeeded. The configured merge command `verify` exited 1:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run framework:verify'"'"''
```

The underlying reproducing command is `bun run framework:verify`, with no additional arguments. Its `framework:verify:fast` stage failed in `hooks:selftest`; core verification did not run. Hook summary: 4216 pass, 11 fail across 4227 tests. Read the kept log via `akrogon log`:

`verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/test-paths-with-spaces/file-url-paths/file-url-paths/implementation/check-verify-1792298429948-2286377.log`

### Failure causes and disposition

- **M1:** `.claude/hooks/tests/prereq-fails.test.ts:150` expects the Pages merge test command to include every non-smoke test. The stack adds `dev-cf-pages-deploy/test/wrangler-replay.test.ts`, but `test:cf-pages-deploy` omits it. Observed: `Expected to contain: "wrangler-replay.test.ts"`. This is caused by a stacked addition, not an unrelated flaky check.
- **M2:** `.claude/hooks/tests/validate-handoff-schema.test.ts:4172` fails the leaf single-entry manifest contract: `write-satellite-publish-cadence/phases/dry-run: required should list network_root: ["network_id"]`. The stack changes this subroutine's required input from network_root to network_id. The failure is causally connected to that stacked change.
- **M3:** `.claude/hooks/tests/writer-proof.test.ts:261`, recorded extraction pair, returns 1 with `water-heater-plans pricing-tiers unresolved-ref` for `blocks[1].heading=Essential: $9/mo` and `blocks[2].heading=Complete: $19/mo`. The stack changes the extracted-entries checker. No base disposition established, because M1/M2 already require stack rejection.
- **M4:** Eight failures in `.claude/hooks/tests/unit-outcome-spine.test.ts` (satellite-update and rendered-review, stages 1–4) report seeded SHA mismatches for `.spec/workspaces/seo/satellite-network/u7-update-net/satellite-network-config.json` and the equivalent `u7-review-net` path. Both seeded config files change in the stack. No base disposition established.

The unrelated-red retry/known-red rule does not apply to this run: M1 and M2 trace directly to stack changes. With recorded members B cannot repair this top in place. Route through `check.fix --attempt` to record the red stack and restore the holder for its next solo merge turn, as the merge skill requires. No merged check or push attempted.

Causal trace, read back with `akrogon log`:

`check merge-B-stack-cause: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/test-paths-with-spaces/file-url-paths/file-url-paths/implementation/check-merge-B-stack-cause-1792298485393-2345326.log`

An earlier inspection `merge-B-red-cause` exited 2 because it used the wrong hook test path (`real-cloudflare.test.ts` instead of `prereq-fails.test.ts`); the corrected trace above supersedes that inspection and does not alter the verify result.

Observed phase result: `stack red; holder turn restarts alone`. This pass ends without a push. The command retained merge scheduling and will start the holder alone under a new attempt.

## 2026-10-18 merge: holder-only attempt green

Attempt: `6ddccfe2-5d95-44cc-bea3-61d2fad53bf5`.
Built on: `d1dcc899d144c39107fa4f3b06c7fadd003696a6`.
Tested head: `a12e272beefa18cd1e640c4395784d032945cec8`.
No members. Applied top matches the prompt, worktree is clean, and the diff contains only this leaf's 29 files. No code edits, commits, fetch or rebase performed by B.

Ran `akrogon verify --attempt 6ddccfe2-5d95-44cc-bea3-61d2fad53bf5`: setup 0, configured merge check verify 0, merge receipt green on the tested head. Both fast and core verification completed, including the longer site-capture work. No red retry, known-red waiver or advisory failure needed. The earlier red belonged to the rejected multi-leaf stack and is not evidence against this head.

Kept evidence, read back with `akrogon log`:

`check merge-B-holder-top: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/test-paths-with-spaces/file-url-paths/file-url-paths/implementation/check-merge-B-holder-top-1792298540012-2356568.log`

`verify verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/test-paths-with-spaces/file-url-paths/file-url-paths/implementation/check-verify-1792299291264-2356648.log`

Read the completion owner's brief before the push. Proceeding to `merged --check` for the tested head and trailer gate, then the command-owned push.

Final merge gate returned `ok`. The command-owned push returned `moved merged` and `deployed d1dcc899d144..a12e272beefa`, exit 0. The completion owner is the enclosing `test-paths-with-spaces` epic; its other leaves remain open. No `issue complete` or `epic complete` line was printed, so no broadcast was sent. Read the epic index and its sibling briefs to confirm completion scope. This leaf is merged.
