# Design: parity-mockup-scope

## Binding decisions, verbatim

### Seed decision #809 (issues/chart/build-gate-port/forks/seed-809.md)

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site. This walk (2026-11-21) fixed items 1 to 7 in the local framework files, in the uncommitted diff described under Suspected cause. That fix becomes canonical in the framework after the operator verifies the walk's results.

seed decision from Tamdoma/tamdoma-framework#809, taken at import on 2026-11-22, not asked, decided by ivanjuras

Carried 2026-12-03 into parked-needs from its first chart; the decision section on the seed is byte-equal to this copy (checked at open, pull 2026-12-03T19:01:37Z). Taken stays taken.

### Gate registration (issues/chart/build-gate-port/forks/gate-registration.md)

A's pick under Full autopilot, 2026-12-03. Not operator words.

Keep. `variant-parity` and `csp-freshness` enter `dev-build-astro/verification-gates.json` on route `build-verify`, and both prose steps leave `post-build-gate.md` in the same leaf that registers each gate; `one-gate-path.test.ts` criterion 6 follows.

- Parity's mockup comes from a bound handoff input: `chosen_variant_path` becomes required on phases/build-verify.md and is bound on development-build-verify in every blueprint that dispatches it, with the path each blueprint already binds on development-page-assembly. The script finds `_variant-code/manifest.json` and `_motion-record.json` under the library folder, resolving `component_library_path` as a file or a folder; `--code` and `--record` leave. A project with no `_variant-code/` passes with a no-op line.
- Parity's report folder stays named (`--out ${project_path}/.variant-parity`) and the runner's failure output names it, while `artifacts` lists no folder (B, C).
- Parity's `timeout_ms` is in `first-paint`'s class (600000); the leaf records a measured run time from the self-test (B).
- Freshness takes `${project_path}`, `${dist_root}`, `${analytics_config_path}`, `${forms_path}`; the leaf proves it passes through the runner after a fresh build entry run and fails `CSP_STALE` on a compile that dropped a contribution the handoff names.

