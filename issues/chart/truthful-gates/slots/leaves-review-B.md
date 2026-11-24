# Leaf review B: truthful-gates

Slot B, 2026-11-22. Defects only. `DBA` = `.claude/skills/dev-build-astro`, `HK` = `.claude/hooks`, `BUF` = the Buffalo repo. Explore gathered the facts, I spot-checked every line a finding rests on.

## The three after-N3 leaves

- A1 Nothing holds them. `forks/signposts.md` "Needs" says "N3 pending". csp-embed-notes, parity-mockup-scope and tailwind-v4-guide all draft `phase: plan.synthesis` and `inputs: []`, and two have `blocked-by: []`. shapes.md: "dispatch picks up any folder holding a state.yaml". Consequence: written as drafted they are built before the operator verifies the walk, against locks #809, #810, #811. Hold their handoff write until N3 is recorded.

## runner-names-unbound-route

- R1 A skill with no registry file is not covered. `resolveGateApplicability` returns `{ ok: true, gates: [], dispatchRoute: null }` for it and `main` prints "gates recorded". The brief says the last step is in 7 skills, `forks/runner-truth.md` counts 5 registries. Consequence: two skills keep the false success, or print "route null". Name that case's line in criterion 1.
- R2 Criterion 2 keeps "gates recorded" and exit 0 when a gate failed (runner header: "pass or fail — the consume judges verdicts"). Harmless today, the main path after one-gate-path. See O1.

## one-gate-path

- O1 The fix loop is deleted with the hand-run. Evidence: the executor skips a gate that holds a current record whatever its outcome (`executeVerificationGates`, `gateRunCurrent`). A record goes stale only when a hashed input file or the bound build changes. Directories are not hashed (`gateInputs`), and the build binds only when args hold `${dist_root}`. `metadata-boundary` with `${project_path}` alone has neither, like `motion-coverage` and `composition-coverage`. A failure prints one truncated stderr line (`emit`), then "gates recorded", exit 0.
- Consequence: the builder fixes `src/data`, runs the runner again, the gate is skipped, the failed record stays and the attempt is rejected. Today the hand-run is where that fix is rechecked. The design must say how a failed gate is re-run inside one attempt, and give `metadata-boundary` an input that changes with the fix.
- O2 Missed consumer. `DBA/scripts/verify-astro-architecture.js` self-test `doc-postbuild-command-carries-dist-root` reads `whole-skill-default.md`, finds the line with `verify-astro-architecture.js` and `--strict`, and requires `--dist-root` on it. Deleting that hand-run command fails the self-test.
- O3 `HK/tests/gate-route-binding-replay.test.ts` "enabled route-bound gates ran exactly once each, in list order" compares a recorded hand-run with the registry. With `verify-metadata-boundary.js` in the registry its recorded run joins `gateRuns`, so the test passes only if the entry is last or becomes a ninth name in the hand-copied `deferred` set. The recording shows the hand-run this leaf deletes. Criterion 3 says "pass". Say whether the test and recording are deleted.
- O4 Criterion 3 cannot be met as written. `rg verify-content-specimen` also hits four recorded transcripts under `HK/tests/fixtures/` (`gate-route-binding`, `internal-gate-function/recordings/fidelity` and `pre-page`, `context-delivery`). Exclude recordings, or the leaf needs a paid re-record.
- O5 Criterion 1 names two files. `build-verify.md` still hand-runs `verify-astro-data-granularity.js . --dist-root <dist-root>` on the same route, and `pre-page-gate.md` hand-runs `verify-astro-architecture.js`. Consequence: one registry gate still runs twice. Name them in or out.

## check16-reads-imports

- K1 The brief does not define `local` per import form or exclude type-only imports. `checkCompositionParity` matches rendered tags by `imp.local` and reports "extra imported component ${imp.local}". Consequence: "any import declaration … counts" makes `import type { Props } from './X.astro'` an import of X, so a page that only imports a type fails as an extra component or passes as importing it. `import * as X` renders as `<X.default />`, which no stated rule maps to `local`.

## inline-markdown-refuses-blocks

