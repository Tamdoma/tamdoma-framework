# Rebuttal B

## R1. Narrow the untouched-config promise to failed conversion, not every failed launch

`forks-map-A.md:22` says moving the write to prep means “a halted convert or launch leaves the static config untouched.” Prep writes the complete config at `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:2222`. A later receipt refusal, build failure, claim failure or import failure cannot leave that config untouched. Today prep even runs before receipt validation (`.claude/skills/dev-build-emdash/scripts/launch-core.ts:608-619`).

Exact fix: retain the narrower promise in `forks-merged.md:31`: preflight and a failed conversion leave deploy.yaml byte-identical. Once successful conversion reaches prep, the config transition is allowed. Do not add config rollback for arbitrary launch failures to this local leaf.

For that narrow promise, my map's possible launch-inputs dependency is unnecessary. The normal conversion route stops on the first failed step (`.claude/skills/dev-build-emdash/subroutines/convert.md:40`, `:150`). Nothing requires the early runtime write: write-profile reads account/canonical host (`scripts/write-profile.ts:262-274`), the fit reader checks uploads (`scripts/lib/convert-fit.ts:620-630`), and the sitemap gate explicitly supplies `--runtime emdash` (`verification-gates.json:188-195`, all under dev-build-emdash). Launch accepts absent/static runtime (`scripts/launch-core.ts:120`), resolves the EmDash account through account_label (`dev-cf-workers-deploy/scripts/libraries/emdash-profile.ts:141-155`), and explicitly supplies EmDash in the prep handoff (`launch-core.ts:599`). The verified-import/runtime guard is in preflight before its current write (`:153-170`), so moving that write does not invalidate the guard.

Keep coordination with launch-inputs, whose owned order is prep and receipt checks before Access (`issues/open/emdash-launch/launch-inputs/launch-inputs/brief.md:5`). If the new leaf instead promises that an invalid receipt or missing package also leaves config unchanged, it must explicitly own validation-before-prep ordering and reconcile that with launch-inputs. That stronger promise is not needed to fix consequence 5.

## R2. Prep does not currently turn review mode off

`forks-merged.md:31` assigns the whole transition to launch prep. That needs a real change in prep, not just removal of preflight's assignment. Prep builds the EmDash runtime from the handoff (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:439`, `:487`) but copies `preserved.review` unchanged (`:497`). With the early write removed, an existing `review.mode: on` survives. Launch's prep handoff carries no replacement review mode (`.claude/skills/dev-build-emdash/scripts/launch-core.ts:580-605`).

Exact fix: include the EmDash branch of prep's config construction in preflight-transition's owned surfaces. In the same schema-validated write that installs the EmDash block, set an existing review block's mode to off, preserve its other fields, and keep an absent review block absent. Leave static prep behavior unchanged. Prove this through real prep with review on, off and absent. Launch-inputs only owns the build helper/caller in deploy-core (`issues/open/emdash-launch/launch-inputs/launch-inputs/design.md:31`), so this does not require taking over its implementation.

## R3. The held candidate dependency list omits new-D1 location support

`forks-merged.md:14` gives the candidate its own D1, but `:36` lists only fresh-bringup and launch-recovery as held dependencies. The binding location decision requires a recorded location before any new D1 creation, including restore drills, and carries it through launch prep (`issues/chart/emdash-launch/forks/database-location.md:19-22`). Candidate acceptance also reuses the extension's restore drill (`.claude/extensions/emdash-cms/extension.yaml:31-34`).

Exact fix: add d1-location to the held adoption-candidate dependencies and carry its location input into the candidate/drill proof scope. Its P5 grant/proof remains separate from the domain-move grant. This does not block the local preflight-transition leaf.
