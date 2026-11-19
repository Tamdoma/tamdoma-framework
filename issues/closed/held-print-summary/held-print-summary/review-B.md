# Review B: held-print-summary

Date: 2026-11-18
Phase: check.review, initial blind review
Base: `0b8ae046ae8be815e8fdb85345c837b95f0be1b0`
Reviewed head: `1a69c2632049164e9506c34a1020a3e0de1b0689`
Verdict: **ready**

## Findings

No Fixes, Nits or operator actions. Reviewed the complete ten-file diff
against brief criteria 1–5, design bindings and exclusions, plan D1–D13,
and the implementation report. No peer review was read or requested.

The helper groups exactly reason, step and skill, preserves first-seen
order, computes the common directory by complete path segments, and
keeps newly missing entries outside groups. Singleton lines use the same
formatter as the full reader. Every automatic caller renders the entries
from one pruning read. The notice drain still returns immediately when
there is no notice, and advance output remains inside the advanced branch.
The state, liveness/pruning and commit decisions are unchanged.

Opened `docs/reference-index.md`, the hooks/workflow area entry points,
and the changed behavior's `invoke-contract.md` page. Its grouped-output
description agrees with the live callers and full reader.
`admin-project-status/SKILL.md` still names the unchanged reader command.
No AREA.md changed, so no changed-area path listing is required.

## Verification

Reused completed evidence on the exact reviewed head. No code, helpers,
fixtures, runner configuration or proof inputs changed after that run.
The worktree is clean. No missing evidence or concrete concern required
another check run. No covered live or paid operation was launched.

- E1: Read back with `akrogon log`:
  `check implement-held-print-proofs: 0 implementation/check-implement-held-print-proofs-1795036768315-81384.log`.
  The report's command runs the three planned files with `bun test --isolate
  --timeout=60000`, without filtering: **48 pass, 0 fail, 389 assertions**.
  The timing ledger confirms completed run
  `52139cc9-03cd-45cf-8a9a-9f144979a3bc`, after both commits.
- E2: Read back the configured cheap log and checked verify run
  `22a75bed-e38b-4c47-a58b-59d60b582acc`: recorded base/head match this
  review, status is 0, and output records
  `verify cheap: 0 implementation/check-cheap-1795036795776-84701.log`
  followed by `verify leaf 1a69c2632049164e9506c34a1020a3e0de1b0689: green`.
  The configured check ran through `akrogon verify`; no checks or runner
  configuration changed in the diff.
- E3: Read back the red-before-product log
  `implementation/check-held-print-summary-tests-red2-1795036433426-4012675.log`
  and the four deliberate-break logs named in the plan. They show the
  missing export/old flat output, missing entries incorrectly grouped,
  singleton details lost, an unwanted reader line, and an invented shared
  folder rejected. The current E1 run passes after those temporary breaks
  were discarded. `git diff --check` is clean.

Criterion coverage:

- C1: Real checkpoint approve/skip and advance spawns exercise the shared
  renderer wiring. Helper tests compare 3 versus 318 live paths, and the
  notice drain exercises 318 plus a singleton. Counts, folders, singleton
  details and the full-reader command are checked.
- C2: Singleton full-line and no-reader assertions remain, with a new
  exact singleton/drain case and disjoint-directory count-only case.
- C3: Two deleted untracked siblings retain separate full missing lines,
  do not affect the surviving group's count, and disappear on the next
  read, both at the reader/helper boundary and after a real advance.
- C4: Empty render/drain/advance and the existing checkpoint-empty and
  no-notice assertions cover silence.
- C5: The reader is spawned against the 318-plus-one state and returns
  319 full held lines. Its production loop still consumes `.lines`.

There are no planned model choices, proof-command corrections, credential
requirements or live grants. Leaf check logs have completed timing-ledger
entries; there is no unexplained paid/live activity or abandoned capture.

## Test-Change trailers

Target range: `0b8ae046ae8be815e8fdb85345c837b95f0be1b0..HEAD`.
Checked the path rule in akrogon's `src/test-files.ts`. All three changed
existing test files match it. Commit `f37dc8a73e8fc9fb062e102607165729562c4af3`
has these trailers:

```text
Test-Change: .claude/hooks/tests/held-files.test.ts adds grouped-print, drain, lone-path, no-shared-folder, missing-pair, reader-full-list and empty cases for criteria 1-5; no existing expectation changed.
Test-Change: .claude/hooks/tests/checkpoint-skip.test.ts adds the approve/skip grouped-print case for criterion 1; no existing expectation changed.
Test-Change: .claude/hooks/tests/step-commit-baseline.test.ts adds the advance grouped/missing-pair and empty-list cases for criteria 1, 3 and 4; no existing expectation changed.
```

Each cites this brief's outcomes and accurately describes the diff. The
existing assertions were retained. The held-reader test helper's return
type was narrowed to the new exported path-carrying type without changing
its behavior. The product commit changes no test files.

## Merge attempt 302af39a-a118-40c0-b614-66dc18cb1c9d

Rebase target: `a7062d76dbecbdbe44855729464efbd46a31a6fb`.
Applied/reviewed top: `053cbb7f3acc4502e90ba5458440587e01e9128f`.
The worktree is clean. `git range-diff
0b8ae046ae8be815e8fdb85345c837b95f0be1b0..1a69c2632049164e9506c34a1020a3e0de1b0689
a7062d76dbecbdbe44855729464efbd46a31a6fb..053cbb7f3acc4502e90ba5458440587e01e9128f`
reports both commits unchanged (`=`), now `eb31cfb7a` and `053cbb7f3`.

The command's land verification run
`95ee2c9a-8edf-4b4f-9ea5-54f3057be23d` completed red on that top:
`verify verify: 1 implementation/check-verify-1795039459425-1094810.log`.
Read back with `akrogon log`. The exact configured command was
`bun run framework:verify`, invoked by
`akrogon verify --attempt 302af39a-a118-40c0-b614-66dc18cb1c9d`.

Failing tests and output:

- M1: `private browser boundary > after a font check ends its private browser and runtime are gone; the version read cleans up the same way`:
  `live private browser port`, received null, at
  `.claude/workspaces/seo/satellite-network/test/chain-capture-private-browser.test.ts:376`.
- M2: `private browser boundary > the private launch picks CDP_BROWSER_BINARY, then CHROME_PATH, then the pinned Chromium — never PATH — and chromeVersion is its --version`:
  `CHAIN_FONT_REFUSED site-2 http://127.0.0.1:36557/: browser navigation failed: goto: net::ERR_CONNECTION_REFUSED`.
