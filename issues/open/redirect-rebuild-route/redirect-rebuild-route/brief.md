# Brief: redirect-rebuild-route

## What

`dev-build-astro` gains a `rebuild` route that runs the project build only, with no verification-gate bindings. The `redirect-continuity` extension's `redirect-rebuild` phase uses it with `project_path` as its only input. `build-verify` keeps its required inputs. The three `EXCLUDED_WALK_GAPS` rows for `technical-seo-fix | redirect-rebuild` and their test pins are deleted.

## Why

Seed #676. `redirect-rebuild` dispatches route `build-verify`, which requires component library, composition maps and other design-chain inputs that `technical-seo-fix` never produces, and binds 18 gates. A redirect-only rebuild on an existing site cannot finish. The producer-consumer check reports `PRODUCER_PHASE_MISSING` for that phase, muted by `EXCLUDED_WALK_GAPS`.

## Done-criteria

1. `technical-seo-fix` with `redirect-continuity` selected dispatches `redirect-rebuild` to `dev-build-astro` route `rebuild` with only `project_path`, and the producer-consumer bindings check reports no missing producer for that phase with no exclusion row (#676).
2. The `rebuild` route runs the project build and records its result, and no `dev-build-astro` verification gate is bound to it.
3. The website blueprints' `redirect-rebuild` phase, which comes from the same extension, also resolves to `rebuild`, and their `development-build-verify` phase still resolves to `build-verify` with its required inputs.
4. The skill shape scanner and the contract verifier accept `dev-build-astro` with the new route, and `dev-build-astro/SKILL.md` stays within the scanner's 500-line limit. (B,C,E)
