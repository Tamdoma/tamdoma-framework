# Brief 6: fixture run to gate + fallout

## 1. Goal

Prove the fixture network runs the v2 phase list up to the human gate (plan step 22, criterion C18) and repair any cross-unit fallout this exposes. All blocking siblings are merged (research-pools, content-batch, satellite-review, phase-advance, plan-script, satellite-build, design-tokens, fixture-network).

## 2. Numbered acceptance criteria

1. The checked-in fixture network (`test/fixture-network`, runner `run-fixture-network.ts`) runs through the v2 phase list up to `network-human-gate` and leaves an artifact log path as evidence.
2. Any failure in criterion 1 caused by this leaf's code (manifest, purchase, deploy, seam) is repaired in place; failures caused by sibling code are returned as mismatch with evidence, not patched around.
3. `bun run hooks:typecheck` passes with no new errors in touched files (baseline may be red elsewhere; prove by comparing touched-file errors against base).

## 3. Read-first list

- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` + `test/fixture-network/` (fixture entry point)
- `.claude/workspaces/seo/blueprints/satellite-network-v2.md` (brief-1 output; phase list under test)
- Brief-1..5 reports (landed paths and known limitations; in the leaf `implementation/` folder — read only the reports, not the briefs)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Prefer zero code changes: this unit runs the fixture and repairs only leaf-owned fallout.
- Allowed edits: any file briefs 1-5 touched, only to fix failures criterion 1 exposes; each repair needs its changed-test file green first.
- The gate itself is manual: stop at `network-human-gate` with the pre-gate STATUS artifact on disk; do not approve or run domain/deploy for real (deploy is covered on the offline seam by brief-5).

## 5. Do-not, reasons and exceptions

- Do not edit sibling-owned producer code: this leaf owns no producer code; sibling failures return as mismatch with the failing output pasted. Exception: revised brief from B.
- Do not approve the gate, buy domains, or deploy for real: this run stops at the gate; billable/remote mutations are out of scope. Exception: none.
- Do not weaken C18 into a subset run without recording it: a partial run is an explicit unverified criterion, not a quiet pass. Exception: none.
- Restated: sibling code is read-only (ownership), the run stops at the gate (no real mutations); partial success stays explicit unless B revises the brief.

## 6. Ordered steps

1. Run the fixture to the gate (criterion 1); capture the artifact log path.
2. Triage failures: leaf-owned -> repair with red/green (criterion 2); sibling-owned -> mismatch with evidence.
3. Typecheck comparison vs base (criterion 3).
4. Run section 7 commands.

Advisory size: about 2 files and under 10 turns; beyond that return mismatch with evidence.

## 7. Commands

```bash
export AKROGON_BASE=4755f583eae9b5b2b8d74a17a23faad9a16b79ab
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun run hooks:typecheck
```

## 8. Done-when, evidence and report

Done when criteria 1-3 hold with pasted command results and the artifact log path.

Changed files and reasons:
- .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts (leaf-touched by brief-3's execGate fix): added `--to-gate` mode — the runner previously always approved the human gate and ran post-gate steps, which section 4/5 forbid for this run. The mode truncates the step list before network-human-gate, sets the pending checkpoint (blueprint satellite-network-v2, phaseIndex 11, status awaiting_user), asserts STATUS-preapproval.html exists, and appends a report row naming the pre-gate STATUS path. The flag is forwarded to --child runs; default behavior unchanged; buildSteps() and the phases sub-suite untouched.
Tests run:
- bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts --to-gate -> EXIT 0: 16/16 step rows pass through network-human-gate ("awaiting approval; pre-gate STATUS at <runRoot>/STATUS-preapproval.html"), determinism files_compared=275 mismatches=[], phases sub-suite all PASS (CONTRACT_TEST, BOUNDARY_TEST, NEGATIVE_SUITE, POOLS_TEST, RENDERED_PAIRS). Pending gate verified on disk: run-1/.spec/orchestrator/.hook-state.json shows checkpoint_gate phase=network-human-gate status=awaiting_user; zero post-gate artifacts (no STATUS.html, no 08-domain/, no 09-deploy/, no purchase_approval in ledger).
- bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts (default full run, regression check) -> EXIT 0: all 19 steps pass incl. gate approval + purchase + deploy-prep + STATUS, determinism mismatches=[], phases sub-suite PASS.
- export AKROGON_BASE=4755f583eae9b5b2b8d74a17a23faad9a16b79ab; bun run hooks:parity -> 17 pass 0 fail
- bun run contracts:verify -> contracts: ok (pre-existing warnings in test-audit-backlink-portfolio subroutines, unchanged at base)
- bun run hooks:typecheck -> tsc --noEmit clean, zero errors repo-wide (touched-file criterion satisfied trivially)
Artifact log path: .temp/fixture-network-runs/report.json (gitignored) plus per-run report.json under .temp/fixture-network-runs/run-{1,2}/.
Known limitations:
- The fixture step table covers the v2 phase list's work but in the checked-in (v1-shaped) step naming and order: its network-init/network-provider-discovery/network-pool-build map to v2 foundation-init + network-research, design-system/image-bootstrap are consumed by v2's network-build lane rather than discrete phases, and rendered-review + preapproval-status cover review-prep -> network-review-verify. Rewriting the step table into v2 phase names is fixture-network-leaf scope, not criterion-1 fallout, so it was left as-is; sibling-owned producer code was not touched (none failed).
- The phases sub-suite still runs after the to-gate report; its modules never drive gate/post-gate steps, so no approval occurs.
Unverified criteria: none
