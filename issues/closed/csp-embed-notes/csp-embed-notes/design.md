# Design: csp-embed-notes

## Binding decisions, verbatim

### Seed decision #810 (issues/chart/build-gate-port/forks/seed-810.md)

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site. This walk (2026-11-21) fixed the embed part in the local framework files, in the uncommitted diff described under Suspected cause. That fix becomes canonical in the framework after the operator verifies the walk's results. The font part is not fixed.

seed decision from Tamdoma/tamdoma-framework#810, taken at import on 2026-11-22, not asked, decided by ivanjuras

Carried 2026-12-03 into parked-needs from its first chart; the decision section on the seed is byte-equal to this copy (checked at open, pull 2026-12-03T19:01:37Z). Taken stays taken.

### Gate registration (issues/chart/build-gate-port/forks/gate-registration.md)

A's pick under Full autopilot, 2026-12-03. Not operator words.

Keep. `variant-parity` and `csp-freshness` enter `dev-build-astro/verification-gates.json` on route `build-verify`, and both prose steps leave `post-build-gate.md` in the same leaf that registers each gate; `one-gate-path.test.ts` criterion 6 follows.

- Parity's mockup comes from a bound handoff input: `chosen_variant_path` becomes required on phases/build-verify.md and is bound on development-build-verify in every blueprint that dispatches it, with the path each blueprint already binds on development-page-assembly. The script finds `_variant-code/manifest.json` and `_motion-record.json` under the library folder, resolving `component_library_path` as a file or a folder; `--code` and `--record` leave. A project with no `_variant-code/` passes with a no-op line.
- Parity's report folder stays named (`--out ${project_path}/.variant-parity`) and the runner's failure output names it, while `artifacts` lists no folder (B, C).
- Parity's `timeout_ms` is in `first-paint`'s class (600000); the leaf records a measured run time from the self-test (B).
- Freshness takes `${project_path}`, `${dist_root}`, `${analytics_config_path}`, `${forms_path}`; the leaf proves it passes through the runner after a fresh build entry run and fails `CSP_STALE` on a compile that dropped a contribution the handoff names.

