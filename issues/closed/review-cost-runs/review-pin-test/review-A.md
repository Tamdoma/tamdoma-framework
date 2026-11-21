# review-A: review-pin-test (check.review)

Base `31b108679c`, reviewed head `376b7fb3dc`. Net diff: `capture-review.ts` (+Sonnet high candidate, +`model_usage`, -pre-review satellite verify-network), new `write-review-copy-pin.test.ts`, new `.claude/workflow/effort-pins/write-review-copy.md`. SKILL.md, `contracts-verify.ts`, the spine fixtures and the adaptations test end equal to base (the Sonnet re-record was reverted after B2/O1).

## Criteria

- C1: the record holds 16 `ran: true` rows (4 pins x 4 lanes) with plant, edit, approved, acceptable, check_exit, cost, wall and `model_usage`. `chosen` is claude-opus-5-5/medium and `reason` names F2, as the amended brief line 17 requires. Proved by `write-review-copy-pin.test.ts` criterion 1 (`check pin-final: 0`).
- C2: SKILL.md, the oracle row and the record agree on Opus medium with the operator-2026-10-07 basis. `contracts:verify` passes (`check contracts-final: 0`).
- C3: the pin did not move, so nothing is re-recorded. The walk holds no exemption (brief line 19) and passes over every recording, local/recording included. The spine and adaptations tests pass 194/194 (`check spine-final: 0`).
- `akrogon verify` green on `376b7fb3dc`.

## Model choice

Read against the rows and `implementation/pin-evidence/`. Q2-2a rows: every candidate caught every plant and kept approved text. The three satellite `acceptable_unchanged: false` rows removed a sentence `page-kind-contact.md:23,36` forbids. The final choice follows the brief amendment (spine checks must pass), and F2 is real: the reverted `e1b559c43d` `review/website/diff.txt` never touches `location-pages/summit.md`. No contradicted fact or unweighed input.

## Spend audit

Paid launches: `pin-test-1`, `pin-test-2` (pin-test 2/2), `record-review` (record 1/2). This matches `implementation/check-*.log` and `issues/timings.jsonl`. `pin-test-red-*` and `synth-green` are free test runs. No overrun. grants[1] is unspent.

## Docs

No documented behavior changed. No AREA.md or README names `effort-pins`, and the SKILL.md change nets to zero.

## Findings

No Fix.

- N1 The record's limitation says Sonnet rows share the parent's tokens "if the parent also ran on claude-sonnet-5-5". The rows show it did: every Opus row carries a `claude-sonnet-5-5` key. So the Sonnet rows' `model_usage` counts parent tokens too. The function check holds and `total_cost_usd` covers parent cost for every candidate alike. Deferred because no decision used the token split. It becomes a Fix if a later pin choice compares candidates by `model_usage`.
- N2 The record case's post-review satellite `verify-network` still runs without a content-verify phase entry. The reverted `e1b559c43d` recorded `verify-network.json` status 1 `VERIFY_PHASE_ENTRY`. This is pre-existing since 2026-10-30 and not in this diff, and the spine replays satellite verify with its own state (`client-voice-spine.test.ts:231`). It becomes a Fix if a consumer reads `review/satellite/verify-network.json`.
- N3 The packet's satellite clean passage (stage-4 contact opening) held a sentence the contact rule forbids, so its `acceptable_unchanged` read as damage for three candidates. The packet is discarded and the choice does not rest on it. It becomes a Fix only if a future pin test reuses that passage as clean.
- Pending: `implementation/pin-evidence/` (packet copy and run outputs) is deleted after review (plan verification step 5).

## Verdict

nits
