# Rebuttal C: skill-table remainder

Slot C, 2026-09-29. No misattribution. Three positions changed, one held.

## Q3 changes
- `arch-define-entity`: C withdraws the medium trial. `arch-define-entity/SKILL.md:60` says "The deterministic script owns hashing, selection, schema validation, output writing, and logging; this skill body only validates the handoff surface, invokes the script". The model writes no persona content. Move to Q5 script-run steps. Agreed row (A,B,C).
- `cast-draft-changelog`: C withdraws the medium trial. `cast-draft-changelog/SKILL.md:86-92` is a seven-step script pipeline (preflight, reconcile, render-changelog, link-check, humanizer, atomic-write). The model's own output is the short claim lines, so there is little to save. Agreed no test (A,B,C).
- `dev-create-pitch`: C withdraws. It runs once per pitch and mixes outline drafting with CLI rendering and publishing (`dev-create-pitch/SKILL.md:6`, `:90`). Rare under C's own D5 rule. Agreed stay Opus (A,B,C).

## Q3 held
- `write-satellite-publish-cadence`: C keeps the medium trial. The five suggestion classes are model-emitted subroutines (`write-satellite-publish-cadence/SKILL.md:46-50`, `mapping/suggest-*`), validated after by `validation/post-suggest` (`:52`). That is a clear spec plus a check, repeated per site. The Opus low baseline may still lose on D5, which is fine. Row stays C vs A,B.
