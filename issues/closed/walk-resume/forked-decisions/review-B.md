# Review B

Verdict: **fix**
Base: `b800b57920d74f10898f0f475bb6433efe9086f9`
Reviewed head: `0792d297224811cb5a4a99045d220536bcd2135b`
Phase: initial `check.review`, 2026-10-17. Debate is off, so no B positions/rebuttal artifacts exist. No peer review read, no code edited or committed.

## Fixes

### F1 — Matching network approval is rejected by singleton account assignment

Location: `.claude/skills/dev-cf-domain-purchase/libraries/legacy-purchase-approval.ts:131`.

Source: the new CLI matrix route computes `assignedHostingAccounts(config, ledger, pending)` over the network's pending sites (`scripts/register-legacy-domain.ts:32-33`). The existing round-robin assignment supports sites without persisted labels and simulates assignments in sequence. For two pending sites and two hosting accounts, this produces site-1 → acct-a and site-2 → acct-b. Registration recomputes only `[siteId]`, so site-2 instead resolves to acct-a even when `pendingNewSiteIds` contains both sites. The matching parent-recorded matrix is then rejected as stale before any registration.

Consequence: the documented matrix → parent approval → re-dispatch flow cannot register the second site from its own matching matrix for this supported config/ledger state. Brief criterion 4 requires a matching record to proceed. Use the same complete ordered assignment surface for matrix production and registration. Add a regression at the existing injected registrar boundary.

Evidence: `check review-multi-site-probe: 0 implementation/check-review-multi-site-probe-1792263848506-3987380.log`, read back with `akrogon log`. The probe uses the existing config/ledger fixture builders, actual `assignedHostingAccounts`, and actual `runLegacyRegistration` with the existing registrar HTTP stub. Output: matrix site-2 `acct-b`, then `PURCHASE_APPROVAL_STALE` with `recorded_account_id: acct-b`, `assigned_account_id: acct-a`. The source trace above establishes the supported production path independently of the probe.

### F2 — Default per-site calls bypass the network spend cap

Location: `.claude/skills/dev-cf-domain-purchase/libraries/legacy-purchase-approval.ts:166-170`.

Source: the supported `phases/per-site.md` resume route runs the same registration core for one site. The CLI makes `pending_new_site_ids` optional and passes omission through unchanged. The gate then filters the network approval down to `[siteId]`, rather than enforcing the network-total priced plan. No cumulative spending is loaded or persisted here.

Consequence: a network record with two $10 sites and a $15 network cap permits a billable registration through the default call, despite the $20 plan exceeding the cap. With persisted account labels, separate calls can purchase both sites because each checks only $10. A caller-supplied partial list can likewise exclude approved spending. This violates `prep/operator-approve.md`'s requirement to enforce network-total and account caps before the first POST, plan D4/D7, and brief criterion 4's caps gate. Derive the cap surface from authoritative network approval/plan state so omitting or shortening an optional list cannot weaken it. Add a regression using the real entry point and registrar call counts.

Evidence: the same kept `review-multi-site-probe` log, read back. Actual `runLegacyRegistration` returns `status: registered`, `registration_cost: 10` for the two-row $20 record with `max_network_spend: 15` and omitted `pendingNewSiteIds`.

### F3 — Missing-record HALT does not name the site

Location: `.claude/skills/dev-cf-domain-purchase/libraries/legacy-purchase-approval.ts:68,119-120`.

Criterion source: brief criterion 4 explicitly requires a new-mode registration with no recorded approval to stop naming the site, with no registration request sent. The loader produces only `{approval_path, reason}`, and registration rethrows it without adding `siteId`. The CLI writes that same message and context to its HALT log. The normal first dispatch without a parent-written record therefore gives the parent no site identity in the HALT. A network-level sidecar path does not identify a site.

Evidence: the same kept probe log shows `PURCHASE_APPROVAL_MISSING` with only `approval_path` and `reason: absent`. The existing missing-record test asserts the code and zero calls but never checks the required site identity. Preserve the no-POST stop and attach the requested site at the registration boundary, with a regression for the criterion's named outcome.

## Verification and scope

Read the brief, locked design, full plan, implementation report, skill references, grounding index and affected area entry points. Reviewed all 13 changed files and followed the changed behavior through the existing account selector, availability/caps helpers, registrar entry point, per-site route and HALT protocol. No AREA.md is changed or deleted. Contract changes are the forked-tools restriction, parent-collected approval and report/HALT behavior. Workers setup retains its five-class report and existing guarded mutation contract. Renderer production changes are exports only.

