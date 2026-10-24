# Sub-brief U3: cadence caller retry text

## 1. Goal

Make `admin-satellite-publish-cadence` retry producer-fixable engine refusals by code and detail (plan D7, D8) instead of banning the rerun. Brief done-criterion 5. `.claude/skills/admin-satellite-publish-cadence/SKILL.md` is the only file.

## 2. Numbered acceptance criteria

1. Step 4 retries a refusal only when the stderr code-and-detail pair is producer-fixable and raised before the engine's first write, naming these pairs: `MISSING_INPUT` only when the detail names `drip-proposal.json`; `NETWORK_ID_MISMATCH` only when the detail starts `proposal network_id`; `PROPOSAL_INVALID`; `PROPOSAL_BINDING_MISMATCH`; `PROPOSAL_SITE_MISMATCH`; `PROPOSAL_PERSONA_MISMATCH`; `PROPOSAL_PAGE_UNKNOWN`; `SELF_TARGET_INTERNAL_LINK`; `SELF_REPLACEMENT_DILUTOR`; `BANNED_DOMAIN_TARGET`; `SATELLITE_SIBLING_TARGET`; `UNKNOWN_CANDIDATE`; `RECENCY_VIOLATION`; `CAP_OVERFLOW`; `TITLE_COLLISION`.
2. On such a refusal the step re-dispatches `write-satellite-publish-cadence` through the canonical lane with a fresh handoff and a fresh `log_path` plus the refusal line, then runs the engine again; the retry shares the 2-round-per-check-per-artifact bound of `common-boilerplate.md#halt-protocol` (a returning identical code-and-detail ends the rounds).
3. Every other failure (including `MISSING_INPUT`/`NETWORK_ID_MISMATCH` at other details, `CONFIG_HASH_MISMATCH`, `UPDATE_BASELINE_*`, `PUBLISHED_PAGE_MISSING`, `UPDATE_CYCLE_OPEN`, `DRIP_APPLY_FROZEN_LEDGER`) still surfaces to the operator. `UPDATE_CYCLE_OPEN` keeps its existing `open_exists` receipt path.
4. Exactly one receipt is built, from the final engine run (step 5 wording: exactly one receipt, from the final engine run).
5. No text bans the rerun: `exactly once` and `more than once` appear nowhere in the file. Step 4's "exactly once, after the producer returns" and the Must Not "or more than once per invocation" are rewritten to the bounded-retry form.
6. `bun test ./.claude/hooks/tests/repair-rule-text.test.ts -t "criterion 5:"` passes (2 tests).

## 3. Read-first list

- `.claude/skills/admin-satellite-publish-cadence/SKILL.md` — the 56-line file, steps 3-5 and Must Not.
- `.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts` + `scripts/proposal-inputs.ts` — the refusal sites; every write is `updateNetworkLedger` (mutate inside the lock before writeJsonAtomic) or the final `appendFileSync` to `drip-cadence.log.jsonl`, so any refusal above leaves both files unchanged.
- `.claude/hooks/tests/repair-rule-text.test.ts` — committed pins.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Step 3 unchanged (producer dispatch through `handoff-resolver.ts` + Skill lane).
- Step 4: rewrite around the retried pair list of AC1; the canonical-lane re-dispatch carries a fresh handoff id and fresh `outputs.log_path` (a DONE log at a handoff's `log_path` blocks re-dispatch per `common-boilerplate.md` Execution Log Requirements); the engine runs again after the producer returns; bound per `common-boilerplate.md#halt-protocol`.
- Step 5: unchanged mapping; add that exactly one receipt is built, from the final engine run.
- Must Not: keep "non-live networks", "mutate deploy or teardown state", "before the producer returns", "substitute a template or a hand-edited proposal"; drop "or more than once per invocation" so the text bans no rerun (the bound lives in step 4).

The test pins `code-and-detail`, `drip-proposal.json`, `PROPOSAL_INVALID`, `PROPOSAL_SITE_MISMATCH`, `RECENCY_VIOLATION`, `CAP_OVERFLOW`, `exactly one receipt` verbatim; and absence of `exactly once` / `more than once`.

## 5. Do-not, reasons and exceptions

- Do not edit `run-drip-cadence.ts`, `proposal-inputs.ts` or any `.ts`: design exclusion — no product code changes.
- Do not add a new HALT code, receipt status, or script: design exclusion.
- Do not retry operator-owned codes: the design binds the list; widening it changes locked scope.
- A pair you cannot justify from the engine source returns a mismatch instead of guessing.

Reasons and exceptions restated: SKILL.md text only; pair list is locked; mismatch returns.

## 6. Ordered steps

1. Read SKILL.md and the refusal sites in the engine source. (AC1-5)
2. Rewrite step 4 with the retried pair list and the canonical re-dispatch. (AC1-2)
3. Adjust step 5 and Must Not. (AC3-5)
4. Run the targeted tests; iterate. (AC6)
5. Commit the file alone.

Advisory size: 1 file, under 8 turns.

## 7. Commands

```bash
bun test ./.claude/hooks/tests/repair-rule-text.test.ts -t "criterion 5:"
```

Green is the pass; red for a missing pin means wording lacks the token — fix text, never the test. Red elsewhere returns a mismatch.

## 8. Done-when, evidence and report

AC1-6 green at your commit. Keep command output through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
