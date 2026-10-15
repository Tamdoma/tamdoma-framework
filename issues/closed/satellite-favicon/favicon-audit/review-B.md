# Review B: favicon-audit

Date: 2026-10-14
Phase: check.review (initial, blind)
Base: 6b835b104260d839fb762d6ccf6998a56e59a1f5
Reviewed head: 14b0e857ab0c4bf3f162da6caafa3e9de2b1561c
Verdict: fix

## Fixes

### F1: Invocation documentation still makes network_root optional

Locations:
- `.claude/skills/test-audit-satellite-network/kit/quickref.md:22` lists the required network-comparison handoff fields without `network_root`.
- `.claude/skills/test-audit-satellite-network/subroutines/phases/network-comparison.md:11` explicitly lists `network_root` under optional inputs and its body input list omits it.
- `.claude/skills/test-audit-satellite-network/SKILL.md:51` omits it from the phase input table, and the required-input list at lines 86–91 omits it.

Realistic source: an operator or skill-driven agent constructs a network-comparison handoff using the documented invocation and required-input lists, legitimately omitting the field described as optional. The real CLI invokes `runNetworkComparison`, which calls `heldSitesForComparison`; `audit-core.ts:708` rejects that omission with `AuditHalt('MISSING_INPUTS', 'network_root')`. The otherwise valid comparison stops before checking any held site.

Evidence: read the live documentation above and traced `run-network-comparison.ts` through `executeFromHandoff` to `heldSitesForComparison`. The existing public-boundary case `network_root required and resolved (criterion 8)` deletes this input from a passing-network handoff and asserts that exact halt. It passed in `implementation/check-verify-1791994355482-198023.log:702`.

Gap: brief criterion 8 and plan D2/D3 require network_root, but the current invocation contract contradicts this changed behavior. Update these existing input lists and move the subroutine field to required. This is a documentation correction, with no product or test change needed.

## Verification and scope

Read brief, design, plan, implementation report, and ponytail guidance before reviewing the full base-to-head diff. Debate is off, so no positions-B/rebuttal-B artifacts are expected. No peer review was read. No code was edited or committed.

Reused the completed configured verify run at cd59d9caada4f600d60d7cde07530c6ab4c18702, recorded in `implementation/check-verify-1791994355482-198023.log`. Its baseline metadata records the same base and that checked head. The report records a green terminal result, and the log ends with `framework:verify:rest-a | Done in 616.82s`. The only later change is five quickref halt-table rows in 14b0e857a, confirmed with `git diff --name-only cd59d9caa..HEAD`. No test, helper, fixture, configuration, or product input changed after the green run, so no rerun is needed.

The run includes the planned commands through their package lanes:
- `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts`: all favicon criterion cases passed, including shared marks/hashes, missing records/payloads, per-site mismatches, assignment-only staleness, archived exclusion, roots, and old-ledger refusal.
- `bun test ./.claude/skills/dev-render-satellite/test/`: zero failures, completed in 131.67s. The real-render payload assertions, old-pin refusal, and two-version upgrade lane are included.
- `bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`: CONTRACT, BOUNDARY, NEGATIVE, POOLS, and RENDERED_PAIRS passed.
- Hooks typecheck and vocabulary-enum checks passed in the recorded verify run.

Ran `git diff --check 6b835b104...HEAD`: exit 0. Reviewed the real render and rendered-review comparison call sites, their held-site path inventories, shared record schema and draw implementation interface, payload schema conditionals, freshness hashes, and comparison ordering. No AREA.md changes or lesson removals occur in the diff. The affected documentation describes changed behavior, with the input-contract defect recorded as F1. No additional concrete product defect found. No Nits or operator actions.

## Test-Change trailers

All trailers below belong to b624810a598ab52c850c0545aa4c4531177a77e5. Checked the path rule in `/home/ivan/Work/infra/akrogon/src/test-files.ts`: all six changed existing test paths match its `test` segment rule, and all six have trailers.

