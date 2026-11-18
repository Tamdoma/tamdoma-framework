# Sub-brief U3 — delete eyebrow fixtures, trim purity runner

## 1. Goal

Plan D6 deleted-test batch + the purity runner's dead component-materialization path: the hero-H1 eyebrow check is removed (U1/U2 land it); its fixtures die as one batch and the runner drops the code that only they consumed. Leaf `section-field-authority`, repo `framework`.

## 2. Numbered acceptance criteria

1. Delete these ten directories under `.claude/skills/dev-build-astro/test/section-content-purity/`: `fail-custom-hero-eyebrow-prefix`, `fail-custom-hero-eyebrow-carrier-impure`, `fail-custom-hero-custom-title-impure`, `fail-template-hero-eyebrow-prefix`, `pass-custom-hero-eyebrow-carries-h1`, `pass-custom-hero-eyebrow-h1-pure-display`, `pass-custom-hero-unshown-heading-skipped`, `pass-custom-hero-bare-with-label`, `pass-custom-hero-exact-equality`, `pass-custom-hero-category-label`. All were proxies for the deleted `HERO_H1_EYEBROW_DUPLICATION` check.
2. In `.claude/skills/dev-build-astro/scripts/verify-section-content-purity-fixtures.js` remove the component-materialization block (`let componentLibraryPath = null; … if (typeof fixture.component === 'string') { … copyFileSync … }` in `materializeFixture`, its `componentLibraryPath` in the returned object, and the `--component-library-path`/`--component-root` args in `runVerifier`). No surviving fixture uses a top-level `component` key.
3. Do not delete `pass-custom-hero-eyebrow-prefix` under `test/section-required-fields/` — it is the kept criterion-3 pass case (created in the test commit).
4. After your change `bun run test:section-content-purity` passes with the remaining six fixtures (`fail-custom-disclaimer-in-items`, `fail-custom-fully-parenthesized`, `fail-custom-phrase-non-parenthetical`, `fail-template-disclaimer-in-items`, `pass-custom-disclaimer-field`, `pass-custom-phone-parenthetical`), and `bun run test:section-required-fields` behavior is untouched.

## 3. Read-first list

- `.claude/skills/dev-build-astro/test/section-content-purity/` — the ten deletion dirs and six survivors.
- `.claude/skills/dev-build-astro/scripts/verify-section-content-purity-fixtures.js` — whole file (~130 lines).
- `.claude/skills/dev-build-astro/test/section-required-fields/pass-custom-hero-eyebrow-prefix/fixture.json` — do not touch.
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

Owns: `test/section-content-purity/` deletions and `scripts/verify-section-content-purity-fixtures.js`. Siblings own `section-contract.js` (U1: check deleted, `componentSource` param removed) and `verify-composition-coverage.js` (U2: `--component-root` arg removed). Your runner change is consistent with both landings; if you run the suite before U2 lands, the extra CLI args you remove are currently still accepted, so either order is safe. No shared test resource.

## 5. Do-not, reasons and exceptions

- Do not delete any fixture outside the ten named dirs — disclaimer purity fixtures are kept checks.
- Do not edit `verify-composition-coverage.js`, `section-contract.js`, or the required-fields runner/fixtures.
- Do not add replacements — the deleted checks' coverage is intentional (locked design V2 P7); the record lives in plan.md's deleted-test batch.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.

## 6. Ordered steps

1. `git rm -r` the ten fixture dirs.
2. Remove the runner's component-materialization block and its CLI args; keep everything else byte-identical.
3. Run the command below; all six survivors must behave per `expectStatus`/`expectIncludes`.
4. Commit.

Advisory size: 11 paths, under 8 turns.

## 7. Commands

`node .claude/skills/dev-build-astro/scripts/verify-section-content-purity-fixtures.js` — expected green (6 fixtures). If it reds on a hero fixture you missed, that is a scope signal, not a code bug: recheck the deletion list.

## 8. Done-when, evidence and report

Ten dirs gone, runner trimmed, suite green; committed with a `Test-Change:` trailer naming `verify-section-content-purity-fixtures.js` (source: locked design V2 P7 removes the eyebrow check; its fixtures and only its fixtures die).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
