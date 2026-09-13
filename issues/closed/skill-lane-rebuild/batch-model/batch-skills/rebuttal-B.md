# Rebuttal B: batch-skills

## Forks

### F1. Where the batch library set lives: parent's `targets.subroutines` keys vs batch skill's `batch.libraries`

A keeps `batch/<name>` keys in the parent's `context_loading.targets.subroutines` and has the batch skill point at them via `batch.subroutine`. B deletes the keys and carries the library list on the batch skill.

Resolved for B by live evidence: `scan-context-loading.ts` enforces a 1:1 map between `targets.subroutines` keys and files under `subroutines/` — every key must name a callable subroutine file (`library-target-token-invalid`) and every file must have a key (`library-target-uncovered`). Once `subroutines/batch/*` is deleted, keeping the keys fails `hooks:selftest`. A's `batch.subroutine` indirection therefore reads a key that cannot exist. `batch.libraries` on the batch skill is the direct replacement: the list is parent-relative, resolved by the injector under the parent dir, and invisible to the parent's scan.

### F2. `units_per_agent_per_round` for test-audit-technical-seo: 8 vs 3

A reads criterion 5's parenthetical `(test-audit-deliverable 3)` as the only audit exception and sets technical-seo to 8. B reads the brief's "What" and the design's verbatim "audits 3" as covering both audit skills and sets technical-seo to 3.

Held for B: the locked design's binding line says "8 units per worker default, audits 3" — plural, and test-audit-technical-seo is an audit skill. The criterion's narrower parenthetical is ambiguous wording, not a design override; per the skill rule the design wins and the conflict is recorded as a plan note for review. Cheap either way: one frontmatter number.

### F3. Interim blueprint-mode dispatch: route fallback vs hard block

A states batch handoffs "resolve no phase and fall back to the default route." Corrected: `validate-handoff-schema.ts` pushes `skill-not-allowed-in-phase` as an error when `phase.skill !== handoff.skill`, and `make-batch-handoffs.sh` always emits `mode: blueprint` with the parent's phase name. Generated batch handoffs fail validation at write time until blueprint-phase-split. Consequence is unchanged — fixture/replay verification only — but the plan must not describe it as a benign fallback.

## Convergences (no fork)

- One extended `inject-context.ts` branch over per-skill `jq` `!` lines; maps on the batch skill because two parents have two batch skills each and design-create-components maps 16 unit types to one subroutine.
- `Route: whole-skill` + `Turns:` in the log contract; `whole-skill` is the only valid form for a subroutine-less skill.
- `routes.batch` deleted; `unit_execution` points at the batch skill name; `parallel_max: 2` on all eight.
- `dev-build-astro` keeps `parallel_mode: internal`, no `unit_execution`; `chosen_plan` drops the deleted batch subroutine.
- `manifest-enforcement.ts` dead `batch/*` branch + `test-manifest-enforcement-batch.ts`: both positions independently call for deletion despite it sitting outside the named owned surfaces; carry as a plan note for review.
- `INJECTED LIBRARIES` markers in SKILL.md are inert text (idempotence check runs on the spawn prompt) — safe to delete per criterion 5.

## Naming

A's table cites seed INTAKE names (`write-batch`, `design-compose-batch`, `dev-extract-batch`, `dev-assemble-batch`); B's table uses longer verb forms. No functional difference. Synthesis should prefer the seed-cited names where they exist and B's pattern elsewhere — wording preference, not a fork.
