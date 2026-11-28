# Slot A review: refuse-unlandable-facts

- Base: `044c006479ff482638660a8b9fe87cd0c6edb4ff`
- Reviewed head: `71dfb541185c37a5c43d9f99fc7d5b8a59338db1`
- Verdict: `fix`

## Fix

**F1 (C1, reject before briefs or batches exist): The prep writer can publish a fact the gate refuses.** The real fixture recorder calls `prepare-briefs.ts` before `check-editorial-direction.ts` at `.claude/workflow/scripts/record-fixture-weave.ts:745–746`. The ordinary workflow's automatic verification is likewise a Skill completion gate. The early call in `prep.md` is an instruction, not an enforced prerequisite of the writer. `prepare-briefs.ts:1032` writes the drafts' briefs and lines 1089–1104 publish assignments and create handoffs without the new refusal running.

I replayed this order using the committed #876-shaped site-2 fixture and real prep and gate entry points. The gate rejected `North Fulton` before prep, but prep on that unchanged input exited 0, wrote `about.json` with the rejected fact, published `_batch-assignments.yaml`, and emitted a round-1 handoff. The next gate call still exited 1. `check review-a-prep-write-order-repro: 0 implementation/check-review-a-prep-write-order-repro-1795645146296-3095627.log` (0 means the probe reproduced the defect). The earlier stdin-only probe ran no body and is not evidence.

Keep the CLI read-only. Enforce the shared refusal on the prep write path before it publishes anything, so callers cannot skip the preflight. Prove the actual writer refuses the same #876 input without creating briefs, assignments or a handoff. The current C1 assertion checks only that invoking the read-only gate by itself does not write.

## Verification

- The locked CLI suite reproduced four pre-fix failures (`implementation/check-required-facts-before-1795643351677-445650.log)) and passed all 11 cases on the reviewed head (`implementation/check-required-facts-final-gate-1795644848965-2970072.log`). This covers direct CLI refusal, affected-site scope, live pending slugs, distinct diagnostics and licensed names, not writer enforcement.
- All 283 consumer tests passed, including byte-identical base briefs (`implementation/check-required-facts-final-consumers-1795644856291-2972023.log`). Each of the three callers and the gate imports the shared site builder. The existing review and fallback name sources are preserved, and existing noun consumers still use the first match.
- `prep.md` meets C4: every planned page must allow the names, only the operator edits `geography.service_area`, and the wording still avoids stock copy. Checked the live CLI pointer and gate binding in the skill and registry. No `AREA.md` changed.
- Recorded `akrogon verify` is green on the reviewed head (`implementation/check-setup-1795644893286-2987630.log`, `implementation/check-cheap-1795644921050-2987630.log`). Diff check passed and the worktree is clean. No live or paid work ran.