Accepted current-head evidence, read back with `akrogon log`:

- `check forked-tools-scan: 0 implementation/check-forked-tools-scan-1792263719545-3776053.log`: 46 pass, including live tree and planted string/array/tools/allowed-tools cases.
- `check legacy-approval-gate: 0 implementation/check-legacy-approval-gate-1792263721448-3788198.log`: 29 pass. The existing cases miss F1-F3.
- `check domain-purchase-fixtures: 0 implementation/check-domain-purchase-fixtures-1792263723319-3795392.log`: fixture checks pass.
- `check workers-setup-contract: 0 implementation/check-workers-setup-contract-1792263723703-3797000.log`: 22 pass.
- `check cheap: 0 implementation/check-cheap-1792263756287-3812763.log`: implementation's current-head `akrogon verify` receipt is green. No check configuration, planned test or runner was skipped, filtered or disabled in this diff. Test/helper changes precede these runs. No full-check rerun was needed for this read-only review.

Read the plan's red logs too: `check forked-tools-scan: 1 implementation/check-forked-tools-scan-1792263473477-3375318.log` has three deliberate planted failures before the scanner change. `check legacy-approval-gate: 1 implementation/check-legacy-approval-gate-1792263476270-3375633.log` is an import failure for the then-absent library, rather than an exercised gate. Repairs need behavior-level red-before/green-after proof for F1-F3.

The additional review probe used stub HTTP only, no billable/live action or secret. Its temporary script and fixtures were removed. Review head remains unchanged and worktree clean. No reusable deferred Nits or operator actions.

## Test-Change trailers

Inspected `<target>..HEAD` using target `b800b57920d74f10898f0f475bb6433efe9086f9` and the installed `src/test-files.ts` path rule. Both changed test files match that rule.

- `cef95f016a8014f9bda65b9052a7826f16508e10`: `.claude/hooks/tests/scan-skill-shape.test.ts` cites the six new forked-tools cases and red frontmatter proof. `.claude/skills/dev-cf-domain-purchase/test/purchase-approval.test.ts` cites thirteen legacy gate cases and fixture parameters, red while the library was absent.
- `46e21fff16a2c58dab40569aa8f0ca3fd214ffac`: repeats both exact test paths with the same new-case and red-plan evidence citations.

These are additions and fixture-builder parameters with preserved existing defaults. No existing assertion or recorded output is changed or removed, so no contradictory old expectation needs justification. The citations fit the actual diff and plan criteria. No later commit changes either test.


## 2026-10-17 check.repair

Repair start: `0792d297224811cb5a4a99045d220536bcd2135b`. Repaired head: `9413577356f62785d32d064360fe08913babb045`.

All five Fixes from the initial A/B reviews are repaired. No design changes, expectation corrections, live actions, operator actions or handoffs to A were required. The brief-required subroutine text correction was first added as a dated implementation note in `plan.md`; no other plan text changed.

### Repairs and commits

| Finding | Reproduction commit | Fix commit | Result |
|---|---|---|---|
| B/F1 | `62635f890` | `95bac8163` | Registration replays account assignment over the ordered network approval rows, matching the CLI matrix's assignment surface. |
| B/F2 | `db5de2a5b` | `bf710ed1b` | Caps include every approved row. Optional pending-site input cannot narrow network or account spending. |
| B/F3 | `335b40941` | `15f515dbd` | Missing/unparseable/schema-invalid approval errors gain the requested `site_id` at registration, retaining path, reason and no-request behavior. |
| A/F1 | Text before/after | `ca25790dc` | Workers dashboard subroutine requires parent-recorded approval and reports/HALTs before mutation when absent. |
| A/F2 | Text before/after | `941357735` | Purchase preflight reads the parent's recorded confirmation or reports/HALTs for the parent to collect it. |

Each behavior repair has one new reproduction test committed while red, followed by its separate fix commit. Existing test expectations are untouched. Each test commit ends with `Test-Change:` naming the exact changed test path and the finding's production source or explicit brief criterion.

### Red-before / green-after evidence

All following logs were read back using `akrogon log`. All six commands used the planned `bun test ./.claude/skills/dev-cf-domain-purchase/test/purchase-approval.test.ts`, preceded by the configured setup under the install lock.

