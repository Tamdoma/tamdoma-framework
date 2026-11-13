# Review B: reasoned-map

Initial blind review, 2026-11-13. Verdict: **ready**.

Base / target (`origin/main`): `b0af6392815c5a48566cdb238d8aacf0ceddc851`.
Reviewed head: `d610227a895d9900062924e6b5207483e187cf5f`.

## Findings

No Fixes, Nits, unresolved questions, or operator actions. Reviewed the complete 14-file diff against the brief, design, plan D1–D8, implementation report, phase instructions, extension wiring, schemas, emitter and independent verifier contracts. No code changes or commits made in this pass. The peer's review was not read.

## Criteria and evidence

All cited logs were read through `akrogon log`.

- E1 / criterion 1: All three schemas require nonempty string reasons on redirect, merged and external rows. Materialization scans the complete authoring decisions array before schema validation and reports every reasonless rule-emitting source. Existing exclusion confirmation/reason requirements and bare live-route/unresolved rows remain supported. The planning reproduction is red for the intended defect, then green after implementation. The reasoned mixed-disposition case freezes, and the existing real CLI chain covers proposal → freeze → emit → independent verification with reasoned input.
- E2 / criteria 2–3: Both CLI success lines call the same helper over normalized proposal entries. Counts and shares use all entries and rule-emitting entries respectively. Only populated target groups are divided, so zero redirect rows produce an empty view. Sorting is descending count with target tie-breaking. External targets, source dispositions/reasons and live-route sources are retained. The unresolved halt retains its previous fields and adds the view. No count/share threshold or persisted artifact field was added.
- E3 / criterion 4: Read the five changed docs and unchanged extension wiring. Proposal instructions require drafting a reasoned decision for every unresolved row using old paths, new routes and built pages, preserving/extending the existing decisions file. Script facts and checkpoint approval are explicit. Review instructions name the fan-in fields and the required mapping, genuine consolidation and retention guidance. Those claims agree with [Google's site-move documentation](https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes). No AREA.md changed, so no changed-area path listing applies. The existing reference index still reaches the owning skill and phase docs.
- E4 / verification currency: `c0a4577c39406c1c79b53aeb789525bd4863abb3` and reviewed HEAD have identical tree `609d02fcd2ec8731d61f20ef406fdaf44542e4bf`. The final commit adds trailers only. Tests, exercised code, helpers, fixtures and runner configuration have no later changes. No planned test was skipped, filtered out or disabled. Existing assertions were retained. Fixture edits add only the reasons required by criterion 1 and design's approved-map consumer contract.

Kept results under `implementation/`:

| Evidence | Result |
| --- | --- |
| `check reasoned-map-fixtures-red: 1 check-reasoned-map-fixtures-red-1794524032482-2542801.log` | 48 pass, 3 expected failures: reasonless acceptance and absent fan-in shape/ordering. Establishes fail-before for the defect and deliberate missing-behavior breaks for the view. |
| `check reasoned-map-fixtures: 0 check-reasoned-map-fixtures-1794524261888-2721726.log` | Configured `test:redirect-continuity` runs both planned tsc and fixture commands sequentially. 51 fixtures pass, 0 fail. |
| `check reasoned-map-emdash-fixture: 0 check-reasoned-map-emdash-fixture-1794524278308-2742488.log` | 9 pass, 0 fail, 222 assertions, including approved-map schema validation. |
| `check cheap: 0 check-cheap-1794524318962-2745354.log` | Required configured check passed through `akrogon verify`. Receipt `03b1aa6b-c476-4d80-8011-d057d4548b6e` records setup 0, cheap 0 and the reviewed tree. |

The report's aggregate redirect command includes the plan's exact tsc and fixture scripts, with no changed cases or scope. The recorded EmDash invocation correction adds `./` so Bun treats the named test as a path. Read both worker logs (`check-u1-emdash-fixture-1794524228885-2695790.log` and `check-u1-emdash-fixture-1794524233034-2699702.log`): the former explicitly reports no matching test and recommends that correction, while the latter runs the intended nine tests. The lane's final run repeats them successfully. This corrects runner path semantics without changing the tested file, cases or assertions. The first planning tsc failed because dependencies were absent, then installation and the same tsc command passed. Neither superseded setup/invocation error is presented as product proof.

No rerun was needed: current-tree evidence exists for every criterion and the required check, and review found no concern requiring another execution. No covered operation, paid/model launch or live mutation was performed. Earlier artifacts and timing records describe local checks only, so no grant bound/count applies. No lessons were retired and no reusable Nit remains to record.

## Test-Change trailers

Listed from `origin/main..HEAD`:

```text
5c78d233fd7e40c40efc4ee0c0eb96154c4adaca
Test-Change: adds reasonless-refusal, fan-in shape and fan-in ordering cases; adds reasons to rows that schema-validated fixtures now require

d610227a895d9900062924e6b5207483e187cf5f
Test-Change: .claude/skills/dev-build-emdash/test/fixture/inputs/approved-redirect-map.json fixture input gained required reason fields so it stays valid against the approved-map schema
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/inputs/approved-redirect-map.json fixture input gained a required reason field so it stays valid against the approved-map schema
```

Accepted against brief criterion 1, design's approved-map consumer contract and plan D6. The two EmDash paths match `src/test-files.ts` through their `test` segment and have exact-path trailers. The fixture script in `scripts/` does not match that path rule. Its changed old inputs gain required reasons, with no expectation removed or weakened. The three new behavior proofs have the recorded red-before/green-after evidence above.

## Merge attempt 09098a9b-d918-4201-a2f8-ef3cec10383b, 2026-11-13

Command-applied top and tested head: `d610227a895d9900062924e6b5207483e187cf5f`. Rebase target / built-on base: `b0af6392815c5a48566cdb238d8aacf0ceddc851`. Worktree clean. No fetch, rebase or code repair performed by B.

Initial merge receipt `323757f2-4a66-47e3-a95d-aa414c32b59b`: setup 0, `verify` (`bun run framework:verify`) exit 1. Evidence: `implementation/check-verify-1794525687626-3260530.log`, read with `akrogon log`.

- F1: `test:satellite-network`, invoked as `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/`, reports `assemble parity (criterion 4) > assembled pages and evidence drafts are byte-identical to the pre-extraction assembler` timed out after 60000ms. Its runner completed with 202 pass / 1 fail.
- F2: `hooks:selftest`, invoked as `bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 --timings=.claude/hooks/selftest-timings.json --path-ignore-patterns=.claude/hooks/tests/backlink-audit-spine.test.ts ./.claude/hooks/tests`, reports `handoff-schema-write-destination > (unnamed)` with `a beforeEach/afterEach hook timed out for this test`. Its runner completed with 5090 pass / 1 fail.
- F3: `test:variant-review`, invoked as `bun .claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs --self-test && bun .claude/skills/test-audit-design-impeccable/kit/scripts/check-review-summary.ts --self-test && bun .claude/skills/design-create-mockup/scripts/check-refine-freshness.ts --self-test`, reports `FAIL root-absolute (2.1s): exit 1: Error: blepsis press_key failed: Error: A blepsis browser is already running (mode: unknown, open pages: 4)`.

Cause judgment before retry: no plausible cause in the leaf diff. F1 assembles unrelated satellite-content fixtures and creates a historical worktree. F2's setup copies the unchanged skills/schemas/workflow trees apart from this leaf's small text/schema edits, then times out before a test verdict. F3 exercises a separate browser fixture and fails to acquire its browser session. None reports a redirect behavior or assertion failure. The aggregate completed by its own failing verdict. No process was stopped and no browser belonging to another run was closed.

Unchanged-head retry: `akrogon verify --attempt 09098a9b-d918-4201-a2f8-ef3cec10383b`, in this worktree via owned terminal `t1n1` (`reasoned-map-merge-retry`). Completed exit 0. Receipt `5fc41b00-eeff-459c-ba38-2f31f21000c9`: setup 0, `verify` (`bun run framework:verify`) 0 on the same head and tree. Evidence: `verify verify: 0 implementation/check-verify-1794526337563-3855412.log`, read with `akrogon log`; final output `verify merge d610227a895d9900062924e6b5207483e187cf5f: green`.

Disposition: **inconsistent** initial merge check. F1 passes in 30063ms, all F2 write-destination cases pass after successful setup, and F3 root-absolute passes in 4.2s with the 22-case variant self-test green. The full suite completes successfully, including the leaf's 51 redirect fixtures. No code, tests, runner configuration or expectations changed between runs. No known-red cover or intake filing applies to this green retry. Owned retry terminal removed after its exit was observed.

`akrogon phase reasoned-map merged --slot B --check --attempt 09098a9b-d918-4201-a2f8-ef3cec10383b` returned `ok`. Gathered completion-owner context from `issues/open/reasoned-map/ISSUE.md` and this standalone issue's sole leaf `brief.md`.
