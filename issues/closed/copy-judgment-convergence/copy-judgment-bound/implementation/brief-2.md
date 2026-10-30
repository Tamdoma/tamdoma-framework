# Brief U2: gate-repairs.ts content-verify route admission

## 1. Goal

Plan decision D8: admit the content-verify `cross_site_copy_review` disposition route in `gate-repairs.ts` so verify-network's `producer: 'operator'` entries land in `operator_dispositions` instead of halting. Nothing else changes.

## 2. Acceptance criteria

AC1 `emitRepairs` on a content-route findings JSON containing a `{kind: 'cross_site_copy_review', producer: 'operator'}` entry maps it to `operator_dispositions` rather than failing.
AC2 All existing gate-repairs adapter tests keep passing.

## 3. Read-first

- `.claude/skills/_shared/scripts/gate-repairs.ts` — `ROUTE_KINDS`, `emitRepairs` (route/kind validation, producer split around line ~120).
- `.claude/hooks/tests/gate-repairs-adapter.test.ts` — the `ROUTE_KINDS`-shaped expectations (line ~182).
- `.claude/skills/test-verify/test/operator-dispositions.test.ts` — the existing producer/operator split pattern this mirrors.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: `.claude/skills/_shared/scripts/gate-repairs.ts` only. No prerequisites; no shared test resource.

Two edits:
1. `ROUTE_KINDS['content-verify']` gains `'cross_site_copy_review'` (alongside the existing kinds).
2. The producer predicate that currently accepts `(route === 'development-render-verify' && kind === 'rendered_review')` also accepts `(route === 'content-verify' && kind === 'cross_site_copy_review')`. Keep both conditions; a small shared helper or one boolean is fine — smallest readable diff wins.

No signature changes; `repairs`/`operator_dispositions` split unchanged.

## 5. Do-not, reasons and exceptions

- Do not touch `verify-network.ts`, tests, or docs — other units own them; a wrong expectation returns a mismatch.
- Do not widen the predicate beyond the one new route+kind pair — every other combination must keep failing closed.
- Do not reformat unrelated code.
- Reasons restated: scope is exactly one route admission; fail-closed behavior elsewhere is the contract.

## 6. Ordered steps

1. Read `gate-repairs.ts` route/kind validation and the producer split. ~2 turns.
2. Apply the two edits. ~2 turns.
3. Run the targeted tests. ~4 turns.
Advisory: 1 file, ~8 turns.

## 7. Commands

- `akrogon run-check --name u2-adapter -- bun test ./.claude/hooks/tests/gate-repairs-adapter.test.ts`
- `akrogon run-check --name u2-dispositions -- bun test ./.claude/skills/test-verify/test/operator-dispositions.test.ts`

## 8. Done-when, evidence and report

Both commands pass; commit contains only `gate-repairs.ts`; cite `check <label>: <exit> <path>` lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