- B/F1: `check repair-B-F1-red: 1 implementation/check-repair-B-F1-red-1792263929628-4124943.log` (matching later-site approval wrongly stale, 29 pass/1 fail) → `check repair-B-F1-green: 0 implementation/check-repair-B-F1-green-1792263935434-4127953.log` (30 pass). The test uses the actual matrix producer and account selector, then checks the registrar account URL.
- B/F2: `check repair-B-F2-red-current: 1 implementation/check-repair-B-F2-red-current-1792263958852-4136175.log` (registration resolved instead of rejecting an over-cap network plan, 30 pass/1 fail) → `check repair-B-F2-green: 0 implementation/check-repair-B-F2-green-1792263959212-4136421.log` (31 pass). One reproduction covers network/account caps with omitted/partial pending lists. Shared-account cases have persisted matching labels.
- B/F3: `check repair-B-F3-red: 1 implementation/check-repair-B-F3-red-1792263972380-4139142.log` (missing site context, 31 pass/1 fail) → `check repair-B-F3-green: 0 implementation/check-repair-B-F3-green-1792263972730-4139388.log` (32 pass). One reproduction covers absent, invalid JSON and schema-invalid records with zero HTTP calls.

A/F1 before: “Ask for narrow operator approval”. After: require parent-recorded approval, otherwise record `operator_approval` and HALT before mutation. A/F2 before: “Ask the operator only for the approval or confirmation”. After: read the parent's recorded confirmation, otherwise report the missing confirmation and HALT. Both full before/after diffs are kept in `check repair-doc-evidence: 0 implementation/check-repair-doc-evidence-1792263985179-4144317.log`, read back. Contract judgment is manual, with no prose-wording tests added.

### Planned proofs on repaired head

The following exact planned proof commands passed at `941357735` after the final test/helper/code/text changes. Each was preceded by the configured locked setup and read back with `akrogon log`.

- `bun test ./.claude/skills/dev-cf-domain-purchase/test/purchase-approval.test.ts`: `check repair-legacy-proof: 0 implementation/check-repair-legacy-proof-1792263992496-4147145.log`, 32 pass. All A-written pre-existing legacy and renderer cases pass, including ready-domain no-purchase. These planned proofs were not authored by B.
- `bun .claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts`: `check repair-fixtures-proof: 0 implementation/check-repair-fixtures-proof-1792263992430-4147153.log`, all PASS.
- `bun test ./.claude/skills/dev-cf-workers-setup/test/`: `check repair-workers-proof: 0 implementation/check-repair-workers-proof-1792263992544-4147154.log`, 22 pass.
- `bun test ./.claude/hooks/tests/scan-skill-shape.test.ts`: `check repair-scanner-proof: 0 implementation/check-repair-scanner-proof-1792263992835-4147156.log`, 46 pass.

The final repair diff is limited to the legacy gate, its three reproduction tests, and the two reviewed subroutine instructions. No shared renderer logic or schemas changed. Final diff inspection and whitespace check passed, worktree clean. New test fixtures use `finally` cleanup. No temporary scripts remain, no live resources were created, and there are no reusable deferred Nits to record.

Final verification: `akrogon verify` exited 0 at committed head `9413577356f62785d32d064360fe08913babb045`, printing `verify leaf 9413577356f62785d32d064360fe08913babb045: green`. Receipt: `verify cheap: 0 implementation/check-cheap-1792264021332-4147711.log`, read back with `akrogon log`. No merge_checks run during repair. All Fixes resolved, no Handed to A items.

## 2026-10-17 merge

Attempt: `dadd4f1b-e04f-49f4-a9cc-7078359a79ca`. Command-applied memberless top: `04adae8c48be92a9353623df78e3eaaae3f776a1`, built on `77fe461d005a3f5bbb3f670ca55c779a1e88eb9e`. Previous repair head: `9413577356f62785d32d064360fe08913babb045`. Worktree clean and at the assigned top. No fetch, rebase, code edits or commits performed by this merge pass.

`akrogon verify --attempt dadd4f1b-e04f-49f4-a9cc-7078359a79ca` exited 0: `verify merge 04adae8c48be92a9353623df78e3eaaae3f776a1: green`. Configured merge command ran the full `bun run framework:verify`, with `cheap` covered by it. Receipt: `verify verify: 0 implementation/check-verify-1792265220797-165062.log`, read back with `akrogon log`. The variant-plan fixture summary reports expected negative cases as “15 fail” under its `[PASS]` result; there are no actual failed checks. No advisory commands configured.

Read the walk-resume issue index and every constituent brief before completion. There are no recorded stack members.

`akrogon phase forked-decisions merged --slot B --check --attempt dadd4f1b-e04f-49f4-a9cc-7078359a79ca` returned `ok`, accepting the merge receipt and pushed-range trailers.
