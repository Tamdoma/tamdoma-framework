# Review-B: write-destination-inputs

Base: `67f9c6f64ecdaa0ff577e7197f82fee6f063df53`. Reviewed head: `4520fad2d`. Blind review; peer review not read.

## Findings

### F1 (Fix): pretool review handoff pre-creates its own destination

- Done criterion: 4 ("set up the same way as criterion 2") via criterion 2 ("that phase's own destination files stay absent").
- Defect: `createPredecessors('review')` in the new `pretool-skill-write-destination` describe writes `approved-redirect-map.json`, which is the review handoff's own `write-destination` key. The review dispatch is therefore proven only in rerun shape at gatekeeper level, not fresh. All other 4 handoffs keep their destinations absent correctly, and the hook-level test sets review up correctly.
- Repair: write `mapping-decisions.json` + `proposed-redirect-map.json` for review/emit/verify, but `approved-redirect-map.json` only for emit/verify. Re-run `bun test ./.claude/hooks/tests/pretool-skill.test.ts` green and record the new artifact path in the report.

## Verification evidence

- Core diff is the planned 3 lines (const + routing condition) plus 6 entry-only labels; machine-checked all 6 keys are required, `type: path`, `path_class: write-destination`.
- Docs: all 5 contract pages updated; repo-wide grep finds no stale single-value `path_class` claim.
- Tests vs criteria: hook suite proves all 5 fresh + rerun + both negatives with real `validateHandoffSchema` (no mocks); pretool suite uses real spawns with exit-0 asserts and a genuine omitted-key refusal, except F1 above.
- `KNOWN_REQUIRED_OPTIONAL_CONFLICTS` untouched with stale check green; checksums match recomputed values for the 4 touched hook files; diff file list equals the plan checklist (15 files, no `AREA.md`, no live routes/skills/extension changes); report artifact path live with exits `[0,0,0,0,0,2]`.
- No check rerun: head unchanged since the implement full run (`hooks:verify`, `contracts:verify`, `test:redirect-continuity` all exit 0 there); F1 is a test-setup defect found by reading, repair re-verifies.

## Verdict

`fix` (F1 only).
