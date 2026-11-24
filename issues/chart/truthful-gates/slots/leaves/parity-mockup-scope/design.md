# Design: parity-mockup-scope

## Binding decisions, verbatim

### Seed decision #809 (issues/chart/truthful-gates/forks/seed-809.md)

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site. This walk (2026-11-21) fixed items 1 to 7 in the local framework files, in the uncommitted diff described under Suspected cause. That fix becomes canonical in the framework after the operator verifies the walk's results.

seed decision from Tamdoma/tamdoma-framework#809, taken at import on 2026-11-22, not asked, decided by ivanjuras

### Variant parity owns only the mockup (#809) (issues/chart/truthful-gates/forks/parity.md)

A's pick under autopilot, 2026-11-22, corrected after the final-shape check (slots/final-shape-B.md X9 to X11, final-shape-C.md line 7).

Q1: copy the four base-identical files and the six fixture folders byte for byte from the walk; hand-apply only the post-build-gate.md scope sentence; run `bun run test:variant-parity` before and after. Reason: what lands is what N3 verifies (B D9). Rejected: semantic re-typing (C).

Q2: a `code-selectors` selector absent in dist fails with a message naming design-create-components as the owner of `_variant-code/` and saying the site changed after the carry. No review record is read. Reason: the seed's expected behavior; Buffalo's footer change went through `apply-change`, which writes no review manifest, and mockup refine rounds share the manifest schema, so no record can say a selector's absence was approved (B X9 to X11, C 7.2, 7.3); the blueprint's site-review fix loop never reruns build-verify (`local-business-website.md` "Fix loop"), so the failure appears only on a manual rerun after review. Rejected: superseded after a review round (A's earlier synthesis, withdrawn: misses apply-change, silences untouched sections); drop `code-selectors` (renamed sections still fail diffBoxes and scenarios, B D11). An approval record written by every route that applies a design change would be new machinery outside this chart. Standing dissent: C, drop `code-selectors`.

Q3: parity enters the registry on route `build-verify` with `${chosen_variant_path}`, `${component_library_path}`, `${dist_root}` and `--out ${project_path}/.variant-parity` declared as its artifact (the shape `architecture-compliance` uses for `.render-coverage-report.json`); the script reads `<component_library_path>/_variant-code/manifest.json` and `<component_library_path>/_motion-record.json` itself, so `--code` and `--record` leave the call; the blueprint's development-build-verify inputs gain `chosen_variant_path` (the mockup HTML under `design/mockups/`), and `component_library_path` where build-verify does not already bind it (`architecture-compliance` binds it on the same routes); a clean no-op line when `_variant-code/` is absent. Reason: one gate path (gate-path.md) and an entry point that finds its own inputs (signpost 3a); without the blueprint input the call fails `GATE_INPUT_UNBOUND` (C 7.1).

### 2026-11-22 correction after the leaf review (../slots/leaves-review-B.md, ../slots/leaves-review-C.md)

A's corrections under autopilot.

- Inputs (B P1, P2, C): `chosen_variant_path` and `component_library_path` are bound on development-build-verify in every blueprint that dispatches it (`local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`, `advertising-landing-page.md`, `global/blueprints/_template.md`), with the path form those blueprints already use on development-page-assembly; `gate-route-binding-live-list.test.ts`'s handoff gains both keys. `component_library_path` is the library HTML file, so the script reads `_variant-code/manifest.json` and `_motion-record.json` beside it (the parent folder, as `lib/component-map.js` `componentMapCandidateDirs` does). The CLI becomes `--variant --library --dist --out`; `--code` and `--record` are removed. The walk's bytes land first with the self-test green; the input change follows, moving each fixture's `manifest.json` and `record.json` to `_variant-code/manifest.json` and `_motion-record.json` with contents unchanged.
- Message (B P3): a carried selector absent in dist names both readings: the build dropped it (dev-build-astro), or the site changed after the carry (design-create-components owns `_variant-code/`).
- Registry entry: `timeout_ms` 600000, as `first-paint` (B P4); `artifacts` lists only a file the script writes, never the `--out` folder, which the runner refuses with `GATE_ARTIFACT_NOT_FILE` (C). `gate-route-binding-replay.test.ts` `deferred` gains the script.
- The walk's `post-build-gate.md` scope sentence is not applied: the prose step is deleted, and the script header holds what parity checks (C).

### One gate path (#824 and checks outside the registry) (issues/chart/truthful-gates/forks/gate-path.md)

A's pick under autopilot, 2026-11-22.

Q1: the runner is the only gate path. Delete the hand-run "Gate list" steps, "Manual checklist commands", "Hook-Enforced Gates" and "Subroutine checks" from `post-build-gate.md`, and the hand-run gate commands in `whole-skill-default.md`. `verify-metadata-boundary.js` enters the registry with `${project_path}`; its "Nothing to check" line stays as the truthful no-subject line. CSP freshness and variant parity enter the registry in their own leaves, after their inputs are found by script. Reason: removes a full second run of every gate (speed, price) and the red-tolerated prose checks (removing over adding). Rejected: keep the prose list (double cost). Standing dissent: C, keep metadata-boundary out until page-data-by-script removes agent extraction, or fail closed on a missing `src/data/` (slots/forks-rebuttal-C.md 2).

Q2: delete the check, its three prose blocks, the replay-test entry and the proof-script specimen lines. Reason: it has never passed on a framework-made library and nothing else reads `comp-rich-text`. Rejected: producer writes the wrapper (model-facing change for a rule nothing needs).

### 2026-11-22 correction after the leaf review (../slots/leaves-review-B.md, ../slots/leaves-review-C.md)

A's corrections under autopilot.

- Fix loop (B O1, checked by A at `verification-gates.ts` `executeVerificationGates`: the skip test `gateRunCurrent` ignores the outcome): the executor skips a gate only when its current record passed, so a failed gate re-runs on the next runner call; the runner prints each failed gate's id with its full output and exits 1 when any applicable gate's current record failed. Without this the hand-run's deletion leaves no way to recheck a fix inside one attempt.
- Hand-run commands of registry gate scripts are deleted in `post-build-gate.md`, `whole-skill-default.md` and `build-verify.md` (its `verify-astro-data-granularity.js` line, B O5). `pre-page-gate.md` stays: it runs before pages exist, where the runner does not run.
- `verify-astro-architecture.js` self-test `doc-postbuild-command-carries-dist-root` is deleted with the command it reads (B O2).
- `gate-route-binding-replay.test.ts`: each script newly entering the registry joins its `deferred` set, as earlier leaves did (B O3, C). Recorded transcripts under `.claude/hooks/tests/fixtures/` keep their history; the "no reference" criterion excludes them (B O4).

### Signposts (issues/chart/truthful-gates/forks/signposts.md)

A's picks under full autopilot (signposts: A), 2026-11-22: 1a, 2a, 3a, 4a, 5a, 6a, 7a.

Reason: each pick removes a layer or a copy instead of guarding it, which is what the session goal ("as efficient, as cheap, and as fast as possible") and the eight locks saying "removing or simplifying a step rather than adding another check" ask for. Reading of "simplify" used in every chart (B S7): a check that runs at the boundary of the step that owns the rule and lets a later agent step, stored copy or full-site rerun be deleted counts as simplification; a check added on top of an unchanged pipeline does not. #804 (a browser look per template) and #795 (proof scripts) are locked additions and are charted as written.

Gives up: migration of in-flight sites, per-page review depth on every round, and repairs of hooks or gates whose layer is being removed.

Drops A would make: none.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

How the lines apply here: Parity values have one right answer from the browser measurement the existing self-test already runs. No paid call.

## Leaf architecture

Owned:
- the four copied files and six fixture folders (then the fixture file renames)
- `verify-variant-parity.ts` (message, `--library` input)
- `verification-gates.json` (one entry), `post-build-gate.md` (the parity step)
- development-build-verify inputs in `local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`, `advertising-landing-page.md`, `global/blueprints/_template.md`
- `gate-route-binding-live-list.test.ts`, `gate-route-binding-replay.test.ts`

Interfaces:
- `component_library_path` is the library HTML file; its parent folder holds `_variant-code/` and `_motion-record.json` (as `lib/component-map.js` `componentMapCandidateDirs` resolves it).
- The runner refuses a directory artifact (`GATE_ARTIFACT_NOT_FILE`).

Exclusions:
- any review approval record
- dropping `code-selectors`

Open for the plan:
- none
