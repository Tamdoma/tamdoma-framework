# Plan: status-page-obligations (slot A, plan.synthesis)

Source of truth: design.md pick 2 (contracts.md), locks on `outputs_written` scope. No credentials, grants or paid/live operations are needed; `env_names: []` and `akrogon status` prints no `Missing:` lines. This is a serial-solo run (see Waves: every wave holds one unit).

## Decisions

- **D1 — Drop three `outputs_written` paths.** Remove `src/pages/thank-you.astro`, `src/pages/form-error.astro` and `src/data/pages/` from `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` frontmatter, keeping `404.astro`, `robots.txt`, `.indexability-intent.json`, `StatusPanel.astro`, `.page-bindings.json`, `page-map-writer.cjs`. Body prose, Step 8 text and the validation checklist stay unchanged: the obligations drop, the work does not (per #454 the form-bearing check moves to the gate).
- **D2 — Finding code `FORM_TARGET_NOT_BUILT`.** New finding in `scripts/verify-form-declarations.js`: `FORM_TARGET_NOT_BUILT:<route>:<action>:<target>` — one line per (rendered form route, form action, control-field value) where the target's path is not a built route. `<route>` names where the form renders, `<action>` identifies the form, `<target>` is the verbatim attribute value. Satisfies "naming route, form and target".
- **D3 — Comparison rule.** For each rendered Formspark form (the existing `renderedForms` set, i.e. action matches `submit-form.com` or the deferred `formspark` marker), read `input` elements with `name="_redirect"` and `name="_error"` (absent attributes are not checked). For each value:
  - Absolute URL (`scheme://...`): parse with `new URL`. When `dist/.build-origin.json` carries a string `site` that parses as a URL, compare origins — equal origin means compare its pathname; a different origin is not compared (not a finding). When `site` is absent or unparseable, the build's own origin cannot be established, so an absolute target is not compared (not a finding).
  - Relative value (no scheme, e.g. `/thank-you/?form=k`): treat as same-origin, compare its path part directly.
  - Unparseable value (neither absolute URL nor `/`-rooted path, e.g. `mailto:`-shaped garbage or `foo bar`): not compared — a target whose path cannot be established cannot be judged "not built". Recorded limitation: an unparseable `_redirect` ships unflagged; the wire contract emits absolute URLs, and href-gate's closure owns malformed-link findings.
  - Path normalization: when the record carries a non-empty `base` (`/docs/` style) and the target pathname starts with it, strip it before comparing (a deployed URL's path carries the base; `routeForFile` paths do not). Trailing-slash and `/index.html`-ish variants resolve through `routeKey`, identical to `FORM_ROUTE_NOT_BUILT`'s route semantics. Query and fragment never participate — `?form=` is per-form data.
- **D4 — Where the code lives.** Extend `verify(formsPath, distRoot)` in `verify-form-declarations.js`: capture `_redirect`/`_error` in `renderedForms` (per form, via `querySelectorAll('input[name]')` inside each `form` element), read the `.build-origin.json` record once in `verify` (existing `readJson`-style pattern via `path.join(distRoot, '.build-origin.json')`), and append the target check to the `findings` spread. Same process and state as the other findings; `routeKey`/`builtRoutes` are reused, no new helpers outside the file except a small `routePathForTarget` pure function in the same script. The `--self-test` table gains a `target-not-built` case and a foreign-origin pass so the script's own fixtures mirror the gate fixture table.
- **D5 — Fixtures.** `forms-declaration.test.ts` `builtProject` gains an optional origin-record override so `.build-origin.json` can carry `site`/`base`; default fixtures get `site: 'https://example.com'` so absolute target URLs are in scope. New gate cases extend `GATE_CASES` (CLI-level, per the suite's no-`--self-test`-in-spawns guard). `deliverable-verification.test.ts` gains a `page-assembly-finalize` block using the existing `routeHandoff` + `writeTempFile` helpers with `output_path` bound to a temp project dir under `TEMP_ROOT` — exactly how the `page-assembly-prep` form-keys test works.
- **D6 — Doc updates.** `verification-gates.json` `form-declarations` description and `post-build-gate.md` line ~141's gate enumeration gain the new finding (same text the `FORM_*` list already uses). The `forms-declaration.test.ts` header comment names the added cases. No other doc mentions the dropped paths or the finding list.
- **D7 — Other `outputs_written` readers need no change** (design "Open for the plan"): readers are `collectRouteObligations`/`collectObligations` (check 4; paths become obligations — the point of the leaf), `validate-handoff-schema` output-parity (generic; non-.spec obligations must sit under `deliverable_dir` — dropping three paths only shrinks the uncovered set), `contracts-verify.ts` `validateSubroutineOutputsWrittenShape` (shape only), and `validate-write-lane-reachability.ts` `collectSubroutineProbes` (materializes every literal path into a dummy-segment probe — removing a line removes a probe, nothing asserts a count). No test outside this leaf's two suites pins `page-assembly-finalize`'s `outputs_written` entries (grepped: `thank-you.astro`/`form-error.astro`/`src/data/pages` appear only in page-map/composition fixtures that never read the frontmatter).
- **D8 — Offer-bound case construction.** The `page-assembly-finalize` obligations are unconditional in inputs beyond `[output_path]`; `offer_slug` is an input, not a template key. The offer-bound fixture is the same six obligations written under `output_path` with `offer_slug` bound and page data only under `src/offers/<slug>/data/` — `src/data/pages/` absent by construction proves the drop is what makes the shape pass.

## Read-first paths

- `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` (frontmatter `outputs_written`, Step 8, checklist)
- `.claude/skills/dev-build-astro/scripts/verify-form-declarations.js` (`renderedForms`, `builtRoutes`, `verify`, `selfTest`, arg handling)
- `.claude/skills/dev-build-astro/scripts/lib/dist-dir.js` (`assertDistRoot`, `.build-origin.json` contract)
- `.claude/skills/dev-build-astro/kit/pattern-build-origin.cjs` (record fields: `site`, `base`, `build_id`, `routes`)
- `.claude/skills/dev-build-astro/test/forms-declaration/forms-declaration.test.ts` (`GATE_CASES`, `builtProject`, `runGate`, `fixtureForms`)
- `.claude/hooks/infrastructure/deliverable-verification.ts` (check 4, `collectRouteObligations`)
- `.claude/hooks/tests/deliverable-verification.test.ts` (`routeHandoff`, `writeTempFile`, `writeFactsLog`, page-assembly-prep precedent at L351)
- `.claude/skills/dev-build-astro/SKILL.md` `routes:` (`page-assembly-finalize` route entries)
- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` (gate enumeration line ~141)
- `.claude/skills/dev-build-astro/verification-gates.json` (`form-declarations` entry ~L276)
- `learnings/LESSONS.md` — read; no lesson governs this mechanism (the write-lane and obligation lessons concern other producers).
- `grounding.index` — empty at repo root; grounding done via the files above (gap, reported not invented).

## Needed interfaces

- `runDeliverableVerification(logPath, handoff, skill)` — existing; the new tests call it exactly like the `page-assembly-prep` test.
- `verify-form-declarations.js` CLI: `node verify-form-declarations.js <project> --forms-path <yaml> --dist-root <dist>` — unchanged; findings extend.
- `.build-origin.json`: `site`, `base` strings (already written by `pattern-build-origin.cjs`; `builtProject` test helper must be able to set them).
- `node-html-parser` `parse(...).querySelectorAll('form')` → `form.querySelectorAll('input')` + `getAttribute` — same library already imported.

## Condition checks (per-criterion conditions a plan decision could break)

- C1/C2 condition: the three dropped paths must *stay* required nowhere else. D7 traces the only readers; none turns the frontmatter list into a per-path existence check beyond check 4 itself. Case: the offer-bound pass test fails while any dropped path remains in `outputs_written` (it writes no `src/data/pages/`), so the pass test doubles as the staying-dropped proof.
- C1/C2 condition: 404 and StatusPanel must stay obligations. D1 keeps them; C2's two failing tests would go green-on-pass if either line were also dropped (they assert the path is *named* in `failed`).
- C3 condition — "form site": only Formspark-rendered forms are checked. The deferred-marker `formspark` action is a real rendered form → covered; `form role=search`/other-provider forms are filtered out by the existing `FORMSPARK_ACTION` filter and never read for targets. Case: `pass` fixture keeps a non-formspark form with no findings.
- C3 condition — "built page ... is not built": the comparison must use the same route semantics as the rest of the gate (`routeKey`, `builtRoutes`) and the build's own origin, never a guessed origin. D3; cases: target-not-built (fails), correct absolute (passes), foreign origin (passes = not compared).
- C3 condition — "correct absolute URLs with a query pass": query/fragment excluded from the compared path. Case: `_redirect` value `https://example.com/thank-you/?form=site%2Fquote` with `/thank-you` built → no finding. Deliberate-break check below proves the comparison is not a whole-string match.
- C3 condition — "a target on another origin is not compared": origin equality against the record's `site`, not string-prefix. Case: `_error` on `https://cdn.other.com/form-error/` while `/form-error` is absent → no finding.
- Deliberate-break evidence (decision-level, discarded before the commit): with the gate fix landed, a temp edit replacing the pathname comparison with `target === route` (whole-string compare) must turn the correct-absolute-with-query case red; and a temp edit making foreign origins compare turns the foreign-origin case red. Both red outputs recorded below after running.

## Done-criteria → observations

- **C1** (formless + offer-bound pass check 4): boundary — `runDeliverableVerification` check 4 on route `page-assembly-finalize`. State before: `outputs_written` carries `thank-you.astro`, `form-error.astro`, `src/data/pages/` → the same fixtures fail naming those paths (red, recorded below). State after: six obligations present, dropped paths absent → `result.passed === true`, `failed === []`. Product failure caught: a formless finalize (Korvat #762) or an offer-bound landing (data under `src/offers/<slug>/data/`) wrongly requiring conditional outputs. Command: `bun test --isolate ./.claude/hooks/tests/deliverable-verification.test.ts`. Size: seconds. Rerun trigger: any change to the frontmatter list, `collectRouteObligations`, or these tests.
- **C2** (404/StatusPanel still required): boundary — same. Before: n/a (holds on main too). After: each absent file → `passed === false` and `failed[].path` names it. Failure caught: the drop overshoots and removes a real obligation. Command: same suite. Size: seconds.
- **C3** (target finding): boundary — `verify-form-declarations.js` CLI on a fixture dist. Before: no target checking exists; `_redirect` to `/nowhere` passes (red, recorded below). After: `FORM_TARGET_NOT_BUILT:<route>:<action>:<target>` per bad target, exit 1; correct absolute + query passes; foreign origin not compared. Failure caught: a form site shipping a post-submit redirect/error URL to a missing page. Command: `npm run -s test:sb-forms-declaration`. Size: seconds. Rerun trigger: changes to the script, the gate fixtures, or the emitted `_redirect`/`_error` contract.

No criterion is a model choice, a paid operation or a slow run; no restart boundaries apply. The leaf's own tests plus the two named suites are the whole proof — no `merge_checks` or whole-suite additions.

## Waves (serial-solo: every wave holds one unit)

Wave membership: U2's fixture changes share `forms-declaration.test.ts` (a shared owned path) with nothing else, but U3's edit of `verify-form-declarations.js` is the code that makes U2's red tests green, so U3 must land after U2's test commit is in place to judge red; U1 is independent in files but commits first to keep the test-before-product ordering trivially serial. All three are small and in one suite each — serial-solo per the skill rule (no wave can hold 2+ units because the only two code units depend on their own test commits and the two test units are disjoint, yielding three single-unit waves).

### Wave 1 — U1: deliverable-verification criterion tests

Owns: `.claude/hooks/tests/deliverable-verification.test.ts` (new `page-assembly-finalize` block only).
Shared test resource: none (temp dirs under `TEMP_ROOT`; `setTestSpecRoot` not needed — `[output_path]` substitutes from `inputs`, and `.spec` lanes are untouched).
Depends on: none.
Work: add a formless pass test (six obligations under a temp `output_path`), an offer-bound pass test (same six + `offer_slug` input + a marker file under `src/offers/<slug>/data/`), a missing-`404.astro` failure test, a missing-`StatusPanel.astro` failure test (each asserting `failed[].path` names the absent path).
Red at planning: the two pass tests fail naming `src/pages/thank-you.astro` etc. on the unchanged frontmatter — recorded below.
Commit: test commit on the leaf branch before any product change; this is a new block in an existing file, so the commit carries the `Test-Change` trailer.

### Wave 2 — U2: forms-declaration criterion tests

Owns: `.claude/skills/dev-build-astro/test/forms-declaration/forms-declaration.test.ts` (`builtProject` signature + new `GATE_CASES` rows + header comment).
Shared test resource: none (temp dirs; gate launched via `Bun.spawnSync` per suite convention).
Depends on: none.
Work: give `.build-origin.json` a writable `site` (default `https://example.com`); add cases — `target-not-built` (`_redirect`→`/nowhere/` → `FORM_TARGET_NOT_BUILT:/:…:https://example.com/nowhere/`; `_error`→`/form-error/` built → no second finding), `target-bad-error` (`_error`→`/oops/` → finding names it), `target-ok` (absolute URL + `?form=` query on a built `/thank-you` → pass), `target-foreign` (all targets on `https://other.example/` → pass). Existing fixtures pass a form with no control fields → zero new findings keeps them green.
Red at planning: target cases fail with `stderr`/`exit` mismatches on the unmodified script — recorded below.
Commit: test commit with `Test-Change` trailer (existing file).

### Wave 3 — U3: product changes

Owns:
- `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` (frontmatter only)
- `.claude/skills/dev-build-astro/scripts/verify-form-declarations.js`
- `.claude/skills/dev-build-astro/verification-gates.json` (description)
- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` (gate enumeration line)
Depends on: U1 + U2 test commits (red-first ordering).
Work: D1 frontmatter drop; D2–D4 script change (capture control fields in `renderedForms`, read `.build-origin.json` in `verify`, `routePathForTarget` normalizer, finding spread + `selfTest` additions mirroring the new fixture cases); D6 doc lines.
Verify: run both suites green through `akrogon run-check`.

## Verification commands

- `akrogon run-check --name deliverable-verification -- bun test --isolate ./.claude/hooks/tests/deliverable-verification.test.ts` (U1 red, then green after U3)
- `akrogon run-check --name forms-declaration -- npm run -s test:sb-forms-declaration` (U2 red, then green after U3)
- Deliberate-break checks (same two commands after temp edits to `verify-form-declarations.js`, discarded): whole-string compare → red on `target-ok`; foreign-origin compare → red on `target-foreign`.

## Red evidence (recorded at planning)

- `deliverable-verification-red` (exit 1, `check deliverable-verification-red: 1 .../check-deliverable-verification-red-1795224018197-2581132.log`): the two new pass tests fail — `a formless page-assembly finalize passes check 4` and `an offer-bound finalize ... passes check 4` each report `failed` entries naming `src/pages/thank-you.astro`, `src/pages/form-error.astro` and `src/data/pages/` from `route page-assembly-finalize entry finalize/page-assembly-finalize`. The two new failure tests already pass (each names its absent path); C2's proofs hold pre-drop as required.
- `forms-declaration-red` (exit 1, `check forms-declaration-red: 1 .../check-forms-declaration-red-1795224030627-2585657.log`): `target-not-built`, `target-error-not-built` and `target-relative` each fail with the gate exiting 0 and no `FORM_TARGET_NOT_BUILT` finding; `target-ok` and `target-foreign` already pass (no target checking exists yet — they go red-for-the-right-reason under the deliberate-break checks in U3).
- Committed: `ae3dd58df` test commit on the leaf branch, both files, `Test-Change` trailers, before any product code.

## Notes for review

- Design wins over brief where they differ: none found — brief and design agree on all three criteria and the drop list.
- Standing dissent (B preferred drop with no target check) is recorded in design; the locked pick carries the check.
- Limitation kept (real, not softened): unparseable or schemeless-non-absolute `_redirect`/`_error` values are not compared; the producer contract emits absolute `<site_url>` URLs, and malformed-link coverage belongs to href-gate.
- Blocked-by status: `form-declarations-gate` is landed on this branch head (`scripts/verify-form-declarations.js` exists with gate cases); `status-panel-from-design`'s needed postcondition (Step 8 always ends with a panel) is already in `page-assembly-finalize.md` on this head. No operator blocker; `env_names` empty.

## Implementation notes

- 2026-11-21, check.repair B. Exercise a same-origin form URL outside the configured Astro base with the existing form-declarations CLI suite. Brief criterion 3 and design pick 2a require a finding for a same-origin target absent from the build.