Reason: signpost 3a (the runner owns the run and its inputs, so the caller's choice of whether and with which flags disappears) and 2a (the #810 defect class stays alive otherwise); it finishes the landed one-gate-path design instead of leaving its pin with no owner. Rejected: drop (two unrecorded prose gates, #810 class alive for analytics and forms); keep CSP only (one prose gate and its pin remain); derive the mockup from the manifest `variant` field and `bundle_path` (the field has no fixed form and `bundle_path` is optional, so it adds a guessing resolver). No standing dissent.

### Variant parity owns only the mockup, earlier chart (issues/chart/truthful-gates/forks/parity.md)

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

Superseded by the gate-registration pick above: `component_library_path` on build-verify is the components folder, so the script takes `--library` as a file or a folder. The walk's bytes are proven green on main (gate-registration.md `## Charting proofs`).

### Leaf review corrections (issues/chart/build-gate-port/forks/leaf-review.md)

A's pick under Full autopilot, 2026-12-03, after the focused check (slots/final-shape-B.md, slots/final-shape-C.md). Not operator words.

Every item in Findings is taken, with these corrections from the check:

- P2 (B, C confirms): the binding source is the `required` entry in `phases/build-verify.md`, as `gate-input-sources.test.ts` `bindingViolations` reads it; the orchestrator resolves required inputs (`.claude/workflow/skill-dependencies.yaml` holds producers for `chosen_variant_path` and `component_library_path`). The four shipped blueprints (`local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`, `advertising-landing-page.md`) add `chosen_variant_path` to their development-build-verify inputs with the `final.html` path they bind on development-page-assembly; `_template.md` is unchanged (`collectPhases` skips `_` files; `validate-handoff-schema.test.ts` lists it as an authorized skip). The plan confirms the producer entry resolves on the landing-page lane. Exclusions state that a build-verify handoff (landing page, Direct mode) with no mockup to resolve is refused at the handoff, loud, before the no-op.
- P7 (C): `dev-build-astro/SKILL.md` keeps `chosen_variant_path` under `inputs.optional` and only its description changes; `phases/build-verify.md` is the one place it becomes required.
- E1 (B): known residual stated in Exclusions: on the default and page-assembly-finalize routes, which lose the freshness check, a mistyped build-entry flag is still stored and ignored.
- T4 (B, C): the compile test also checks that the version in the guide's install line equals the installed `@tailwindcss/typography`; `tailwind-integration-reference.md`'s install line points to the guide.

Reason: each change makes a criterion meetable on main or removes a silent path (signposts 3a, 6a); A's two own picks (E1 narrow refusal, T4 pin in the guide) keep the leaves inside their reports' scope. Rejected: refuse every unknown build-entry key (B; wider than #810, residual stated instead); pin in `pattern-package.json` (installs the plugin on every site). No standing dissent.

The items it takes, verbatim from its Findings:

Proposed final shape, A, 2026-12-03, sent for one focused check (slots/final-shape-brief-B.md, -C.md). Tags name who raised each point.

### parity-mockup-scope

- P1 (C) `validate-handoff-schema.test.ts` asserts a `direct` build-verify handoff misses only `forms_path`; it is owned and gains `chosen_variant_path`.
- P2 (B,C) Blueprint binding rule: `chosen_variant_path` reaches each build-verify handoff by the same route `component_library_path` reaches it today, with the path that blueprint binds on development-page-assembly. `advertising-landing-page.md` and `global/blueprints/_template.md` bind neither on development-build-verify; the plan reads how those handoffs get `component_library_path` and binds `chosen_variant_path` the same way. This replaces "Open for the plan: `_template.md`" (B9).
- P3 (B,C) Criteria name no test file: "post-build-gate.md holds no parity command, and the gate-binding, handoff-schema and one-gate-path suites pass."
- P4 (B) Criterion 3 splits: binding and launch on build-verify are proven in the gate-binding suite with the launch seam it already uses; pass, no-op and fail-naming-the-report-folder are proven by the parity self-test through the new CLI.
- P5 (C) `"artifacts": []`.
- P6 (B) Stated cut: the `default` route (dev-build-astro run outside a blueprint) also carries post-build-gate and loses parity, because `chosen_variant_path` is optional there; recorded in Exclusions and CHART.md Off route.
- P7 (B) `dev-build-astro/SKILL.md` is owned: its `chosen_variant_path` entry and description follow the required input.
- P8 (B) "byte for byte" for `verify-variant-parity.ts` and the fixture files; "the walk's hunks apply unchanged" for `contracts.md` and `component-construction.md`, whose stash base differs from main.
- P9 (B) `relative-asset-url` keeps `assets/` at its root while its manifest moves; the script reads only the two files, so the plan checks this fixture first and states it.
- P10 (B) `--out ${project_path}/.variant-parity` sits in the site project: the plan checks whether a phase commit picks the folder up, and if so adds its ignore line where the site's ignore file is made.
- P11 (A) Parity's argument parser stores any `--flag` silently (`verify-variant-parity.ts` main block), so criterion 4 needs an explicit refusal of `--code` and `--record`.
- P12 (B,C) `one-gate-path.test.ts` criterion 6: each gate leaf removes its own assertion and corrects the test title; the leaf that removes the last assertion deletes the test. The second gate leaf to land reruns the gate-binding suite on the merged registry (B).

### csp-embed-notes

- E1 (B,C) `build-entry.ts` stores any `--flag` silently. A's pick: it refuses `--embed` by name with `halt('INVALID_INPUT', ...)`, as write-policy's removed-flag set does. Rejected: refuse every unknown key (B's simplest form): it widens the leaf into every build-entry caller, and the registered freshness gate already fails a build entry run that left out `--analytics` or `--forms`.
- E2 (C) Criterion 2 rewritten: no doc, script or live test passes `--embed` to these three commands; only the refusal code, its refusal tests and recorded transcripts under `.claude/hooks/tests/fixtures/*/recordings/` name it (`fixtures/csp-spine/scripts/live-worker-proof.ts` is a live caller and is updated).
- E3 (C) `csp-build-materialization.test.ts`: its setup.md removed-flag assertion gains `--embed`; the "assertions on that prose" clause is withdrawn.
- E4 (C) `csp-headers-freshness.test.ts` and `csp-headers-region.test.ts` hold no `--embed`; withdrawn from Owned.
- E5 (B) `post-build-gate.md` and `whole-skill-default.md` checklist lines claiming `csp-freshness` are owned: the claim stays only where the gate runs. Stated cut: the `default` and page-assembly-finalize routes lose the freshness pre-check (forms_path is bound only on build-verify, csp-inputs Q3).
- E6 (B) `post-build-gate.md`'s build-entry sample block loses `--embed` and its comment.
- E7 (B) Criterion 4 names an input that contributes at least one source.
- E8 (B) The note naming rule sits in `setup.md` where the `--embed` instruction sat, and in `csp-security-guide.md`; no step writes notes by script today, so the builder writes them from that rule. Done-criterion 5 names both. The "which step writes each note" plan question is withdrawn.
- E9 (B) `gate-route-binding-live-list.test.ts` and `gate-input-sources.test.ts` are owned.
- E10 (B,C) The same `one-gate-path.test.ts` rule as P12.

### tailwind-v4-guide

- T1 (B) A line under the earlier decision: the surface classes move to `@utility` by this chart's choice; Buffalo moved only the five `text-role-*` classes.
- T2 (B,C) Criterion 1 also requires `bg-surface-base` and `hover:bg-surface-base` rules, and the `@layer utilities` form yields plain classes only.
- T3 (C) Criterion 2: `tailwind-integration-reference.md` holds no `@layer utilities` role or surface block and points to the guide.
- T4 (B, C's C1 moot) Typography pin: A's pick: the guide's install line names `@tailwindcss/typography@0.5.20`, the version the compile test runs; `kit/pattern-package.json` and `kit/astro-baseline.mjs` stay unchanged, since the plugin is installed only when prose classes use `prose`. Rejected: pin in `pattern-package.json` (installs the plugin on every site, and `astro-baseline.mjs` is the single version source it restates, C); joining `dependencies` (same).

### One gate path, earlier chart (issues/chart/truthful-gates/forks/gate-path.md)

A's pick under autopilot, 2026-11-22.

Q1: the runner is the only gate path. Delete the hand-run "Gate list" steps, "Manual checklist commands", "Hook-Enforced Gates" and "Subroutine checks" from `post-build-gate.md`, and the hand-run gate commands in `whole-skill-default.md`. `verify-metadata-boundary.js` enters the registry with `${project_path}`; its "Nothing to check" line stays as the truthful no-subject line. CSP freshness and variant parity enter the registry in their own leaves, after their inputs are found by script. Reason: removes a full second run of every gate (speed, price) and the red-tolerated prose checks (removing over adding). Rejected: keep the prose list (double cost). Standing dissent: C, keep metadata-boundary out until page-data-by-script removes agent extraction, or fail closed on a missing `src/data/` (slots/forks-rebuttal-C.md 2).

Q2: delete the check, its three prose blocks, the replay-test entry and the proof-script specimen lines. Reason: it has never passed on a framework-made library and nothing else reads `comp-rich-text`. Rejected: producer writes the wrapper (model-facing change for a rule nothing needs).

### 2026-11-22 correction after the leaf review (../slots/leaves-review-B.md, ../slots/leaves-review-C.md)

A's corrections under autopilot.

- Fix loop (B O1, checked by A at `verification-gates.ts` `executeVerificationGates`: the skip test `gateRunCurrent` ignores the outcome): the executor skips a gate only when its current record passed, so a failed gate re-runs on the next runner call; the runner prints each failed gate's id with its full output and exits 1 when any applicable gate's current record failed. Without this the hand-run's deletion leaves no way to recheck a fix inside one attempt.
- Hand-run commands of registry gate scripts are deleted in `post-build-gate.md`, `whole-skill-default.md` and `build-verify.md` (its `verify-astro-data-granularity.js` line, B O5). `pre-page-gate.md` stays: it runs before pages exist, where the runner does not run.
- `verify-astro-architecture.js` self-test `doc-postbuild-command-carries-dist-root` is deleted with the command it reads (B O2).
- `gate-route-binding-replay.test.ts`: each script newly entering the registry joins its `deferred` set, as earlier leaves did (B O3, C). Recorded transcripts under `.claude/hooks/tests/fixtures/` keep their history; the "no reference" criterion excludes them (B O4).

### Signposts, A's picks for this session (issues/chart/build-gate-port/forks/signposts.md)

A's picks under Full autopilot (signposts: A), 2026-12-03. Not operator words.

1a 2a 3a 4a 5a 6a 7a 8a.

Reasons: the operator's words for this session and the last ("Simplicity, clarity, elegance. No stacking code on top of code ... Think about problems from the systems perspective."; N6 "you can always check if they need to be improved"; N7 "no test deploys, do your best") and the built-in values (removing over adding, function over form, systems thinking). 1a and 2a stop the session porting what main already holds. 3a and 6a remove the free choice and the dead path instead of adding guards. 4a and 5a keep every proof local and the one live call inside the approved grant. Dissent: C on 7a's order and on shipping fake-API-proven Cloudflare code (signposts-C.md 3a, 5a).

What the session prioritizes and gives up: it lands the Buffalo build-gate port and the client-data boundary first. It gives up a live proof of #855's edge behaviour and any retrofit of already-deployed networks.

## Needs

- N5 supplied 2026-12-03: operator says the three GOOGLE_OAUTH_* keys are present; checked by name at #795's handoff. Watchpoint: which repo's .env holds them (B P2) and Buffalo's GA4 property ID (C 2) are found at charting; a missing one is a late find.
- N5 grant supplied 2026-12-03: buffalo-live-readback approved by the operator. A run that would publish or change GA4 is outside it (5a).
- N6 supplied 2026-12-03: walk results verified with latitude to improve. The walk edits are in Buffalo's stash@{0} and commit 0c0770e0a.
- N7 declined 2026-12-03: no test deploy; #855 is cut to what is provable without one.
- N8 supplied 2026-12-03 for launches that name their allowed tools; `bypassPermissions` stays denied by the host classifier.
- N9 supplied 2026-12-03: cross-client reads accepted for #856's task only. Host setting unchanged; not asked further (B P4, C 1).
- No other row foreseen.

Exclusions from these decisions: the CSP freshness half of gate-registration belongs to csp-embed-notes; signpost picks for #795, #848, #855, #856, #858 do not apply here.

/home/ivan/.akrogon/releases/dbd2bc02cb7c63076db2b6d55967f0fe078765b5/skills/chart-issues/assets/standing-design.md

How the lines apply here: the walk's fixtures and the self-test are this leaf's proof, and the six walk fixtures are synthetic (charting check, gate-registration.md). Item 8 gets one fixture (`fail-missing-selector` from the walk), whose expected message changes to name both owners. The runner criterion uses a fixture project inside the existing gate tests, never a client site. No model choice and no paid call. Parity runs headless Chromium through Playwright as it does today.

## Leaf architecture

Owned:
- the copied walk files and fixture folders, then the fixture renames
- `verify-variant-parity.ts`: the item 8 message, the `--library` input, the refused `--code`/`--record`, the no-op line
- `dev-build-astro/verification-gates.json` (one entry), `phases/build-verify.md` (`chosen_variant_path` required), `phases/post-build-gate.md` (the parity step), `dev-build-astro/SKILL.md` (`chosen_variant_path` description only, stays optional) (B,C)
- development-build-verify inputs in `local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`, `landing-pages/blueprints/advertising-landing-page.md` (B,C)
- tests: `gate-route-binding-replay.test.ts`, `gate-route-binding-live-list.test.ts`, `gate-input-sources.test.ts`, `validate-handoff-schema.test.ts` (C), `one-gate-path.test.ts`

Interfaces:
- `component_library_path` on build-verify is the components folder today (`local-business-website.md` development-build-verify). `scripts/lib/component-map.js` `componentMapCandidateDirs` already maps a file or a folder to the folder.
- `verification-gates.ts` fails an unbound placeholder with `GATE_INPUT_UNBOUND` and a directory artifact with `GATE_ARTIFACT_NOT_FILE`.
- The runner records each gate run and reruns a failed gate on its next call (landed one-gate-path).
- The self-test builds its CLI calls from each fixture folder, so the rename changes those calls.
- The binding source of a route-bound gate placeholder is the route's `required` list in `phases/build-verify.md` (`gate-input-sources.test.ts` `bindingViolations`). The orchestrator resolves required inputs through `.claude/workflow/skill-dependencies.yaml`, which holds a producer for `chosen_variant_path`. `_template.md` is skipped by `collectPhases` and listed as an authorized skip in `validate-handoff-schema.test.ts`. (B)
- The script's main block stores any `--flag` in `opts` silently, and `usage()` exits 2. The refusal of `--code`/`--record` names the flag. (A,B,C)
- `relative-asset-url` keeps `assets/` at its root while its manifest moves. The script reads only the manifest and the record, so the move is safe. The plan checks this fixture first. (B)
- `one-gate-path.test.ts` criterion 6 is edited by both gate leaves. The second to land reruns the gate-binding suite on the merged registry. (B,C)

Exclusions:
- any review approval record (truthful-gates Off route)
- dropping `code-selectors` (C's standing dissent, not taken)
- the CSP freshness step and entry (csp-embed-notes)
- page-assembly-finalize: it also carries post-build-gate, but build-verify follows it in every blueprint, so the gate still runs once per build
- the `default` route (a dev-build-astro run outside a blueprint), which also carries post-build-gate: it loses parity, a stated cut, because `chosen_variant_path` is optional there (B)
- a build-verify handoff with no mockup to resolve (landing page, Direct mode) is refused at the handoff on the required input, before the no-op runs. This is loud and accepted (B)

Open for the plan:
- Confirm that the `skill-dependencies.yaml` producer for `chosen_variant_path` resolves on the landing-page lane. (B)
- Whether a phase commit picks up `${project_path}/.variant-parity/`. If it does, add its ignore line where the site's ignore file is made. (B)
- The measured self-test time is recorded in the report. Charting measured 118 s for the whole self-test.