Reason: signpost 3a (the runner owns the run and its inputs, so the caller's choice of whether and with which flags disappears) and 2a (the #810 defect class stays alive otherwise); it finishes the landed one-gate-path design instead of leaving its pin with no owner. Rejected: drop (two unrecorded prose gates, #810 class alive for analytics and forms); keep CSP only (one prose gate and its pin remain); derive the mockup from the manifest `variant` field and `bundle_path` (the field has no fixed form and `bundle_path` is optional, so it adds a guessing resolver). No standing dissent.

### `data:` embed sources (issues/chart/build-gate-port/forks/data-font.md)

A's pick under Full autopilot, 2026-12-03, settled at the shared map exchange (A, B, C). Not operator words.

`data:` is accepted as an embed source for kind `font` only, mapped to `font-src data:`, proven by a test; `data:` on any other kind fails naming the file. Reason: signpost 2a (the port would otherwise break the one site it came from) with the smallest grant the evidence supports. Rejected: more kinds (no case; widens `style-src`), off route (the leaf would cause the break). No standing dissent.

### CSP inputs found by script, earlier chart (issues/chart/truthful-gates/forks/csp-inputs.md)

A's pick under autopilot, 2026-11-22, corrected after the final-shape check (slots/final-shape-B.md X6 to X8, final-shape-C.md lines 5, 6).

Q1: both scripts find `<project>/font-delivery.json` and `<project>/src/offers/*/font-delivery.json` by name through one discovery function; `--font-delivery` removed, with every caller: setup.md, build-verify.md (its `font_delivery_path` input) and the blueprint's development-build-verify `font_delivery_path` input, which points at the design-stage `_font-delivery.json`. A missing analytics file is no contribution in both writer and checker, stated once in the script (B X8). After N3, the walk's `findEmbedNotes` (`<project>/csp-embed-*.json`) joins the same function and `--embed` is removed.
Q2: outputs fixed at `<project>/public/_headers` and `<project>/csp-policy.json`; `--out-headers`, `--out-policy` removed; when `<project>/src/emdash/` exists the writer also writes `<project>/src/emdash/csp-policy.json`, and setup.md's EmDash second run is deleted (C). `dev-cf-workers-deploy/scripts/deploy-core.ts` `readExpectedGoLiveCspHeader` remedy string and its test change in the same leaf (B X6, C). build-verify.md restore prose deleted.
Q3: after N3, `verify-csp-freshness.ts` enters the registry on route `build-verify` only, the one route that binds `forms_path` (as `form-declarations` does), with `${project_path}`, `${dist_root}`, `${analytics_config_path}`, `${forms_path}`, so a writer run that left a flag out fails `CSP_STALE` (B D6; route per B X7, C).

Reason: one entry point that finds its own inputs (signpost 3a) removes the caller mistake class for both seeds; the checker's inputs come from the registry, not from the writer's call. Rejected: refuse-to-narrow (trains its own bypass, B; blocks legitimate removals, C); mandatory flags (keeps the mistake class); cwd resolution (moves the stray files to the runner's cwd, B D8); deleting the google branch (breaks font-setup Step 3F's `<link>` path).

### 2026-11-22 correction after the leaf review (../slots/leaves-review-B.md, ../slots/leaves-review-C.md)

A's corrections under autopilot.

- The "missing analytics file is no contribution" line is withdrawn (B C2, correcting B X8): `verify-analytics-id.js` and `verify-consent-lifecycle.js` already fail a path to a missing file on every building route, and the line would let a mistyped path compile a policy with no analytics and exit 0.
- `font_delivery_path` leaves every blueprint that binds it on build-verify: `local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`, `landing-pages/blueprints/advertising-landing-page.md`, `global/blueprints/_template.md`; `blueprint-phase-split.test.ts` follows (B C1, C).
- Tests passing a font note from outside the project (`csp-spine.test.ts`, `live-worker-proof.ts`, `csp-compiler.test.ts`) move it to `<project>/font-delivery.json`; `csp-build-materialization.test.ts`, `csp-headers-freshness.test.ts`, `dev-build-emdash/test/write-profile.test.ts` and `dev-cf-workers-deploy/test/deploy-core.test.ts` follow the flag removal (B C3, C). The remedy test asserts the printed command holds none of the removed flags (B C4).
- Embed note naming (B E1): `setup.md` replaces its `--embed <note path>` line with the rule that each provider-embed note is written as `<project>/csp-embed-<provider>.json`, the name discovery reads. `csp-build-materialization.test.ts` and `setup.md`'s pointer to the freshness step follow the prose deletion (B E2). `--embed` leaves `setup.md`, `build-verify.md`, `csp-security-guide.md`, `csp-spine.test.ts`, `live-worker-proof.ts` (C).
- #810's completion owner stays csp-embed-notes; csp-finds-fonts-and-outputs carries #825 only (one owner per report; C's sources point not taken).

Landed since: Q1's font discovery, Q2's fixed outputs and the removal of `font_delivery_path` landed in a0b0d4ef78 (leaf csp-finds-fonts-and-outputs, issues/closed). This leaf owns the remaining "after N3" parts.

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

Exclusions from these decisions: the parity half of gate-registration belongs to parity-mockup-scope; signpost picks for #795, #848, #855, #856, #858 do not apply here.

/home/ivan/.akrogon/releases/dbd2bc02cb7c63076db2b6d55967f0fe078765b5/skills/chart-issues/assets/standing-design.md

How the lines apply here: compile output and freshness verdicts have one right answer, so the CSP tests are the proof. The `data:` rule gets one passing case and one refusing case. The runner criterion uses a fixture project in the existing gate tests. No client note is copied: fixtures use synthetic sources. No model choice and no paid call.

## Leaf architecture

Owned:
- `_shared/libraries/csp/discovery.ts` (embed notes), `scripts/write-policy.ts` (removed flag, `data:` for font), `dev-build-astro/scripts/verify-csp-freshness.ts` (removed flag, discovered inputs counted), `dev-build-astro/scripts/build-entry.ts` (no `--embed`)
- `verification-gates.json` (one entry), `phases/post-build-gate.md` (the pre-check, the build-entry sample block, the checklist line), `whole-skill-default.md` (its `--embed` lines and checklist line), and the callers named in the brief (B)
- tests: `csp-compiler.test.ts`, `csp-spine.test.ts`, `live-worker-proof.ts`, `csp-build-materialization.test.ts`, `gate-route-binding-replay.test.ts`, `gate-route-binding-live-list.test.ts`, `gate-input-sources.test.ts` (B), `one-gate-path.test.ts`

Interfaces:
- `discovery.ts` header reserves embed discovery for this leaf. `discoverFontDeliveryNotes` is the pattern: found by name inside the project, in stable order.
- `write-policy.ts` `REMOVED_FLAGS` already exits 2 naming a removed flag. `embedContributions` fails through `fail(filePath, ...)` and maps `source` through `urlOrigin`, which rejects `data:`.
- `csp/directive-model.ts` `REQUEST_KINDS`: script, stylesheet, image, font, fetch, iframe, form.
- The walk diff (Buffalo `git diff stash@0^1 stash@0`, read only) is the reference. Main drifted under it (`headers-cache-region`, `discovery.ts`), so the fix is rewritten on main, not applied byte for byte.
- Freshness reads `dist/.build-origin.json`, which the build entry writes. The runner runs after the build.
- `build-entry.ts` `parseArgs` stores any `--flag value` in `singles` silently. `halt` prints `HALT: <code>: <detail>` and exits 1. (B,C)
- `one-gate-path.test.ts` criterion 6 is edited by both gate leaves. The second to land reruns the gate-binding suite on the merged registry. (B,C)

Exclusions:
- other routes for the freshness gate (`forms_path` is bound only on build-verify): the `default` and page-assembly-finalize routes lose the freshness pre-check, a stated cut (B)
- refusing every unknown build-entry key. Known residual: on the `default` and page-assembly-finalize routes, a mistyped build-entry flag is still stored and ignored, and no gate catches it (B)
- `data:` for other kinds (data-font.md)
- the variant parity step and entry (parity-mockup-scope)

Open for the plan:
- Which walk embed tests to carry over from the Buffalo diff (`csp-compiler.test.ts` "csp-embed-*.json in the project root contributes without a flag; another name does not").
