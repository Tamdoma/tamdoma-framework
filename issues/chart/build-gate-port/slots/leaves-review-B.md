# Leaf review, slot B: build-gate-port

Main 7277b65be1, read 2026-12-03. Evidence is my own reading of main unless marked. Paths under `.claude/` are shortened: `DBA` = `.claude/skills/dev-build-astro`, `HT` = `.claude/hooks/tests`.

## parity-mockup-scope

1. The `default` route loses parity and the draft does not say so.
   - Evidence: `DBA/SKILL.md:302` puts `phases/post-build-gate` on the default route, and `:311` on build-verify. The gate is registered on build-verify only. The design's Exclusions name only page-assembly-finalize.
   - Fix: name the default route in Exclusions as a stated cut, with the reason (`chosen_variant_path` is optional there, `DBA/SKILL.md:26`, so the gate would fail unbound).

2. Done-criterion 5 names four test files.
   - Evidence: brief criterion 5. Your brief asks me to flag a criterion that names a test file.
   - Fix: "`post-build-gate.md` holds no parity command, and the gate-binding and one-gate-path suites pass."

3. Done-criterion 3 rests on something unproven: a real browser run inside the gate tests.
   - Evidence: `HT/gate-route-binding-live-list.test.ts:130-143` checks launches by script name, not by running the script. The parity self-test took 118 s at charting (`forks/gate-registration.md` Charting proofs). No hooks test launches Chromium through the runner today that I found.
   - Fix: split the criterion. Binding and launch on build-verify are proven in the gate tests with the launch seam they already use. Pass, no-op and fail-with-report-folder are proven by the script's own self-test, through the new CLI.

4. `chosen_variant_path` becomes required, but the landing-page lane and Direct mode are not shown to have a file to bind.
   - Evidence: `advertising-landing-page.md` development-build-verify binds only `forms_path`, `analytics_config_path`, `gtm_container` (lines 188-200 region). `DBA/SKILL.md` gives that blueprint one required variant input, `offer_slug`. `DBA/subroutines/phases/build-verify.md:39` lists `chosen_variant_path` as optional today, described at `SKILL.md:28` as "page-assembly fidelity authority".
   - Fix: the plan lists every dispatcher of route build-verify and the exact file each binds. For the offer lane, either prove `final.html` is the mockup the offer page was built from, or keep the lane out of the gate's reach and say so. Add the Direct mode case to the design: a build-verify handoff with no mockup now fails on the required input before the no-op can run.

5. A surface is missing: `DBA/SKILL.md`.
   - Evidence: `SKILL.md:26-28` declares `chosen_variant_path` as optional with a page-assembly-only description. The runner fails a placeholder that is "undeclared" or "untyped" (`.claude/hooks/infrastructure/verification-gates.ts:264-268`).
   - Fix: add `SKILL.md` to Owned, at least for the description. The plan checks whether a route-level `required` in `build-verify.md` is enough for the binder, or whether `SKILL.md` must change too.

6. "Byte for byte" is not possible for two of the named files.
   - Evidence: the stash base of `contracts.md` and `component-construction.md` differs from main (102 and 11 diff lines, Haiku audit 2026-12-03). The charting proof applied hunks, which is what works.
   - Fix: say "the walk's hunks apply unchanged" for those two, and "byte for byte" for `verify-variant-parity.ts` and the fixtures.

7. The fixture move can collide with one fixture's own paths.
   - Evidence: `DBA/test/variant-parity-fixtures/relative-asset-url/manifest.json` has `rebased_urls` pointing at `_variant-code/assets/photo.svg`, and the fixture keeps `assets/` at its root. The brief moves `manifest.json` into `_variant-code/` "with contents unchanged".
   - Fix: the plan checks this fixture first. If the script ever resolves a path against the manifest's folder, the move changes behaviour. Today it reads only the two files (`verify-variant-parity.ts:211-212`), so this is likely safe. State it.

8. The report folder lands inside the site project with no stated owner.
   - Evidence: `--out ${project_path}/.variant-parity` receives `parity-report.json`, `parity.log` and one Playwright trace per context (`verify-variant-parity.ts:24-25`) on every build-verify. I found no ignore rule for gate output under `DBA/kit`.
   - Fix: the plan says whether a walk's phase commit picks this folder up, and adds the ignore line where the site's ignore file is made if it does. I did not trace the commit path, so this is a question, not a proven defect.

9. Open-for-the-plan item on `_template.md` is a binding decision with no home.
   - Evidence: `global/blueprints/_template.md` build-verify has no `inputs:` at all (lines 14-17 of the phases block), yet the gate-registration pick says "bound in every blueprint that dispatches it".
   - Fix: decide it in the design. Either the template gains the input, or the pick's wording is corrected to exclude the template, matching whatever `HT/gate-input-sources.test.ts` "every shipped gate placeholder has a binding source" already accepts for the other required inputs.

## csp-embed-notes

