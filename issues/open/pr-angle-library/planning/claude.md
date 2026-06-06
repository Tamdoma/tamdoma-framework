# Position

Reconcile the existing `data-led-pr-campaign` angle methodology with the operator's three research docs into one prompt, library precedence on conflict, and keep the research as a reference library. Do not ship a second, runtime-injected library — the methodology belongs in the prompt ChatGPT receives, and `force_load` cannot reach `browser-core` anyway (it is outside the skill registry; `library-injection.ts` bails via `isFrameworkSkill`). Split the work by phase ownership: the merged angle phases (04/05) are reconciled into their merged runtime-pack surfaces by this issue; the open leaves (06s/07s/10p) reconcile their own phases.

# Recommended Direction

- Foundation: `_shared/libraries/digital-pr-angles/` holds the three docs + `INDEX.md` provenance map (mirrors `humanizer-contract` shape). Reference only.
- Merged 04/05: Option Y — edit `filled-prompt.md` (`Dormant Overlay`, `Anti-Index Steering`), `angle-options.md`, `selected-angle.md`. Reconcile Phase 5 (formulas F01–F25), Phase 6 (extraction A–E + human-unit), Phase 7 (≥80 scoring matrix + kill rules — drop the contradictory 15-criterion scale), Phase 8 (present-to-operator).
- Open leaves reference the library from their own planning; this issue only flags the superseded `force_load` premise in their notes.

# Risks

- Reconciling Phase 7 must fully remove the old 15-criterion weighted scorer, or two scoring systems persist (the exact contradiction this issue exists to fix).
- Overlay edits must keep `schemas/filled-prompt.schema.json` valid.
- Multiple issues touching the same series risk collision with the concurrent main-branch writer; commit merged-surface edits with explicit pathspecs.

# Simpler Alternative

Keep the docs as pure reference and change nothing in the prompt (the master prompt already steers angle work). Rejected by the operator: the research is better than the existing prompt and should win, so reconciliation is wanted.

# Checklist

- [x] Build the reference library (foundation).
- [ ] Reconcile merged Phases 5/6/7/8 into the 05s surfaces (next session).
- [ ] Verify no second scoring system remains; schema valid; audit green.

## Rebuttal Addendum

Pending peer (Codex) independent position.

## Addendum Log

- 2026-06-06: Independent planning position written after the operator confirmed the decomposition and Option Y. Foundation built this session; merged 04/05 reconciliation handed to a separate session.
