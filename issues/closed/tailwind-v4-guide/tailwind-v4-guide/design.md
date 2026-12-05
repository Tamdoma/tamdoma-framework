# Design: tailwind-v4-guide

## Binding decisions, verbatim

### Seed decision #811 (issues/chart/build-gate-port/forks/seed-811.md)

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site. This client-review walk (2026-11-21) fixed it on the Buffalo Exterminators site. That fix becomes canonical in the framework after the operator verifies the walk's results.

seed decision from Tamdoma/tamdoma-framework#811, taken at import on 2026-11-22, not asked, decided by ivanjuras

Carried 2026-12-03 into parked-needs from its first chart; the decision section on the seed is byte-equal to this copy (checked at open, pull 2026-12-03T19:01:37Z). Taken stays taken.

### Tailwind guide, earlier chart (issues/chart/truthful-gates/forks/tailwind-guide.md)

A's pick under autopilot, 2026-11-22: one `@utility` block for the role classes in `tailwind-integration.md`; the reference file's duplicate block is deleted and points to it; the guide states `not-prose` on a carried heading inside a `.prose` wrapper. Reason: the lock makes the site's fix canonical, and A reads that fix as both parts (B D14, C 9 agree); one copy removes drift. Rejected: collision check at carry (adds a check, deletes nothing; B withdrew); layer move (breaks Check 23); kit CSS file (import behavior of `@utility` unproven). The leaf adds tailwindcss 4.3.3 and @tailwindcss/typography 0.5.20 as framework devDependencies for its compile proof.

### 2026-11-22 correction after the leaf review (../slots/leaves-review-B.md, ../slots/leaves-review-C.md)

A's corrections under autopilot.

- Each role and surface class the guide defines is its own `@utility` rule (one at-rule per class, as Buffalo's `app.css`); "one block" means one place in the guide (B T2). The test wraps the guide's block with `@import "tailwindcss"` and `@plugin "@tailwindcss/typography"`.
- Framework devDependencies: `tailwindcss` 4.3.3, `@tailwindcss/node` 4.3.3, `@tailwindcss/typography` 0.5.20 (B T1, C). `kit/pattern-package.json` pins `@tailwindcss/typography` 0.5.20 so sites install the version the proof ran (B T3).

The surface classes move to `@utility` by this chart's choice. Buffalo moved only the five `text-role-*` classes (consumer `website/src/styles/app.css`). (B)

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

Exclusions from these decisions: gate-registration and data-font do not apply; signpost picks for #795, #848, #855, #856, #858 do not apply here.

/home/ivan/.akrogon/releases/dbd2bc02cb7c63076db2b6d55967f0fe078765b5/skills/chart-issues/assets/standing-design.md

How the lines apply here: compile output has one right answer. The compile test is the proof and the red-first case (`@layer utilities` gives no variant). Charting compiled both forms on the pinned versions (seed-811.md `## Charting proofs`). No model choice and no paid call. Computed style in a browser is not proven: the plugin's heading rule carries `:not(:where([class~="not-prose"], ...))`, which the compile shows.

## Leaf architecture

Owned:
- `libraries/tailwind-integration.md`, `libraries/tailwind-integration-reference.md`
- one compile test under `.claude/hooks/tests/`
- root `package.json` devDependencies and the lockfile (A,B,C)

Interfaces:
- The framework repo has no tailwind packages installed today. The `cheap` check runs `bun install --frozen-lockfile`, so the lockfile changes with `package.json`.

Exclusions:
- Check 23's `variant.css` layer import (unchanged)
- a collision check at carry (rejected in tailwind-guide.md)
- `kit/pattern-package.json` and `kit/astro-baseline.mjs`: no typography pin, because the plugin is installed only when prose classes use `prose` (leaf-review.md T4)

Open for the plan:
- How the test finds the guide's block (a fenced block the guide marks), so the test reads the guide and never a hand-copied list.
