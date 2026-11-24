# Leaf Review — Slot C (Defects Only)

Reviewed all draft files under `scratchpad/leaves/satellite-design-fit` against `forks/header-fit-at-save.md` `## Taken`, `forks/photo-as-supplied.md` `## Taken`, HEAD, and `shapes.md`.

## 1. `header-fit-at-save/state.yaml`: `sources` auto-closes `#863`, contradicting `Taken` `4c`
- **Where:** `header-fit/header-fit-at-save/state.yaml` (`sources: ["Tamdoma/tamdoma-framework#863"]`).
- **Evidence:** `forks/header-fit-at-save.md` `## Taken` `4c` cuts site 4's mid-word brand break to Off route and explicitly states: `"and #863 stays open for that part"`. Under `shapes.md` § Leaf files, a partial match stays open and is withheld from `sources`.
- **Consequence:** Completing this leaf closes `#863` on GitHub while site 4's part remains unaddressed.
- **Fix:** Set `sources: []` in `header-fit-at-save/state.yaml` (keeping `#863` in `INTAKE.md` and `Why`), or file a separate seed for site 4 and amend `4c`.

## 2. `header-fit-at-save`: `check-site-design.ts` runs `pinnedRendererViolations` first, not last
- **Where:** `header-fit/header-fit-at-save/brief.md` `## What` (`"The measure runs last, only when every other rule passed, before the scratch delete"`) and `design.md` `## Leaf architecture`.
- **Evidence:** On HEAD, `.claude/skills/_shared/scripts/check-site-design.ts` invokes `pinnedRendererViolations(siteRoot)` *before* `validateSitePackage`, `checkPackageConstraint`, `checkPackageRender`, `checkPackagePinning`, and `checkPackagePagesRender`, and `check-site-design.test.ts` asserts pin-resolution refusals print on malformed upgrade/build records. Measuring "inside `pinnedRendererViolations` before the scratch delete" without refactoring the call order either runs Chromium on statically invalid packages or alters pin-violation ordering.
- **Consequence:** Implementer hits a contradiction between `brief.md` ("runs last") and `pinnedRendererViolations`'s current position.
- **Fix:** Name this precondition in `design.md` `## Leaf architecture` as `Open for the plan:` (either return a scratch handle cleaned up in `check-site-design.ts`'s `finally` so measurement runs after all other rules pass, or move the prepare call after static/render checks while preserving the pin-resolution refusal tests).

## 3. `header-fit-at-save`: missing `verify-rendered-review.ts` width-loop consumer and `#863` count typo
- **Where:** `header-fit/header-fit-at-save/design.md` `## Leaf architecture` (`verify-rendered-review.ts (imports the judge)`) and `brief.md` `## Why` (`"7 of 15 sites"`).
- **Evidence:**
  1. `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` (`requireMeasuredJudged`) hardcodes `for (const width of [360, 390])`. DC3 requires `"the header widths have one definition imported by capture, review and save"`, so `verify-rendered-review.ts` must import the phone-width list too, not only `measuredStateFailures`.
  2. `INTAKE.md` `#863` and `forks/header-fit-at-save.md` report `"7 of 10"`, not `"7 of 15"`.
- **Consequence:** Leaving `[360, 390]` hardcoded in `requireMeasuredJudged` fails DC3.
- **Fix:** List `requireMeasuredJudged`'s width import in `design.md` `## Leaf architecture`, and correct `"7 of 15"` to `"7 of 10"` in `brief.md`.

## 4. Missing `## Held disagreements` in both `design.md` files
- **Where:** `header-fit/header-fit-at-save/design.md` and `photo-as-supplied/photos-render-as-supplied/design.md`.
- **Evidence:** Both `## Taken` sections record `Standing consultant dissent:` (`header-fit-at-save`: C on 4 and 3 proof shape; `photo-as-supplied`: C on 2a `.site-logo` carve-out), and `shapes.md` § Leaf files requires a `## Held disagreements` section opening `"not a decision, the decision stands"` for each unanswered dissent.
- **Consequence:** Audit mismatch against `shapes.md`.
- **Fix:** Add `## Held disagreements` to both `design.md` files.

## 5. `photos-render-as-supplied`: omitted `backdrop-filter: none` in DC3, unverified `Proof: the diff` in DC6, and CSS parse precondition
- **Where:** `photo-as-supplied/photos-render-as-supplied/brief.md` DC3, DC6; `design.md` `## Leaf architecture`.
- **Evidence:**
  1. DC3 omits `backdrop-filter: none`, though `What` and `Taken` `2a` explicitly allow it.
  2. DC6 proves `--network` exclusion by `"the diff"` rather than an own test showing `gateNetworkText` / `--network` ignores `filter: grayscale(1)` on an existing package.
  3. `check-site-design.test.ts` asserts an unparseable stylesheet refuses `SITE_PACKAGE_CSS_CONTENT` before pinning; sharing one PostCSS parse between `checkPackageCssContent` and `SITE_PACKAGE_PHOTO_PIXELS` needs an `Open for the plan:` note confirming parse errors emit `SITE_PACKAGE_CSS_CONTENT` without breaking that test.
- **Fix:** Add `backdrop-filter: none` to DC3, upgrade DC6 to an own test on `--network` / `gateNetworkText`, and add the parse-error note in `design.md`.

## 6. Non-observable "Unproven, stated" lines inside `## Done-criteria` (both leaves)
- **Where:** `header-fit-at-save/brief.md` DC7; `photos-render-as-supplied/brief.md` DC8.
- **Evidence:** `shapes.md` § Leaf files defines `## Done-criteria` items as observable results with proofs; `"Unproven, stated"` carries no proof and belongs in `design.md` `## Standing design` / `## Leaf architecture`.
- **Fix:** Move DC7 and DC8 out of `## Done-criteria` into each `design.md`.
