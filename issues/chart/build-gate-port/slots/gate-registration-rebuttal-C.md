# Rebuttal, slot C: build-gate-port / gate-registration

## Q1 options
none

## Where parity gets the mockup file
- **Hold bind (`chosen_variant_path`) over B's derive (`bundle_path` + `manifest.variant`).** Beyond A's finding that `manifest.variant` has no fixed path form, `bundle_path` is also `optional` in `.claude/skills/dev-build-astro/subroutines/phases/build-verify.md:79` (2026-12-03) and is absent from `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md:192-200` and `.claude/workspaces/global/blueprints/_template.md:125-132` (2026-12-03). Referencing `${bundle_path}` in `verification-gates.json` therefore hits the exact same `GATE_INPUT_UNBOUND` / `gate-input-sources.test.ts:111-155` requirement as `${chosen_variant_path}` while adding an uncontracted join. Binding `chosen_variant_path` directly reuses the path the product blueprints already carry on `development-page-assembly` (e.g. `local-business-website.md:217`, `advertising-landing-page.md:178`).

## Evidence
none

## Pitfalls and what removes each
- **Line 27 (mini-blueprint omits `chosen_variant_path`):** Minor precision fix — promoting `chosen_variant_path` to `required` on `phases/build-verify.md` makes admission fail loud (`Missing required input: chosen_variant_path`, `.claude/hooks/tests/gate-input-sources.test.ts:560-615`, 2026-12-03) before the runner even starts. To avoid breaking mini-blueprint walks, the parity leaf should also confirm that `admin-mini-blueprint` inherits `chosen_variant_path` from the parent blueprint's `development-build-verify` phase.

## Open questions raised
- **Line 37 (splitting port and registration into separate leaves):** Disagree. Splitting doubles leaf churn across the same files (`verify-variant-parity.ts`, `post-build-gate.md`, `verification-gates.json`, `one-gate-path.test.ts`), and `#810`'s walk diff cannot land byte-true anyway because `main` added `headers-cache-region` and `csp/discovery.ts`. Keep port + registration in one leaf per gate, as `truthful-gates/slots/leaves/{parity-mockup-scope,csp-embed-notes}/brief.md:5` already structure them.
- **Line 38 (`whole-skill-default.md` hand-run gate commands):** Checked on `main` `7277b65be1` (2026-12-03): `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` has zero references to `verify-variant-parity` or `verify-csp-freshness` (only `--embed` on `write-policy`/`build-entry`).