- M3: `serveMediaRange streams a late window and cancels the source before it ends`:
  expected `windowFetch.cancelled` true, received false, at
  `.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts:314`.

The satellite runner ended with 204 pass, 1 skip, 2 fail; the deploy runner
with 623 pass, 1 fail. The configured command ended by its own verdict,
exit 1. None of these tests, browser launch/navigation, HTTP fixture
servers or media streaming are changed by this leaf. The rebased diff is
the ten reviewed held-print files only; no plausible cause connects its
pure renderer and print wiring to M1–M3. Disposition: one unchanged-head
retry through the same `akrogon verify --attempt` command, before any repair.

Retry result: **inconsistent, cleared by a green retry**. The same
`akrogon verify --attempt 302af39a-a118-40c0-b614-66dc18cb1c9d` command
completed exit 0 as run `d30cee8b-875b-4d49-9751-6da3fea8d142` on unchanged
head `053cbb7f3acc4502e90ba5458440587e01e9128f`:
`verify verify: 0 implementation/check-verify-1795040235910-1505254.log`;
`verify merge 053cbb7f3acc4502e90ba5458440587e01e9128f: green`.
Read back the log with `akrogon log`: M1, M2 and M3 all pass, as do the
held-print criterion tests, and the core stage ends exit 0 after 671.2s.
No code change, known-red override or base-red filing was needed.

The first `merged --check --attempt` refused frozen-file citations for
`hook-state-tracking.ts`, `step-commit.ts`, and `advance-phase.ts`. Comparing
the reviewed head to the rebased top traces these differences to main's
`design-close-evidence` commits: `d44b380f1` preserves dispatch identity and
narrows identity equality to ownership fields; `be339683e`, `f556a78d6` and
`8958f7fff` implement stored close evidence and legacy recovery.
Added empty commit `1f1bd84c6` carrying one `Test-Change:` trailer per
refused path, citing those sources. No source, test expectation or tree
changed (`git diff 053cbb7f3..HEAD` is empty). Re-running verification and
the merge gate on that metadata-only head.

Verification reused green receipt `d30cee8b-875b-4d49-9751-6da3fea8d142`
for the identical tree `cce8ef15d6a9541c39ad12689173c7b33dbe57db` on
head `1f1bd84c6`. The repeated
`akrogon phase held-print-summary merged --slot B --check --attempt
302af39a-a118-40c0-b614-66dc18cb1c9d` returned `ok`. The completion owner is
the standalone issue `held-print-summary`; its only leaf brief was gathered
for the completion broadcast.
