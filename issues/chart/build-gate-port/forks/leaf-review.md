# Leaf review corrections

## Question

Q1 · Which of slot B's and slot C's leaf-review points (slots/leaves-review-B.md, slots/leaves-review-C.md, 2026-12-03) change the three drafts, and how?

### Carries

- forks/gate-registration.md, forks/data-font.md, seed decisions #809 to #811, signposts (forks/signposts.md).

## Findings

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

## Taken
A's pick under Full autopilot, 2026-12-03, after the focused check (slots/final-shape-B.md, slots/final-shape-C.md). Not operator words.

Every item in Findings is taken, with these corrections from the check:

- P2 (B, C confirms): the binding source is the `required` entry in `phases/build-verify.md`, as `gate-input-sources.test.ts` `bindingViolations` reads it; the orchestrator resolves required inputs (`.claude/workflow/skill-dependencies.yaml` holds producers for `chosen_variant_path` and `component_library_path`). The four shipped blueprints (`local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`, `advertising-landing-page.md`) add `chosen_variant_path` to their development-build-verify inputs with the `final.html` path they bind on development-page-assembly; `_template.md` is unchanged (`collectPhases` skips `_` files; `validate-handoff-schema.test.ts` lists it as an authorized skip). The plan confirms the producer entry resolves on the landing-page lane. Exclusions state that a build-verify handoff (landing page, Direct mode) with no mockup to resolve is refused at the handoff, loud, before the no-op.
- P7 (C): `dev-build-astro/SKILL.md` keeps `chosen_variant_path` under `inputs.optional` and only its description changes; `phases/build-verify.md` is the one place it becomes required.
- E1 (B): known residual stated in Exclusions: on the default and page-assembly-finalize routes, which lose the freshness check, a mistyped build-entry flag is still stored and ignored.
- T4 (B, C): the compile test also checks that the version in the guide's install line equals the installed `@tailwindcss/typography`; `tailwind-integration-reference.md`'s install line points to the guide.

Reason: each change makes a criterion meetable on main or removes a silent path (signposts 3a, 6a); A's two own picks (E1 narrow refusal, T4 pin in the guide) keep the leaves inside their reports' scope. Rejected: refuse every unknown build-entry key (B; wider than #810, residual stated instead); pin in `pattern-package.json` (installs the plugin on every site). No standing dissent.