- I1 "the step that installs `marked` and `sanitize-html`" does not exist in `content-rendering-helpers.md`. The only install command is `whole-skill-default.md` "Required: Install markdown + sanitizer", inside the block this leaf deletes. Route `component-build` loads the helpers file and not that one. `kit/pattern-package.json` pins neither package. Consequence: the guard imports a package nothing installs. Pin both in `pattern-package.json`.
- I2 The check's result for an absent file is not stated. The two existing `helperTemplate` checks have no skip branch ("Missing consumer-local …"). Built the same way, every site without `src/utils/markdown-guard.ts` fails `architecture-compliance` at its next build-verify, Buffalo included, against "Existing sites are not migrated". The four fixture projects run through the full CLI have no `src/utils/markdown.ts` either.
- I3 Criterion 1 cannot be shown. `marked` is not in the root `package.json`, `tsconfig.skills.json` excludes `DBA/kit/**`, and no test runs an Astro build of a site helper. Add `marked` as a devDependency and state the criterion on the kit module.
- I4 Criterion 4 names a "committed Buffalo dist copy". None exists (0 html under any `buffalo` path), and adding one commits a client's 134 built pages. The measurement is already in the fork (0 matches). Keep the negative fixtures only.
- I5 "TypeScript parser, resolved as in check16-reads-imports" with `blocked-by: []`. Consequence: two copies of the resolve order, or a hidden dependency. Record the block or name the shared helper's home.

## csp-finds-fonts-and-outputs

- C1 Four more blueprints bind `font_delivery_path` on build-verify: `national-brand-website.md`, `ecommerce-website.md`, `advertising-landing-page.md`, `global/blueprints/_template.md`. `HK/tests/blueprint-phase-split.test.ts` requires it on the landing phase. The leaf names one blueprint.
- C2 Criterion 3 should go, and this corrects my X8. `verify-analytics-id.js` (`ANALYTICS_ID_CONFIG_NOT_FOUND`) and `verify-consent-lifecycle.js` already fail a path to a missing file on all three building routes, so no site without the file passes build-verify. Consequence of criterion 3: a mistyped `--analytics` path compiles a policy with no analytics sources and exits 0, the #810 mistake class. Today it exits 1.
- C3 "tests (flag removal only)" is wrong for three. `csp-spine.test.ts` and `live-worker-proof.ts` pass a font note from an `INPUTS` folder outside the project, `csp-compiler.test.ts` uses `_font-delivery.json`, so they compile with no fonts unless the fixtures move to `<project>/font-delivery.json`. `csp-build-materialization.test.ts` asserts `setup.md` contains `--out-headers` and `--out-policy`. Not listed: `csp-headers-freshness.test.ts`, `dev-build-emdash/test/write-profile.test.ts`.
- C4 Criterion 4 "runs as printed in its test": the test only asserts `toContain("write-policy.ts")` and the string holds `<project>`. Say what the new test runs.

## csp-embed-notes

- E1 No prose names the note file. `csp-embed` appears in no markdown on main or in the walk's diff. `setup.md` says "one `--embed <note path>` per provider-embed note". The leaf owns no producer prose. Consequence: a builder names the note freely, discovery skips it (the walk's own test: "another name does not"), the policy lacks the embed and exits 0. The freshness gate uses the same discovery and passes. That is the seed again.
- E2 `HK/tests/csp-build-materialization.test.ts` asserts `post-build-gate.md` contains `HEADERS_STALE`, and `setup.md` points to "the `csp-freshness` check in `phases/post-build-gate`". Both break when the prose step is deleted.

## parity-mockup-scope

- P1 `chosen_variant_path` is bound on no build-verify block. Blueprints bind it only on `development-page-assembly`, as `…/design/mockups/[project]/final.html`. Buffalo's file is `…/design/mockups/final.html`. Four blueprints dispatch build-verify, the leaf names one. Consequence: `GATE_INPUT_UNBOUND` on three blueprints before the script can print its no-op line, or a path to no file on the walk's own site. `HK/tests/gate-route-binding-live-list.test.ts` runs the real registry with a fixed six-key handoff and fails too.
- P2 "`--code` and `--record` leave the call" does not say whether the script keeps the flags. The self-test spawns the CLI with both, and all fixtures hold `manifest.json` and `record.json` at the fixture root, not `<library>/_variant-code/manifest.json`. Consequence: two input paths stay, or 20 fixtures are restructured and the copy is no longer byte for byte.
- P3 The message names one cause the script cannot know. On a first build a missing carried selector is the builder's dropped class. "the site changed after the carry" plus design-create-components as owner sends that repair to the wrong skill. Name both readings in the message.
- P4 No `timeout_ms`. The default is 30 s (`executeVerificationGates`), `first-paint` sets 600000, and parity drives a browser through scenarios.

## tailwind-v4-guide

- T1 Criterion 1 compiles with `@tailwindcss/node`. It is in neither the root nor the kit `package.json`, and the leaf adds only `tailwindcss` and typography.
- T2 "one `@utility` block" is not valid Tailwind. `@utility` defines one class per at-rule (`BUF/website/src/styles/app.css` has one line per role class). The guide's block also holds `.bg-surface-<name>` rules and no `@import "tailwindcss"`. The brief does not say where those rules go or what the test adds.
- T3 `kit/pattern-package.json` does not pin `@tailwindcss/typography`. Consequence: the proof runs on 0.5.20 and sites install whatever is current.
