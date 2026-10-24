# Blind fork notes: override-guard, slot B

## 1. Pick, reason and cost

D1. Pick **a**. Check the selected destination's `.migrating` marker first for every destination. Keep the existing destination-exists behavior. Scan legacy profile/render entries only when the resolved destination equals the default `~/.blepsis/runtime`, including an explicit override that resolves there. A separate missing destination can start independently of legacy state.

This fixes fresh override callers at the shared guard while preserving migration protection for the default runtime. It follows destination identity rather than the spelling or presence of an environment variable.

Cost: deliberately narrow the operator's 2026-10-04 lock, which previously foreclosed override bypass. A custom destination may start an empty profile while the legacy profile remains. That is consistent with choosing a separate runtime, but the revised contract must say so. Update the guard, its tests, and the existing README/SKILL runtime paragraphs in blepsis. `runMigrate` still moves the fixed legacy source into the selected destination and needs no behavior change.

D2. No framework-side change is needed for this issue. Pre-creating `bc-sp` would hide the defect in one caller. Also, `spine.test.ts` actually chooses a fixed short temp path with `??=`, not a unique directory per run. Changing its isolation or naming is separate scope.

## 2. Rejected options

O1. Reject **b**. Environment-variable presence is not destination identity. An explicit override equal to the default, or an empty/whitespace value that resolves to the default, must not disable its protection. Otherwise equivalent runtime selections behave differently.

O2. Reject **c**. The new evidence concerns independent runtime destinations. It does not establish that default-runtime migration protection should disappear. Removing the scan also allows an implicit first launch to abandon a legacy profile without the existing migration prompt.

O3. Reject **d**. Creating the spine directory works only because the guard already trusts existing destinations. It leaves every other caller with a missing custom destination exposed and does not implement the intake's expected behavior.

## 3. Evidence

All evidence inspected on **2026-10-19**. No peer notes or fork Findings were read.

F1. **operator**: chart `INTAKE.md`, including #299 and the supplied prior locks. The report ties a fresh override to an overnight verification block and requests independence from unused legacy state. The prior default-protection decision remains relevant, but option a revises its application to custom destinations. The intake's failure account is reported evidence, not a fresh full-spine reproduction by B.

F2. **better-than-training**: blepsis checkout **bab86d5**, `scripts/cdp-core.mjs`, `resolveRuntimeDir`, `assertRuntimeSettled`, and `ensureRuntimeDir`. Overrides are trimmed and resolved. The guard checks `<dest>.migrating`, returns for an existing destination, then scans the fixed legacy path without distinguishing default from custom destinations. `ensureRuntimeDir` guards before creating the selected directory.

F3. **better-than-training**: `scripts/migrate.mjs`, `runMigrate`. Migration uses `resolveLegacyRuntimeDir()` as source and `resolveRuntimeDir()` as destination. It independently checks quietness and destination conflicts, stages moves under `<dest>.migrating`, then renames that directory. Therefore a custom destination's migration marker must remain effective even when its legacy scan is skipped.

F4. **better-than-training**: `tests/unit/legacy-guard.test.mjs` and `tests/integration/migrate.guard.test.mjs`. Ran both through the repository's isolated test preload: **24 passed, 0 failed**. These confirm today's contract, not the proposed fix. Crucially, the unit fixture sets a custom destination even for cases intended to prove legacy refusal. The integration guard matrix uses the default destination, while its fresh-override success cases contain only residue or an already-migrated source. Neither proves fresh-custom independence with legacy blockers still present.

F5. **better-than-training**: blepsis `README.md` and `SKILL.md` currently describe legacy refusal for any missing runtime. Framework `.claude/skills/dev-build-emdash/test/spine.test.ts` sets the short override before spawning the spine and does not pre-create it. Its scratch directory setup does not create the selected runtime directory.

## 4. Pitfalls, remedies and required leaf proof

R1. Accidentally bypassing default protection through an explicit override. Compare resolved destinations using the existing resolver's path semantics. Unit cases must cover unset, empty and whitespace overrides, explicit default, and a normalized equivalent path. Keep the existing profile directory/file/dangling-symlink, render entry, sorted error context, residue-only, absent-legacy, and existing-destination cases under a default-destination fixture.

R2. Bypassing interrupted migration. Keep `.migrating` refusal before both the existing-destination return and the custom-destination return. Test default and custom destinations, each absent and existing, with a marker present. Include legacy blockers to prove `migration-unfinished` wins. Assert the guard creates nothing.

R3. Tests passing because setup already created the custom directory. Unit tests must start with a missing custom destination and legacy profile/render blockers still present. Prove `assertRuntimeSettled` leaves it absent, then `ensureRuntimeDir` creates only the selected destination and leaves legacy contents unchanged. A legacy path that is a plain file should still raise `ENOTDIR` for the default destination and be irrelevant to a separate destination.

R4. A helper-only fix missing command paths. Add real-CLI integration cases with isolated HOME and a fresh custom destination per command for `launch`, `render_html`, and `--port`. Keep legacy profile and render blockers present. Assert specific deterministic downstream errors, following the existing no-browser/closed-port pattern, rather than merely asserting a different error code. Retain default-destination refusal cases, add explicit-default refusal, and prove custom `.migrating` refusal before downstream work. Snapshot legacy state to prove it was neither migrated nor changed.

R5. Weakening explicit migration into a custom destination. Integration proof must cover successful custom migration preserving profile bytes and leaving residue, plus a failed final rename retaining bytes under the custom `.migrating` path and blocking subsequent runtime use. Reuse the existing migration harness and failure injection. No real `~/.tamdoma` or `~/.blepsis` access is needed.

Required verification is the focused unit and CLI integration matrix above, then blepsis `npm test` and `npm run typecheck`. A live Chrome session or full framework spine is not needed to establish this guard contract. The current 24 passing tests are baseline evidence only. Do not change framework setup to make the regression pass.

## 5. Additional question

Q2. No additional operator choice is needed beyond Q1. The final decision should explicitly record that option a narrows the October 4 override-bypass lock while retaining the fixed legacy migration source and destination-specific `.migrating` protection.
