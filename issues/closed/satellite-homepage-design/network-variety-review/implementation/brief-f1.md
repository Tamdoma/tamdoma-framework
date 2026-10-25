# Repair brief — F1: same-design outcomes hold the gate (check.fix)

Worktree: `/home/ivan/.akrogon/worktrees/framework/network-variety-review-f1`
Owns: `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts`, `subroutines/phases/rendered-review-verify.md`, `test-audit-satellite-network/SKILL.md` (one line), `_shared/libraries/satellite-review-records.ts` (envelope type only).

## 1. Goal

Review-B F1: a same-design pair's request or blocked outcome must hold the gate, not write side files beside an accepting envelope. The hold mechanism: `envelope.repairs` entries with `producer: 'operator'` — `advance-phase` refuses a non-empty `repairs` list and `resolve-gate` throws `SATELLITE_APPROVAL_REPAIRS_PENDING`; `batch-lane repair` prints `OPERATOR_DISPOSITION:<unit_id>:<judgment>` and excludes producer='operator' entries from dispatch. This is the existing vocabulary for an outcome that needs an operator/design-phase actor, not a worker.

## 2. Numbered acceptance criteria

- C1. Every picked site (design request written) produces one `repairs[]` entry: `{ unit_id: <site>, path: '<site>/05-design-system/design-review-request.json', kind: 'design', items: [{reasons, pairs}], producer: 'operator', judgment: 'design-repair', spec_path: '08-review/variety-findings.json' }`.
- C2. Every blocked site (row appended) produces one entry: `{ unit_id: <site>, path: '00-network/homepage-design-blocked.json', kind: 'design', items: [{reasons}], producer: 'operator', judgment: 'design-blocked', spec_path: '08-review/variety-findings.json' }`.
- C3. All-distinct findings still produce `repairs: []` (acceptance path unchanged).
- C4. `RenderedReviewEnvelope.repairs` type widens: `kind` becomes `'assignment' | 'chrome' | 'design'`; `producer`, `judgment` optional; `spec_path` stays required on dispatchable entries — give design entries `spec_path: '08-review/variety-findings.json'` so the field stays non-optional. `items` element type must accept the reason objects; widen minimally (e.g. `items: unknown[]` on a separate `DesignRepairEntry` union member, or widen the union's items type).
- C5. `rendered-review-verify.md` `## Homepage variety` section documents the entries and the hold; `test-audit-satellite-network/SKILL.md` verify-route outputs mention the non-empty repairs envelope for named/blocked pairs (one-word addition to the existing cell).

Planned tests (already in the lane diff, currently red on your worktree):

- `bun ./.claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only "verify"` — the three cases `verify writes one design repair request…`, `verify writes the blocked report for both sites…`, `verify merges the reasons of two pairs…` assert the new entries; all other verify cases must stay green.
- `bun ./.claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only "same-design pair"` — named-pair acceptance case stays green.
- `bun test ./.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts` — unit cases stay green.

## 3. Read-first list

- `verify-rendered-review.ts` — the variety block added by U4 (~lines 1010–1130): `merged.requests`/`merged.blocked` writes; the envelope literal below.
- `_shared/libraries/satellite-review-records.ts` — `RenderedReviewEnvelope` (~line 119).
- `.claude/skills/_shared/scripts/batch-lane.ts` lines 461–475 — `producer: 'operator'` exclusion (read to confirm, do not edit).
- `.claude/workflow/scripts/advance-phase.ts` ~line 585 — `repairs.length > 0` refusal (read to confirm, do not edit).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

1. In `verifyRenderedReview`'s variety block, collect `designRepairs: Record<string, unknown>[]` alongside the writes: one entry per `merged.requests` site (C1) and per `merged.blocked` row (C2). Items carry the request `{reasons, pairs}` for requests and `{reasons}` for blocked rows.
2. The envelope literal gains `repairs: [...repairs, ...designRepairs]`.
3. Widen `RenderedReviewEnvelope` per C4. `parseReviewEnvelope` spreads `...value` so extra fields pass; only the type needs widening.
4. Doc edits per C5.

## 5. Do-not, reasons and exceptions

- Do not emit a dispatchable repair entry (no `producer` field): a `kind: 'design'` entry without `producer: 'operator'` is dispatched to `test-rendered-satellite-batch`, which has no `design` subroutine — the pair would loop through the wrong worker.
- Do not use the `operator_dispositions` top-level field: `advance-phase` counts only `repairs.length`.
- Do not change `review_results`: the site's own review passed; the hold is the repair entry.
- Do not write or edit tests; do not touch `unit-outcomes.ts` or `prepare-rendered-review.ts` (sibling repair). Conflicts return a mismatch.

## 6. Ordered steps

1. Type widening in `satellite-review-records.ts` (C4).
2. `designRepairs` collection + envelope merge in `verify-rendered-review.ts` (C1–C3).
3. Doc edits (C5).
4. Run all three commands (§7).

Advisory: 4 files, under ~14 turns.

## 7. Commands

Via `akrogon run-check --name <label> -- <cmd>`:

- `--name f1-verify`: `bun ./.claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only "verify"`
- `--name f1-noaccept`: `bun ./.claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only "same-design pair"`
- `--name f1-unit`: `bun test ./.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts`

## 8. Done-when, evidence and report

All commands green; the three F1 cases pass with the operator-design entries.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
