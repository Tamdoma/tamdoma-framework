# Review A — repair-before-halt

Base `1e3ac76d0790e53279f10e00ac5f8493c8a42bef`, reviewed head `3dc236c3c0684c466f0636d0388275e4ccf8ad88` (8 commits over base). Debate `no`, so no position artifacts exist. `learnings/LESSONS.md` untouched by the diff; no `AREA.md` in the diff; no `.env` needs; no `grants[]` in play (doc-only leaf).

## Evidence

- `check repair-rule-text-final: 0` — 18/18 doc-boundary pins green on head (`implementation/check-repair-rule-text-final-1792664509465-865637.log`).
- `check proposal-boundary-final: 0` — 27/27 green on head; the 13 added criterion-6 cases prove all 15 retried code-and-detail pairs leave `ledger.json` and `drip-cadence.log.jsonl` byte-unchanged (`implementation/check-proposal-boundary-final-1792664517780-865798.log`).
- `verify cheap: 0`, `verify leaf 3dc236c3c: green` (`implementation/check-cheap-1792664549905-868085.log`).
- Deliberate-break evidence from plan stands: `check proposal-boundary-break-3: 1` (14 fail) under a planted write-before-validate; reverted, engine source byte-identical.
- Read every changed file on head plus `scripts/build-disavow.ts`, `scripts/lib/run-diff.ts`, `integrations/formspark/input.ts`, `parallel.md` Repair Lane to judge the carve-outs against live behavior.

## Per-criterion judgment

- C1-C2 (rule + pointers): `common-boilerplate.md` `{#halt-protocol}` carries the four-part test, the 2-round shared bound with early identical-finding end, the recheck-plus-invalidated-checks clause, per-round logging, `HALT: INCOMPLETE` exhaustion, and `BLOCKING_ERROR` redefined. Acceptance Criteria and Dispatch Contract both carry the repair pointer; "When in doubt, HALT" deleted. Conforms.
- C3: `halt.md` Scope broadened, `## Producer-Defect HALT` sits before `## Missing-Input HALT`, covers failed in-phase steps and `MISSING_INPUT` naming agent artifacts, delegates the bound to the rule, and the flow diagram enters the new branch before the missing-input path. STEP 3 resolves the supersede question correctly: cross-skill producer re-dispatch needs no `supersedes` (same-skill-only rule), same-skill re-dispatch is itself the superseding dispatch.
- C4: `orchestrator.md` routes "Skill returns HALT" and "Step ends with problems" through the producer-defect step; `residue-triage.md` Scope reports what remains after it, with repair rounds. Gate-phase `repairs.json` lane (parallel.md) is a separate mechanism, untouched — consistent.
- C5: cadence SKILL.md step 4 names exactly the 15 retried pairs from D7 (MISSING_INPUT and NETWORK_ID_MISMATCH detail-qualified), carries the pre-first-write rerun-safety sentence, the shared bound, fresh handoff + fresh `log_path`, and exactly one receipt from the final run; description and `Never:` line no longer claim once-only.
- C6: proven by the green boundary suite above; refusal-before-write invariant matches the engine (refusals before `updateNetworkLedger`/log append).
- C7: `forms-provision.md` repairs only prep-derived types (`invalid-key`, `invalid-owner`, `duplicate-key` — all three confirmed in `input.ts`), keeps briefs-derived problems collected in one halt before any provision call.
- C8: `whole-skill-analysis.md` steps 13-14 + HALT Propagation carve-out matches the scripts: `build-disavow`'s same-route-artifact refusal is `legit-marks-malformed` (marks file read at line ~502); `diff-vs-prior-run` consumes `analysis/` outputs this route writes. `disavow-tail-build` step 6 keeps the hand-edit ban; `diff-vs-prior-run.md` step 3 keeps only the ban.
- C9: `build-providers-file.md` returns record-remedy refusals to the producing step while `CLIENT_NOT_RANKABLE`/`PROVIDER_SEARCH_INSUFFICIENT` still stop; `dilutor-fit.md` reruns the preview after pool/provider repair, "never the fit itself" kept.
- C10: `extract-unit-specs.md` exit 1 re-emits `inputs.purchase_facts` verbatim from the record and reruns under the bound; `PREP-FAILED`/`PURCHASE_FACT_MISMATCH` only after the bound; exit 2 routed by cause.

## Findings

No Fixes. No Nits held: every borderline wording I traced (re-emit on a bad record — the verbatim re-emit is still the correct repair since the record is authoritative; retried pairs that could recur — bound caps it and the list is a locked plan decision) resolves to a design-decided outcome with no concrete consequence.

Tests vs criteria: all 10 criteria have proofs that ran on the reviewed head through the commands plan.md names; the only changed test files ride on `fe4430d28` with `Test-Change:` trailers; the criterion-6 addition's green run postdates its last edit; the deliberate break was run against the current helper (`attemptRun`).

## Verdict

`ready`
