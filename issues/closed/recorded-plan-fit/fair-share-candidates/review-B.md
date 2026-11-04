# Review B: fair-share-candidates

Date: 2026-11-02. Phase: check.review, initial blind review.

Base: `0b6eeb61671547331a9dcf51123818abcdb9c1c0`.
Reviewed head: `eaa9450f89ef24779ec6143389a6da1c8f0048ec`.
Verdict: `ready`.

## Findings

No Fixes, Nits or operator actions. Reviewed all six changed files against the brief, binding design, plan D1–D9, implementation report and affected consumers. No code edits or commits made during review.

## Criterion review

- F1, brief 1: the seven-site predeploy proof creates seven nonempty ideas, counts every offered candidate's carrier sites and preserves saved dilutors byte-for-byte. Its candidates have no saved carriers, so its offered-site count is the projected count for those URLs. The shared selector reserves pass-1 picks before extending any list.
- F2, brief 2: the flow's residual edges permit reassignment of the early flexible idea. The direct d1 and predeploy constrained-pool case both require the later site to receive A and the earlier site B, catching greedy starvation.
- F3, brief 3: each `(site,url)` node has one outgoing unit of capacity, pending lists are excluded before matching, and pass 2 excludes other same-site lists. Rebalance exercises multiple over-cap targets, same-site disjointness and earlier pending reservations. Both callers skip pending replacement pairs before selection and retain their locked-ledger rechecks.
- F4, brief 4: uncovered ideas are collected together with all four filter counts. Each caller halts before admission and `recordSwapIdeas`; predeploy checks two exhausted sites and both CLI suites check an unchanged ledger on exhaustion. No pass-2 extension occurs on partial coverage.
- F5, brief 5: existing carrier pairs bypass the shared URL slot. Direct d2 covers reuse at cap, and predeploy covers an over-cap carrier on another page. The original carrier-condition deliberate-break log is red at the expected membership assertion.

The flow graph implements the planned exact assignment with fixed adjacency order. Pass 2 extends one URL per idea per round using the evolving carrier tally. `REBALANCE_SAME_CANDIDATES` still compares deterministic final lists and its existing rejection proof passes. The unchanged `applyDilutorSwaps` consumer receives disjoint same-site lists as required.

## Verification

Read the saved logs using `akrogon log`, including:

- `check predeploy-red-3: 1 implementation/check-predeploy-red-3-1793654495487-550911.log`: seven-site starvation, constrained assignment, pending-candidate overlap and incomplete exhaustion reporting fail before the fix.
- `check rebalance-red-2: 1 implementation/check-rebalance-red-2-1793654676367-663518.log`: the corrected multi-target fixture, pending reservations, same-site overlap and missing counts fail before the fix.
- `check carrier-bypass-red: 1 implementation/check-carrier-bypass-red-1793654272942-543751.log`: deliberate carrier-condition break excludes the saved URL.
- `check select-green-2: 0 implementation/check-select-green-2-1793654624505-599819.log`, `check predeploy-green-2: 0 implementation/check-predeploy-green-2-1793654640354-612034.log`, and `check rebalance-green-2: 0 implementation/check-rebalance-green-2-1793654687098-669674.log`: 5, 10 and 12 passing tests respectively.

The scripts' modification times follow those earlier focused runs, so B obtained current proof rather than relying on restoration being identical:

```sh
akrogon run-check --name review-b-final-tests -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile" && bun test --isolate ./.claude/skills/write-satellite-content/test/dilutor-opener-select.test.ts ./.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts ./.claude/skills/write-satellite-content/test/rebalance-dilutors.test.ts'
```

`check review-b-final-tests: 0 implementation/check-review-b-final-tests-1793654837323-692760.log`: 27 pass, 0 fail, 255 assertions. This runs every planned focused case without filtering after the final test/helper/script changes. No proof-command correction, skipped planned test, or runner-configuration change.

The completed `akrogon verify` receipt `de7c17e8-49fb-4f8a-801c-2548fe7cf24e` records setup 0 and blocking `cheap` exit 0 for the reviewed head and tree `87cf5153776dcef2ff607cfd13588bb13626c0d6`. Read its full check log with `akrogon log`: `check cheap: 0 implementation/check-cheap-1793654714274-670323.log`. Receipt and modification-order evidence: `check review-b-proof-order: 0 implementation/check-review-b-proof-order-1793654824735-692292.log`. The full suite was not rerun because its committed-head receipt is current.

## Test-Change trailers

Listed from `0b6eeb61671547331a9dcf51123818abcdb9c1c0..HEAD`; the path rule in installed `src/test-files.ts` matches both existing test paths. History evidence read back: `check review-b-inventory: 0 implementation/check-review-b-inventory-1793654745310-689225.log`.

Commit `94957d943a45867233fd488d54679c453fae3ce8`:

```text
Test-Change: .claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts adds four fair-share cases and retitles the criterion-5 reservation test to the new capacity contract; the shared seed moves into seedCitingSites
Test-Change: .claude/skills/write-satellite-content/test/rebalance-dilutors.test.ts adds two fair-share cases, rewrites the same-site arm to disjoint lists, and adds per-filter count assertions to the empty-set halt
```

Accepted against brief 1–5 and design's explicit rewrite direction. The predeploy second-URL append now widens fit and expects only the new URL, preserving the first idea and proving brief 3's pending-list exclusion. The rebalance rewrite removes shared alternatives that contradict brief 3, preserves carrier reuse and unique idea IDs, and asserts disjointness. Existing cap-reservation assertions remain.

Commit `c40d36a4f09b54ecfa0d8002abc334ac152b8811`:

```text
Test-Change: .claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts corrects the planned exhaustion counts to the selector's stage semantics per real run output
Test-Change: .claude/skills/write-satellite-content/test/rebalance-dilutors.test.ts gives V its four carriers so the second over-cap target exists
```

Accepted: eligible counts include the replacement URL until the linked-exclusion stage, as plan D4 requires. V needs four saved carriers to exercise a second over-cap target under brief 3. These corrections retain the required outcomes, and B's final run covers their current versions.

## Documentation and scope

Opened `docs/reference-index.md`, the skills area entry, the satellite-network runbook and `subroutines/units/dilutor-choice.md`, then traced the candidate-list consumer. No documented behavior changed: the opener commands, halt codes, fit remedy and choice-unit contract still hold. No AREA.md or lesson file changes occur in the diff. No reusable Nit remains to record.
