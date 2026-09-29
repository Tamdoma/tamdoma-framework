# Repair brief R1: refusal semantics and choice-repair dispatch

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/content-batch`. Run all commands from the worktree root. Fixes review-B F1 and F2 plus review-A F2; all three reproduced live (see repro script below).

## 1. Goal

Close the three refusal/repair loops: finalize omits refused client links (B-F1), verify exempts NO verdicts with matching recorded refusals (B-F2), and choice-stale repairs dispatch when the choice file is missing (A-F2).

## 2. Numbered acceptance criteria

- R1.1 A page whose draft refusal matches the brief client-link URL assembles OK, finalizes with NO client entry in manifest `links[]`, carries the refusal in `refusals.json`, and verifies clean (no `link_target_missing`). Test drives real assembly, finalize, verify.
- R1.2 A NO verdict with a matching recorded refusal (`planned_anchor`/`planned_target_url` equal, reason `anchor_text_mismatch`) verifies clean. A bare NO verdict with no matching refusal still yields an `anchor_text_mismatch` finding. One test per half, real scripts.
- R1.3 A `dilutor_choice_stale` repair entry whose choice file is missing dispatches: `batch-lane.ts repair` emits its handoff and `validateBatchReads` passes. A page repair with a missing `path` is still blocked. Tests at both levels.
- R1.4 Repair entries carry `unit_type` (page kind for pages, `dilutor_choice` for choices); inject-context injects both the unit and the repair subroutine for such items. Test asserts the keys and the injection.
- R1.5 All existing skill, hooks-batch, and gate-repairs tests pass unmodified in behavior (snapshots may gain rows only where the repair adds inputs).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Leaf `review-B.md` F1 and F2, leaf `review-A.md` F2
- Repro: leaf `implementation/review-repro-refusals.ts` (run it red before, green after)
- `scripts/finalize-network.ts` (`manifestEntry`), `scripts/verify-network.ts` (`checkPage` NO loop, findings mapping), `.claude/skills/_shared/scripts/check-batch-reads.ts` (`checkItems`), `.claude/skills/_shared/scripts/batch-lane.ts` (repair mapping, passthrough)
- Pattern to copy: assembly's matching-refusal rule (`planned_target_url === brief.client_link.url`) for R1.1; `ITEM_KIND` mapping style for R1.2.

## 4. Change list and needed interfaces

- `finalize-network.ts`: in `manifestEntry`, omit the client link when any evidence refusal has `planned_target_url` equal to the resolved client URL. Nothing else in the entry changes.
- `verify-network.ts`: skip the NO-verdict finding when evidence refusals hold a matching `anchor_text_mismatch` refusal (same anchor and target); include `unit_type` in every repair entry (page kind from the manifest entry, `dilutor_choice` for choice buckets).
- `check-batch-reads.ts`: in repair mode, skip the existence check for key `path` when `item.unit_type === 'dilutor_choice'` (the brief carries sources and hashes; the worker writes the file). Presence of the key is still required; page repairs unchanged.
- Tests: extend `test/finalize-network.test.ts` (R1.1), `test/verify-network.test.ts` (R1.1/R1.2/R1.4), and the batch-lane/check-batch-reads coverage (R1.3; extend the existing fixture file, do not invent a runner).

## 5. Do-not, reasons and exceptions

- Do not change the envelope shape, finding codes, or kind order; only the three stated rules change. Exception: none.
- Do not touch prep, assembly, or pool-smell; other briefs own them. Exception: none.
- Do not weaken any existing assertion to fit; refusals that were findings must still flag when unrecorded. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Reasons restated: narrow rules, unit boundaries, and assertion strength stay intact unless B revises this brief.

## 6. Ordered steps

1. Run the repro script; confirm the three failures (red).
2. Implement R1.1, then R1.2, then R1.3 plus R1.4 with tests per fix; rerun the repro green.
3. Run the skill test dir, the batch hooks tests, and the section 7 command.

Advisory size: about 6 files and under 22 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

```bash
export AKROGON_BASE=a96cd9eaf48495ec5b1bf7285256752d650adfed
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when R1.1-R1.5 hold with pasted red/green repro output and suite results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
