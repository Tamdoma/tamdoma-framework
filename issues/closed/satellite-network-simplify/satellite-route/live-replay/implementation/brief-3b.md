# Brief-3b: remaining C6-half fixtures

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/live-replay`. Brief path: `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-network-simplify/satellite-route/live-replay/implementation/brief-3b.md`.

## 1. Goal

Close the brief-3 gap (plan C6): the slashed halves below are implemented in the checker but have no fixture proof. Add one minimal fixture + runner case each. No checker changes unless a case exposes a real defect (then fix the checker and record it).

## 2. Numbered acceptance criteria

- AC1: 8 new fixtures under `.claude/workflow/scripts/fixtures/satellite-live-replay/`, each `{expect, note, mutate}` minimal diff over the shared passing builder (same shape as the landed 14): `hvac-only-geography.json` (industry hvac / single city), `anonymizer-summary.json`, `review-hash-mismatch.json`, `rerun-not-accepted.json`, `phase-past-gate.json`, `repair-round-order.json`, `e2e-trace-missing.json`, `shape-invalid.json` (receipt `label` not `live`).
- AC2: `.claude/hooks/tests/check-satellite-live-replay.test.ts` gains the 8 cases; full file green (23 tests: 1 positive + 22 negatives). Red first: new cases referencing absent fixtures fail; then green.
- AC3: expected failure names match the checker's landed names verbatim (`hvac-only-geography`, `anonymizer-summary`, `review-hash-mismatch`, `rerun-not-accepted`, `phase-past-gate`, `repair-round-order`, `e2e-trace-missing`, `shape-invalid`). If a landed name differs, follow the landed checker and record the correction (a verified correction, not a mismatch).
- AC4: section-7 command passes.

## 3. Read-first list

- `ponytail.md` in this skill folder (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).
- The landed `.claude/workflow/scripts/check-satellite-live-replay.ts` (check functions + `fail()` names — the contract to prove).
- The landed `.claude/hooks/tests/check-satellite-live-replay.test.ts` (passing builder + case pattern to extend) and two landed fixtures for shape.
- Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

1. 8 new JSON fixtures (AC1). Marker literals stored split so absence greps don't self-match (landed precedent).
2. Extend the landed test file with 8 cases (AC2). No other files.

## 5. Do-not, reasons and exceptions

- Do not rename checker failures (brief-3 fixed the table; the report records it). If a case cannot trigger its name, that is a checker defect: fix it minimally and record before/after, or return a mismatch with evidence if the fix exceeds this brief. Only a revised brief from B authorizes a scope change.
- Do not write fixtures as full receipt copies (minimal diffs only). No exception.
- Do not run the live replay (N1). Temp evidence dirs only. No exception.
- Restated: prove landed names, don't rename them; minimal diffs; temp dirs only. Only a revised brief from B authorizes a change.

## 6. Ordered steps

1. Read the checker + test + two fixtures; record the 8 landed check paths. (AC3 support)
2. Add the 8 cases referencing planned fixtures; run red. (AC2 red)
3. Add the 8 fixtures; full file green. (AC1, AC2 green)
4. Section-7 command; paste results.

Advisory size: 9 files (8 tiny JSON + test extension), under 10 turns. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run from the worktree:

```bash
AKROGON_BASE=d72d70c2fe50b9c3add18a46d9d0731a4b35a96f
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Plus the targeted `bun test ./.claude/hooks/tests/check-satellite-live-replay.test.ts` for red/green evidence. B runs the full suite separately.

## 8. Done-when, evidence and report

Done when AC1-AC4 hold with pasted red then green test output and a passing section-7 run. No end-to-end artifact is owed by this brief. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
