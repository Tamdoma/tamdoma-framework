# Brief 5 — STATUS scope statement (U5, S6 remainder)

Worktree: `/home/ivan/.akrogon/worktrees/framework/network-variety-review-u5`
Wave: W2. Chunks that must land first: none (the asserting test is in the lane diff already). Shared test resource: none.

## 1. Goal

The STATUS report tells the reader which checks the DOM profile and the design-system assertions measure, per plan D16 (scope statement) and brief criterion 5.

## 2. Numbered acceptance criteria

- C1. `renderReviewBlock` in `.claude/skills/cast-satellite-status-report/scripts/render-per-site-card.ts` renders a sentence of the form "This gate measured the DOM profile plus the design stack against homepage-design/manifest.json for designed sites." — exact wording may differ; the required content is: the DOM profile, the design stack, and `homepage-design/manifest.json` for designed sites.
- C2. No other behavior of the card changes; existing report assertions stay green.

Planned tests (in the lane diff; run only these):

- `bun ./.claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only "verify"` — the `variety-accept-2026-q2` case asserts `STATUS.html` contains `design stack`; it needs this unit's line (the verify-side writes come from U4 in the same wave — if that case fails only on missing request/acceptance artifacts rather than the STATUS text, note it; your own gate is the STATUS content).
- `bun test ./.claude/skills/cast-satellite-status-report/test/` — all green (card regressions).

## 3. Read-first list

- `.claude/skills/cast-satellite-status-report/scripts/render-per-site-card.ts` — `renderReviewBlock` (line 95); add the scope line inside the Review block.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Add one rendered line inside `renderReviewBlock` — e.g. a `<p>` before or after the existing list — carrying the scope sentence. Keep it unconditional text; the sentence itself says "for designed sites", so no conditional logic is needed.

Also: read `.claude/workspaces/seo/satellite-network/runbook.md` — it already names `homepage-design-blocked.json` and the `network-homepage-design` route; confirm no wording now contradicts the variety behavior (e.g. claims the gate only checks DOM). If a stale line exists, fix that one line minimally; if not, no runbook diff.

## 5. Do-not, reasons and exceptions

- Do not restructure the card or add conditional branches — one static sentence.
- Do not touch other files; do not write or edit tests. Restating: one renderer file plus at most a one-line runbook fix; conflicts return a mismatch.

## 6. Ordered steps

1. Read `renderReviewBlock`; add the scope sentence (C1).
2. Check the runbook for contradictory wording (C2).
3. Run both targeted commands.

Advisory: 1-2 files, under ~8 turns.

## 7. Commands

Run via `akrogon run-check --name <label> -- <cmd>` from the unit worktree:

- `--name u5-status`: `bun ./.claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only "verify"` (U4's verify writes may still be absent — judge only the STATUS-content part of `variety-accept`; if it fails on missing artifacts, report that as a wave-timing note, not a defect in your diff)
- `--name u5-card`: `bun test ./.claude/skills/cast-satellite-status-report/test/`

## 8. Done-when, evidence and report

All criteria met; card tests green, STATUS contains the scope text where the accept case renders.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