```text
Test-Change: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts faviconize helper, ledger-site/archive helpers, favicon call sites, network_root in handoffs, reshaped INSUFFICIENT_SITES/empty-paths/downgraded-3.0.0 cases and new criterion cases (leaf favicon-audit)
Test-Change: .claude/skills/dev-render-satellite/test/render-fixture-run.ts archives unrendered baseline config sites; fabricated held sites carry the full artifact set; pin-old stage treats the favicon audit refusal as expected (leaf favicon-audit)
Test-Change: .claude/skills/dev-render-satellite/test/contact-page-e2e.test.ts marks the never-rendered PEER site archived in the ledger (leaf favicon-audit)
Test-Change: .claude/skills/dev-render-satellite/test/favicon-e2e.test.ts fav-oldpin expects NETWORK_BUILD_FAILED and asserts halt_code FAVICON_RECORD_MISSING in the network audit log (leaf favicon-audit)
Test-Change: .claude/skills/dev-render-satellite/test/run-render-sites.test.ts asserts payload 3.2.0 + favicon triples; two-version pinOld records the held-site record refusal (leaf favicon-audit)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/phases/rendered-pairs-test.ts pair sites carry records, drawn PNGs and icon links; payloads carry the favicon field and expect 3.2.0 (leaf favicon-audit)
```

Judgment: accepted. The brief requires held-set completeness and old-schema refusal. Design Standing design explicitly permits updating old passing-comparison expectations to the new refusal while preserving an old-pin test. Plan D7–D9 names the fixture changes, including archiving never-rendered peers and preserving the old-pin/upgrade outcomes. The changed 3.2.0 assertions follow criterion 1. The existing photo, content, pair, and upgrade regression assertions remain. New cases exercise the public audit boundary without mocking the unit under test. The plan records pre-product red results, and the completed verify evidence is newer than every changed test and helper.

## 2026-10-14 check.repair

Repaired F1 in commit `331a9dfc5a0b1c44fdeb62443007851829d0a8f1` (`docs(favicon): require network root in comparison inputs`). Read both initial reviews for the reviewed head `14b0e857ab0c4bf3f162da6caafa3e9de2b1561c`; F1 was the only Fix. No operator actions or handoffs to A remain. No product, test, fixture, or configuration changes were made.

Before:
- Quickref required handoff fields omitted `network_root`.
- The network-comparison subroutine listed `network_root` under `optional` and omitted it from the body input list.
- The parent skill omitted it from both the network-comparison phase input table and required-input list.

After:
- Quickref's required handoff fields now include `network_root`.
- The subroutine lists `network_root` under `required`, has `optional: []`, and includes `handoff.inputs.network_root` in its body input list.
- The parent skill's phase input table includes `network_root`, and its required-input list states `network_root: Required for network-comparison mode`.

Verified the saved files with `rg -n 'network_root|optional:'` over the three repaired files and reviewed the commit diff. `git diff --check` passed and the code worktree is clean.

Ran every configured checks command on repaired head `331a9dfc5a0b1c44fdeb62443007851829d0a8f1`, base `6b835b104260d839fb762d6ccf6998a56e59a1f5`:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Run ID: `07124b45-7584-4887-ad40-a3be06fc8a26`. Complete terminal result: exit 0. Log: `implementation/check-verify-1791995663548-2823479.log`. Final lane: `framework:verify:rest-a | Done in 588.21s`. Documentation scans (`skills:scan`, `sections:scan`) and audit/render/spine suites passed. The planned proof commands were not written or changed by B and passed on the repaired head through this configured check. Prior done-criterion evidence also remains applicable because the repair changed only the three documentation files. No merge_checks command was run separately.

Disposition: F1 resolved, ready for merge. B holds no reusable Nits to record. No Handed to A items.

The first phase move was rejected because the frozen-file citation gate requires a `Test-Change` trailer for the changed subroutine file. Added empty citation commit `6711143abebc3d032f81d9d1328bcba07277533c`, as the command explicitly permits, citing review-B F1 and brief criterion 8. It changes no files, so the completed checks and planned proof evidence remain current. Retried `akrogon phase favicon-audit merge --slot B`: exit 0, `moved merge`.
