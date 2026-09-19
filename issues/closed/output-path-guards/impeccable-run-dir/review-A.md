# Review A: impeccable-run-dir

Base: `819b4bc6f29fd3080161a20baa854c0e7fc02811`
Reviewed head: `66e50b4446588cac63c5ddadb082b383cd219f88` (branch `impeccable-run-dir`)

Debate: `no` — no positions/rebuttal artifacts expected or present.

## Verification evidence

- `bun run test:audit-design-impeccable` — rerun by reviewer: 25 PASS, 0 fail, including all 10 new helper cases (allocate ×6, resolve ×4).
- `bun test ./.claude/hooks/tests/validate-spec-path.test.ts ./.claude/hooks/tests/declared-output-window.test.ts` — rerun by reviewer: 29 pass, 0 fail; new run-directory cases present and passing in both files.
- `bun run contracts:verify` — rerun by reviewer: ok; only pre-existing `test-audit-backlink-portfolio` warnings.
- `grep -rn "run_root" .claude/skills/test-audit-design-impeccable/` — no matches.
- `bun run hooks:parity` / `hooks:selftest` — not rerun; no hook source changed (test files only), report evidence accepted.
- AREA.md files in diff: none — area-path check not applicable.

## Done-criteria check

1. SKILL.md outputs table, quickref, and `kit/handoff.example.json` show parent `deliverable_dir` + run-directory rule; `run_root` fully removed. PASS.
2. Allocation helper tested: empty→1, gap→2, precreated→next, failed-run counts, concurrent distinct, other-phase ignored. PASS (all green on rerun).
3. Hook tests: spec-path accepts pair in workspace and root scope, keeps traversal rejection; window accepts pair under declared parent, rejects sibling skill dir, missing declaration, cross-workspace. PASS.
4. Both visual-validation subroutines state the convention, resolve-from-record, and `MISSING_INPUT` halt; helper tests cover missing-current-with-complete-sibling, other-phase, other-run. PASS.
5. Report records real-harness Run A (VALIDATION_OK, pair at `mockups-impeccable-audit-2026-09-18-1/`, log names run dir) and Run B (chmod 555 → `VALIDATION_BLOCKED`, no JSON in log). PASS — evidence detailed and consistent with the contract.
6. Blocking checks pass. PASS.

## Live-contract check

- `handoff.phase` is a required top-level field in blueprint mode (handoff-schema.md:70); blueprint phase names (`mockups-impeccable-audit`, `design-components-impeccable-audit`, etc.) all match `isValidPhase` `[a-z0-9-]+`.
- `outputs.deliverable_dir` grants recursive descendant authority (handoff-schema.md outputs section) — run-directory writes are inside the declared window; confirmed by the new window test.
- `allocate-run-dir.ts` recursive parent mkdir is required by the empty-parent criterion (deliverable dir may not exist yet); consistent with D2's intent.
- `resolve-run-dir.ts` prints `MISSING_INPUT: <filename>` and exits 2; never scans siblings. Matches D3.

## Findings

### Nits

- **N1** — `kit/handoff.example.json` `inputs.phase_handoff_path` is `/.spec/workspaces/<workspace>/handoffs/mockups.json`; the repo convention is `/.spec/workspaces/<name>/orchestrator/handoffs/[id].json` (handoff-schema.md:641). A canonical example should model the real path shape. Non-blocking: the path is a `<workspace>` placeholder and criterion 1 is met.
- **N2** — SKILL.md startup step 5 reads "a required input is absent (a null/absent `phase` halts `MISSING_INPUT: phase`)"; `phase` is a top-level field, not an input. Minor wording; behavior is stated correctly.

## Verdict

`nits`

---

## Re-check after check.fix (round 1)

Prior reviewed head: `66e50b4446588cac63c5ddadb082b383cd219f88`
Repair head: `56e76685e` — "fix example handoff path to orchestrator/handoffs (repair F1)"

### Repair diff inspected

- `kit/handoff.example.json`: `phase_handoff_path` now `/.spec/workspaces/<workspace>/orchestrator/handoffs/mockups.json` — matches the spec-path lane pattern `orchestrator/handoffs/.+\.json` (`validate-spec-path.ts:250-251`). Resolves B's F1 and my N1. JSON parses clean.
- `SKILL.md` step 5: "a null/absent top-level `phase`" — resolves my N2.

No new defects introduced by the repair. Earlier findings confirmed resolved; no blocking findings.

### Re-check verdict

`ready`

---

## Merge evidence

- Rebase: clean onto `origin/main` `682eb1846c83c9a1c646464754c4e2a7aa80322e`; no conflicts. Rebased head `8336da1c8`.
- `AKROGON_BASE` refreshed to `682eb1846c83c9a1c646464754c4e2a7aa80322e`.
- `bun run hooks:parity` — 17 pass, 0 fail.
- `bun run contracts:verify` — ok (pre-existing backlink-portfolio warnings only).
- `test` (parity && contracts) — ok.
- `test_changed` (AKROGON_BASE + parity && contracts) — ok.
- `bun run hooks:selftest` — 1500 pass, 0 fail across 101 files.
