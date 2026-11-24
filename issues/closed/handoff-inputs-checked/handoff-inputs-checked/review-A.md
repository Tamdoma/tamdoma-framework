# Review A: handoff-inputs-checked

Base `79ddb36cf2`, reviewed head `c8f10a372b`. Diff: 4 commits (test commit `e99812fff3` + 3 unit commits), 12 files.

## Verification read

- Validator diff (`validate-handoff-schema.ts`, +8/-3): anchored whole-value pattern `^\s*<filled-by-orchestrator[^>]*>\s*$` (requires closing `>`); one top-level scan over `h.inputs` inside `validateHandoffSchema`; per-entry call removed from `validateManifestInput`. Matches D1–D3 exactly. Only call sites of the function are the module itself and the new scan — no `handoff-resolver.ts`/`draft` caller exists (checked). `enforcement/rules/handoff-schema.ts` and `scripts/validate-handoff.ts` inherit the refusal for free.
- Fixtures: `buffalo-a4534fc4-unit-ids.json` diffs against the real Buffalo `a4534fc4` handoff only in `objective` text — the committed copy the criterion names. All five refusal positions covered (scalar `unit_ids`, `unit_ids[1]` array item, optional string `writer_brief_section`, undeclared `review_focus`, `note` on manifest-less `admin-satellite-help`).
- Doc diffs: SKILL.md both YAML blocks clean, `client_direction` literal kept (required input), walk-rules bullet updated; quickref `deliverable_paths` lists dropped; `mini-blueprint-plan.md` gains the `test-audit-design-impeccable` block restricted to "Verify-Phase Handoffs" — merge-safe against `walk-gates-carry-phase`'s other sections.
- Proofs: `hic-c1` 6 pass, `hic-docs` 3 pass, replay diff = exactly the 5 proof fixtures (98 refusals identical on both trees), `akrogon verify` green on `c8f10a372b`. No `checks` commands configured; verify receipt is the receipt.
- Scope: no shared placeholder module, no broad `<...>` pattern, no `objective`/`outputs` scan, no type-check additions, `deliverable_path` examples left untouched — all exclusions held. `operator_prompt` token refusal is the recorded accepted cost.
- No AREA.md files changed; hooks/workflow AREA.md lines stay accurate.

## Findings

### Fix

**F1 — `handoff-schema.md` "Admission checks" line is now wrong.**
`.claude/workflow/orchestrator/handoff-schema.md:176` says admission "checks inputs **only** against the receiving procedure's own manifest" and lists presence/type/enum/bounds/one-of/path-security checks. The leaf changes exactly this behavior: the placeholder scan now runs over every `inputs` value regardless of manifest. Realistic source: the orchestrator itself reading this section to resolve or author a handoff input — it can place the removed planner convention in an undeclared input key believing it unchecked, and the handoff is refused at dispatch with an error the documented contract does not admit. Consequence today: documented surface contradicts live validator behavior on the very inputs this leaf targets. Hits the implement-issue rule "update any doc the diff makes stale" and criterion 1's contract boundary (manifest-independent refusal). Smallest fix: one clause in that sentence naming the placeholder scan over all `inputs` values (and `objective`/`outputs` exempt).

### Nits

- **N1** — `pass-angle-bracket-objective.json` exercises anchoring on `review_note`, an undeclared input key. If a future validator change refuses undeclared keys, this pass fixture turns red for an unrelated reason. Deferred: undeclared-key admission is current documented behavior; promoted by any change that refuses them.
- **N2** — The doc test's YAML scan checks string *values* only; an angle-bracket YAML *key* would not be caught. Deferred: no such shape exists or is plausible in phase plans; promoted by a real occurrence.

## Verdict

`fix` — F1 is the only blocker; N1/N2 stand as notes.
