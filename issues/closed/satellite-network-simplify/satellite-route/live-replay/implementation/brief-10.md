# Brief-10: P2 tolerates single-slot sharing (#16 calibration)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/live-replay`. Brief path: `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-network-simplify/satellite-route/live-replay/implementation/brief-10.md`.

## 1. Goal

Implement the operator decision for #16 calibration: P2
(assignment distinctness) fails a site pair ONLY when it shares BOTH
hero and columns (the in-branch spread already prevents that).
Single-slot sharing passes. Do not expand module pools.

## 2. Numbered acceptance criteria

- AC1: locate where P2 distinctness is defined (worker rubric text
  in the rendered-review skill, the review-verify gate check, or
  both — report the exact location) and change it so a pair sharing
  exactly one of hero/columns passes.
- AC2: a pair sharing BOTH hero and columns still fails, with the
  same finding shape as today (unit/kind/evidence contract
  unchanged).
- AC3: tests prove AC1 (pass) and AC2 (fail) at the same level the
  existing P2 tests use (extend them; if P2 lives only in prompt
  text, add the closest executable assertion the repo supports —
  e.g. a rubric-content test or a gate-level fixture — and record
  why that level).
- AC4: existing review/audit suites green (no regressions).
- AC5: section-7 command passes.

## 3. Read-first list

- `ponytail.md` in this skill folder (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).
- The rendered-review worker skill (`test-rendered-satellite-batch`:
  SKILL.md + subroutines) — P2 rubric lives here if anywhere.
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts`
  (gate: how P2 findings become repairs; what it checks itself).
- `.claude/skills/_shared/libraries/satellite-review-records.ts`
  (`ReviewFinding` kinds, `P2Result`, envelope shapes — the
  contract AC2 must preserve).
- Existing P2 tests (find via `P2`/`p2` in test dirs) for AC3's
  insertion point.
- Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

1. The P2 definition site found in AC1 (rubric text and/or gate
   check): fail iff both slots shared.
2. Tests for AC1 (pass) + AC2 (fail) at the existing level.
3. No module pool changes, no renderer changes, no fixture
   re-records beyond what the touched suite owns. No other files.

## 5. Do-not, reasons and exceptions

- Do not expand module pools or touch the renderer (out of scope;
  brief-11 owns renderer work and runs concurrently —
  overlapping the same files would collide). If the fix
  genuinely needs renderer files, stop and return a mismatch
  with evidence instead of editing them.
- Do not change finding/envelope shapes (checker + report
  consumers pin them). No exception.
- Do not weaken any other review rule (P1, chrome, contrast).
  No exception.
- Do not run the live replay or any `claude -p` session. No exception.
- Restated: recalibrate P2's sharing rule + tests, nothing else.
  Only a revised brief from B authorizes a change.

## 6. Ordered steps

1. Locate P2's definition (rubric and/or gate); record the exact
   file + lines. Write the AC1/AC2 tests red.
2. Implement the both-slots rule; tests green; existing suites green.
3. Section-7 command; paste results.

Advisory size: 2-3 files, under 14 turns. Work clearly beyond it
returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run from the worktree:

```bash
AKROGON_BASE=8d50d8af8d27e16240fcf16a88d4fa98674499e4
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Plus the targeted review/audit test commands for red/green
evidence. B runs the full suite separately.

## 8. Done-when, evidence and report

Done when AC1-AC5 hold with pasted red then green output and a
passing section-7 run. State the P2 definition location found in
AC1. No end-to-end artifact is owed by this brief. Limitations and
unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
