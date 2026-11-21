# Final-shape check: checks-and-proofs, slot B

Evidence: main read 2026-11-19. Paths are under `.claude/`.

## [C1] ok, with one precision

Buildable. `extractObserverContract` (`skills/_shared/libraries/motion-vocabulary/index.js:828-841`) already builds `collectBindingContext(ast)` and calls the same `unwrapQuery(node, referenceBindings)`. The alias rule placed inside `unwrapQuery` therefore serves both passes without a second helper. The only `document` identifier test in the file is `:417`.

Precision: `unwrapQuery` receives `referenceBindings` only. The const-initializer lookup needs the constant bindings or the scope, so its signature or the context object changes at all four call sites (`:412`, `:594`, `:614`, `:840`). State that, so the worker does not patch one caller.

No lock or signpost conflict. Other consumers of the library (`skills/dev-build-astro/scripts/verify-motion-coverage.js`, `skills/dev-create-pitch/scripts/verify-pitch-motion-coverage.js`) get the looser rule through the shared function. That is intended.

## [C2] ok, with two limits to write into the leaf

- Lock: the hunks match seed-decision-736.md ("Process step 6 and the checklist line", "step 6 and line 118"). On main the checklist lines are `SKILL.md:177` and `subroutines/phases/whole-skill-default.md:118`, and step 6 is `SKILL.md:144` and `whole-skill-default.md:85`. Buildable as hunks.
- Limit 1: the cited log sits in a consumer repo. The leaf can cite it but its worker and reviewer cannot be required to open it (signpost 6a allows reading, and the path may be absent on another host). The leaf design should quote the three facts it relies on (result DONE, coverage complete, no browser evidence) with the read date, so the proof does not depend on a later read.
- Limit 2: the deterministic case proves nothing about the change by itself. The completion hook has no screenshot rule for this route (`hooks/posttool/skill-completion.ts:324-325` blocks only on the log's own residue coverage), so that case passes on main today. Keep it as a guard, and do not list it as the done-test's proof.

No missed consumer: no script, hook or test reads the changed sentences.

## Unmarked items

- Q2: ok. The verdict is decided at `hooks/infrastructure/effort-guard.ts:104-108` from `hooks/pretool/pretool-skill.ts:311-314`.
- Q3: ok.
- Q5: ok.
