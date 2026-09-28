# Brief-5: approval plus status plus wiring plus live-run staging

## 1. Goal

Bind approval to reviewed bytes, render the pre-gate report with no operator DS, wire runners into core, and stage the #63 live run. Plan D15, D16, D20. Covers checklist items 13, 14, 15, 17, 18, 19.

## 2. Numbered acceptance criteria

1. `resolve-gate.ts` renderer branch chosen by `ledgerBuildContract` requires for every site: audited, recorded, and current dist hashes equal, build record parses, `staleBuildInputs` empty, `review_results` entry passing and matching current build record, dist, and capture hashes, envelope holds `repairs: []`, and every pair sharing a page kind per region appears in `p2_coverage` with the covering site entry fresh. Error names each site and reason. Legacy approval keeps current evidence and reads no review result. Test: one dist byte changed after an accepted-empty envelope is refused by approval and marked stale in status; approval recorded then one affected dist byte changed is refused.
2. Status report ships `data/status.css` inside the skill, reads it at render time, renders with no operator DS directory, and adds a per-site review block (result, evidence link, staleness, planned domain name from the ledger). `operator_ds_root` input, the preflight DS check, and halts `OPERATOR_DS_MISSING` and `OPERATOR_DS_TOKEN_VERSION_DRIFT` are removed. `tokens.ts` is deleted with its import. Tests: review block present, stale marking on changed dist, no-DS render, removed halts gone, 360 overflow fails P1 path evidenced in review fixtures.
3. Fixture runners cover the remaining negatives: site review without evidence rejected by its parser, 11-site handoff refused, `page_content` and unknown kind leave no envelope, `module_defect` halts naming the module. Prior briefs own their runner additions; this brief fills gaps and proves the full negative set in one place.
4. `package.json` wires the touched runners into `framework:verify:core` with no new script except reuse of `test:audit-satellite-network` and `test:cast-satellite-status-report`. `bun run hooks:typecheck` passes. The live review session stays out of core.
5. Criterion 14 live-run staging: fixture pairs from brief-4 plus a runbook (`implementation/live-run.md` under the leaf, not on the branch) naming the subscription command, the expected duplicated-fail plus differentiated-pass, and where transcript, site reviews, and captures will be kept. B runs the live session after this brief; this brief does not call the paid API.

## 3. Read-first list

- Plan D15, D16, D20 in `../plan.md`
- Design `Gate` step 4 plus `Owned` status bullet in `../design.md`
- `admin-satellite-approve/scripts/resolve-gate.ts` (branch point) plus `_shared/libraries/build-record.ts`
- `cast-satellite-status-report/scripts/assemble-html.ts`, `gather-network-state.ts`, `preflight.ts`, `lib/state-types.ts`, `lib/halt-codes.ts`, `lib/tokens.ts`
- Brief-1 records (`reviewFreshness`, `parseReviewEnvelope`) plus brief-3 gate envelope
- This skill folder's `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Edit `resolve-gate.ts`: keep legacy path byte-identical; add renderer branch reading envelope `<network_root>/08-review/repairs.json` via `parseReviewEnvelope`, ledger domain names via `readNetworkLedger`, recorded dist hash from the site `site-render` ledger entry `output_hash`, audited hash from `deploy-readiness.json` or the audit payload (use the same source the current approval reads for overall_status; do not invent a new artifact), current hash via `treeHash(dist)`. Coverage check iterates `p2_coverage` against sitemap shared kinds.
- Status edits: new `data/status.css` (copy the current inline `style` block from `assemble-html.ts` into the file, then read it); edit `assemble-html.ts` to read the CSS file; edit `gather-network-state.ts` to add `review: { result, evidence_path, freshness, domain_name }` per site from envelope plus ledger; edit `preflight.ts`, `state-types.ts`, `halt-codes.ts` to remove DS input, check, and halts; delete `lib/tokens.ts`; update `SKILL.md`, `kit/quickref.md`, `subroutines/validation/preflight.md`, `subroutines/finalize/assemble-html.md` one line each per plan docs list.
- Tests: fill `run-fixtures.ts` gaps in both skills; red then green. `package.json` verify chain edit only.
- Live-run runbook at the leaf `implementation/live-run.md` (write via absolute leaf path, not the worktree `issues/` tree).

## 5. Do-not, reasons and exceptions

- Do not change legacy approval evidence: running networks finish on their recorded contract. Exception: none.
- Do not keep any operator DS read in the report: #62 closes by static styling. Exception: none.
- Do not add a new `package.json` test script when the existing two runners cover it: keep the verify chain short. Exception: none.
- Do not call the paid API or run the live session: subscription only, B runs it after. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: legacy untouched, no DS reads, no new scripts, no live call; mismatch over silent change.

## 6. Ordered steps

1. Approval branch (criterion 1): derive dist-change refusal plus coverage tests, then implement branch green with legacy tests still passing.
2. Status restyle (criterion 2): derive review-block plus no-DS tests, then move CSS, add block, remove DS surface, delete tokens green.
3. Negative gaps (criterion 3): derive the remaining negative tests, then fill runner gaps green.
4. Wiring (criterion 4): edit `package.json` chain, run `hooks:typecheck` plus both runners green.
5. Live-run staging (criterion 5): write the leaf runbook with command plus artifact paths.
6. Run section 7 command; repair within this brief only.

Advisory size: about 10 files and under 40 turns (4 per file); beyond it return a mismatch with evidence, not a hard cutoff.

## 7. Commands

`export AKROGON_BASE=17cfef2aa18dbb8679251114e6fe6f0c501dfb92 && : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with pasted test output and the section 7 command green. Report limitations and unverified criteria explicitly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
