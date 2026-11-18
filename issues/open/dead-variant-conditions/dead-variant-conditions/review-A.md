# Review A: dead-variant-conditions

Base `2f1ce72a0d`, reviewed head `3f38e5bd8b` (4 commits; range `2f1ce72a0d..3f38e5bd8b`).

## Diff judged

- `.claude/skills/write-content/SKILL.md`: 6 `subroutines`-keyed variant blocks and the emptied `variants:` key removed; `one_of`, `optional`, `context_loading.targets.subroutines` (line ~148) intact. Matches D1/D2 exactly.
- `.claude/skills/design-create-design-system/SKILL.md`: the single `subroutines`-keyed variant plus `variants:` key removed; `one_of` intact. Matches D1/D2.
- `.claude/skills/dev-build-astro/SKILL.md`: 7 `subroutines`-keyed blocks removed; the `blueprint` variant block is byte-identical to base. 499→460 lines. Matches D1/D2.
- `.claude/skills/dev-lens-connector/SKILL.md`: all 9 `target`-keyed blocks and the whole `inputs:` block removed; Startup step 4 reads exactly "Resolve the per-target required inputs declared in each selected subroutine's own front matter `inputs` for every target that will run. Never invent defaults for missing inputs."; `kit: {}`, `libraries:`, `routes:` untouched. Matches D1–D3.
- `.claude/hooks/tests/producer-consumer-bindings.test.ts`: two added live cases (planned, committed first at `99071519e5` with `Test-Change:` trailer; no existing expectation changed).

## Done-criteria

- C1: met. `check c1-when-grep: 0` leaves only `dev-build-astro`'s `blueprint` `when:`; both committed cases pass (`check test-dead-variants-green: 0`); raw front-matter assertions confirm no emptied `variants`/`inputs` shells. Startup step 4 names the subroutine front matter as criterion assigns to this seat — confirmed live.
- C2: met. `check binding-scan-head: 0` vs `check binding-scan-base: 0` diff = exactly the 8 planned removals (4 `design_system_path` classes + 4 `undetermined` `PRODUCER_PHASE_AFTER` findings on the `design-system` phases), zero additions; the 2 `content_path` `EXCLUDED_WALK_GAPS` operator findings persist unchanged.
- C3: met. `check manifest-validity: 0` (`[]` for all four; dev-lens-connector absent manifest → `[]`), `check skills-scan: 0` (98 compliant), `check bindings-test-full: 0` (26 pass), `akrogon verify` green on `3f38e5bd8b`.

## Spot checks

- Receiving manifests confirmed live: `write-content/subroutines/units/service-page.md` declares `unit_spec_path`/`manifest_path` (`unit_id` stays a work-item field); `design-create-design-system/subroutines/targeted/apply-change.md` declares `design_system_path`; every `dev-lens-connector` connector subroutine carries its own `inputs` (`doctor` `required: []`). Nothing deleted was the sole declaration except `design_system_path` at skill level — correctly superseded by the subroutine manifest, which the scan already treats as the receiver.
- `data/lens-connector-handoff.schema.json` exists (Startup step 2's reference intact); the schema's skill-owned `inputs` copy is a separate contract the criterion does not name and the diff did not touch.
- No `AREA.md` or index files in the diff; the plan's "no doc affected" line holds — the deleted text was a manifest, not a documented behavior page.
- No covered operations, no grants, no count lines owed; kept logs present for every cited check.
- No lesson lines touched (the `2026-09-14-variant-when-dead-after-field-removal` line stays per design).

## Findings

- Fixes: none.
- Nits: none held as reusable.
- Operator actions: none.

## Verdict

`ready` — request `merge`.