1. Two checklists will claim a check that no longer runs on their route.
   - Evidence: `DBA/subroutines/phases/post-build-gate.md:238` and `whole-skill-default.md:1224` hold a "`csp-freshness` found the `csp` block…" line. The gate runs on build-verify only. post-build-gate also serves default and page-assembly-finalize (`DBA/SKILL.md:302,311`, `:474`).
   - Fix: add both lines to the owned edits. Remove the claim where the gate does not run, and name the default route in Exclusions as a stated cut, as for parity.

2. `build-entry.ts` has no way to reject a flag today, so criterion 2 needs new code the draft does not name.
   - Evidence: `DBA/scripts/build-entry.ts:84-95` stores any `--flag value` in `singles`, and `:96-113` reads only known keys. After the `--embed` branch goes, `--embed x` is accepted and ignored: the silent form of #810.
   - Fix: the brief says how `build-entry.ts` rejects it. Simplest: reject every key it does not know, which also closes the same hole for a mistyped `--analytics`. State that as in or out of scope.

3. The gate tests are missing from Owned.
   - Evidence: `HT/gate-route-binding-live-list.test.ts:130-143` compares the launched set per route with `enabledScripts(route)` and has a build-verify-only assertion. `HT/gate-input-sources.test.ts:451` checks every shipped placeholder. The design owns only the replay test and one-gate-path.
   - Fix: add both files to Owned, or state that they pass unchanged and why.

4. `post-build-gate.md` still shows a hand-run build-entry command with optional flags.
   - Evidence: `post-build-gate.md:190-200` (the block ending "repeat --embed once per provider-embed note"). The brief removes `--embed` from callers but does not say what this block becomes.
   - Fix: the block loses `--embed` and its comment. Keep the note that the freshness gate now fails a build entry run that left out `--analytics` or `--forms`.

5. Criterion 4 has an unstated precondition.
   - Evidence: `CSP_STALE` appears only if the left-out input would have added a contribution. An analytics config with no provider adds none.
   - Fix: the criterion says "a forms or analytics input that contributes at least one source".

6. No step writes an embed note today, so the `setup.md` rule may sit in the wrong file.
   - Evidence: grep of `.claude/skills` for `csp-embed` and "embed note" finds only `setup.md:88`, `build-verify.md:165`, `post-build-gate.md:200` and `csp-security-guide.md:60`. None is a writer step.
   - Fix: the draft lists this as open for the plan. Make it a done-criterion instead: the step that adds a provider embed names the file pattern. Otherwise discovery has nothing to find on a new site and the fix helps only Buffalo.

## tailwind-v4-guide

1. The design repeats a claim the live site contradicts.
   - Evidence: the earlier correction says each role and surface class is its own `@utility` rule "as Buffalo's `app.css`". Buffalo moved only the five `text-role-*` classes. `.bg-surface-*` stay in `@layer utilities` (consumer HEAD `website/src/styles/app.css:171-179`, Haiku audit 2026-12-03, and the merged map agreed).
   - Fix: add one line under the quote: surface classes move by this chart's choice, not by the walk.

2. Criterion 1 proves the role classes only, while the brief also moves the surface classes.
   - Evidence: `DBA/libraries/tailwind-integration.md:75-82` shows a surface class holding six declarations, five of them custom properties. The charting proof compiled role classes.
   - Fix: criterion 1 also requires a rule for `bg-surface-base` in the output.

3. The typography pin has no stated place in `pattern-package.json`.
   - Evidence: `DBA/kit/pattern-package.json` has only `dependencies` and `devDependencies`, and no typography entry. The guide says to install the plugin only "when component-map prose classes use `prose`" (`tailwind-integration.md:124`, reference `:242`).
   - Fix: decide in the design. Either the plugin joins `dependencies` and both "install when" lines become "register when", or the pinned version is written into the guide's install line and `pattern-package.json` is left alone.

4. None on the checker. I checked that `@utility` at top level does not trip the unlayered-selector check: unknown at-rules are treated as transparent and hold no selector (`DBA/scripts/lib/architecture/css-checks.js:137-141`).

## Collisions between the three

1. `HT/one-gate-path.test.ts` criterion 6. Each of the two gate leaves "drops its assertion". After the first lands, the test title ("keeps the variant parity and CSP freshness steps", `:117-123`) is false. After the second, the test is empty.
   - Fix: both briefs say the same thing: remove your assertion, fix the title, and delete the test when no assertion is left.

2. `DBA/verification-gates.json`, `post-build-gate.md`, `build-verify.md` and the replay test's `deferred` set (`HT/gate-route-binding-replay.test.ts:136`) are edited by both gate leaves. These are text merges and the queue handles them. One real effect: `gate-route-binding-live-list.test.ts` compares the full launched set, so the second leaf to land must rerun it on the merged registry.

3. tailwind-v4-guide collides with nothing. It shares `package.json` and `bun.lock` with no other leaf here.
