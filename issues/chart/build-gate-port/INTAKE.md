# Intake: build-gate-port

## Scope

Split from parked-needs at its shared opening map, 2026-12-03 (A, Full autopilot). Reports: Tamdoma/tamdoma-framework#809, Tamdoma/tamdoma-framework#810, Tamdoma/tamdoma-framework#811. Destination repo: framework. Base: truthful-gates/slots/leaves/parity-mockup-scope, csp-embed-notes, tailwind-v4-guide (waiting on N3 since 2026-11-22; N6 supplies it).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#809, Tamdoma/tamdoma-framework#810, Tamdoma/tamdoma-framework#811
- Operator: 2026-12-03 door messages (needs answers and switch-on), copied from parked-needs/INTAKE.md

## Source: operator 2026-12-03 door messages

Needs answers: "n5 - they're already there. I approve the buffalo-live-readback | n6 - they seem to be good, but you can always check if they need to be improved | n7 no test deploys, do your best | n8 yes, allowed | n9 - agents can read other people's folders for this particular task."

N8 follow-up: "try doing it without me, pleas"

Switch-on, answering A's question "Should I start the chart pass for #795, #809 to #811, #848, #855, #856 and #858 now, on Full autopilot with B and C?": "yes, go full autopilot"

## Source: Tamdoma/tamdoma-framework#809

# Variant parity could not pass on a composed and client-reviewed site: it failed on scrollbar gutter, section order and height, runtime state classes, phone scenarios and stale footer selectors, and crashed on one failed click

Source: Tamdoma/tamdoma-framework#809
URL: https://github.com/Tamdoma/tamdoma-framework/issues/809

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site. This walk (2026-11-21) fixed items 1 to 7 in the local framework files, in the uncommitted diff described under Suspected cause. That fix becomes canonical in the framework after the operator verifies the walk's results.

## Observation

Buffalo Exterminators, post-build gate, 2026-11-20 and 2026-11-21. `verify-variant-parity.ts` failed on a correct build for these reasons:

1. Every section was 15px narrower at 360 and at 1440. The mockup measures 360 in a 360 viewport, while the kit's `scrollbar-gutter: stable` still takes 15px in dist.
2. Section `y` and `height` differed because compositions set section order and content sets height. Parity failed every one.
3. Sections the mockup lacks failed as "extra in dist". Block components carry `data-section` too.
4. Runtime state classes in the manifest (classes a script adds later) failed `code-selectors` because they match nothing after load, on the mockup too.
5. Phone-only scenarios ran at 1440px. The record put `viewport` inside action `args`, and the checker ignored unknown `args` keys without a word.
6. One failed click threw out of the whole run. Actions had no timeout.
7. A reveal scenario scrolled to a fixed `y` (`_motion-record.json` has `"y": 400`, `500`, `1000`). After section order changed, the target was not in view at that `y`.
8. A client-review footer redesign changed `SiteFooter.astro` but not `_variant-code/`. `code-selectors` failed on `.footer-top` and `.offices` from the old footer.

Evidence: the dev-build-astro parity runs of this walk and the consultant reviews (Claude Fable, AGY Neon).

## Location

All line numbers are at HEAD of this repo, before the local fix.

- `.claude/skills/dev-build-astro/scripts/verify-variant-parity.ts:124`: compares `x`, `y`, `width`, `height`.
- `verify-variant-parity.ts:130`: fails every "extra" dist section.
- `verify-variant-parity.ts:247`: every manifest selector must resolve in dist after load.
- `verify-variant-parity.ts:176-183`: actions run with no timeout and no catch. `scroll` uses `args.y` as given.
- `verify-variant-parity.ts:235,261`: one context at 1440x900. No per-scenario viewport.
- `.claude/skills/dev-build-astro/subroutines/phases/tailwind-setup.md:53`: `scrollbar-gutter: stable`.
- `.claude/skills/design-create-components/kit/contracts.md:260-310`: `_variant-code` and `_motion-record.json` schemas.

## Reproduction

Run the post-build gate on any site that carries `_variant-code/` and whose composition reorders or adds sections. Run `bun run test:variant-parity` at HEAD with the six new fixtures from the local diff. They fail.

Frequency: every site with `_variant-code/`. It blocks build-verify. It does not ship a defect.

## Expected behavior

Parity checks only what the mockup owns: carried code, horizontal layout of shared sections, motion and visibility. A wrong motion record or an action error fails one named scenario. A site component change that leaves `_variant-code/` stale is caught with a message naming its owner.

## Urgency

High. It blocks the gate on every composed site until fixed upstream. A framework update will also stop on these local edits.

## Suspected cause

Supported hypothesis: the checker and the contract treat `dist/` as a frozen desktop copy of the mockup with static classes only. Compositions, content, client review and the kit's own CSS all legally change things it checks.

Local fix (uncommitted, `git --no-pager diff`): 5 tracked files changed plus 6 new fixture folders.

- `verify-variant-parity.ts` (107 lines changed):
  - An init script resets `html { scrollbar-gutter: auto }` on both pages in every context.
  - `layout-<w>` fails only on missing sections and `x`/`width`. `y`, `height` and dist-only sections become notes.
  - `code-selectors` requires only selectors that match on the mockup after load. The rest are listed in a note.
  - Scenario `viewport` is honored (`page.setViewportSize(sc.viewport ?? VIEWPORT)` before load).
  - Unknown action types and unknown `args` keys fail the scenario by name.
  - Each action gets a timeout from the scenario deadline. A Playwright `TimeoutError` becomes that scenario's failure.
  - The header doc states what parity owns.
- `design-create-components/kit/contracts.md`: adds `scenarios[].viewport`, lists allowed `args` keys, and says a reveal scroll uses empty `args`. `args.y` is only for page-level effects.
- `design-create-components/subroutines/build/component-construction.md:179`: set `viewport` when the target shows only below a breakpoint.
- `dev-build-astro/subroutines/phases/post-build-gate.md:100`: states parity scope. Section order, set and height belong to compositions and content.
- Fixtures: `fail-layout-box` now fails on `x`. New: `composition-owned-changes`, `fail-action-hidden`, `fail-missing-selector`, `fail-unknown-action-arg`, `mobile-viewport-scenario`, `state-class-unmatched`.

Not covered by the local fix: item 8. Nothing ties a client-review change to a site component back to `_variant-code/` (`MC:260-264` makes design-create-components its owner). The current manifest no longer lists `.footer-top` or `.offices`. I did not confirm how it was updated.

Whose view: agent and both consultants. AGY Neon includes item 8 in this group. Claude Fable puts item 8 under "an approved change lives in one layer only".

Files read: the diff of all files above, `verify-variant-parity.ts` at HEAD (lines cited), `tailwind-setup.md:50-54`, `_motion-record.json`, `_variant-code/manifest.json`.

Not inspected: I did not run `bun run test:variant-parity`. `apply-site-annotations.md` (the client-review step Neon cites).

Related reports:
- Tamdoma/tamdoma-framework#141 (closed): background parity could not pass on templates with conditional sections. Earlier case of the same class.
- Tamdoma/tamdoma-framework#579 (closed): parity self-test flake on a fixed 300 ms wait. Different mechanism.
- Searched "variant parity", "verify-variant-parity", "motion record scenario", "_variant-code", all states, limit 8.

## Source: Tamdoma/tamdoma-framework#810

# A build-verify CSP compile on a mini-blueprint walk dropped the font and embed sources and still exited 0

Source: Tamdoma/tamdoma-framework#810
URL: https://github.com/Tamdoma/tamdoma-framework/issues/810

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site. This walk (2026-11-21) fixed the embed part in the local framework files, in the uncommitted diff described under Suspected cause. That fix becomes canonical in the framework after the operator verifies the walk's results. The font part is not fixed.

## Observation

Buffalo Exterminators, client-review mini-blueprint, build-verify, 2026-11-21 (dev-build-astro log `2026-11-21-561facb2-…md:22-26`).

- The pre-build CSP compile ran `write-policy.ts --analytics --forms`. It had no `--font-delivery`, because the handoff had no `font_delivery_path`, and no `--embed`, per the contract. It exited 0.
- The new header dropped three pairs: `style-src https://fonts.googleapis.com`, `font-src https://fonts.gstatic.com`, `frame-src https://www.google.com`.
- The agent restored `csp-policy.json` and `public/_headers` from the previous copies. The freshness check then reported `CSP_STALE`.
- The docs disagreed. `phases/setup.md` said to pass one `--embed` per note. `phases/build-verify.md` said "never pass `--embed`".

## Location

At HEAD of this repo:

- `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts:377-394`: `collectContributions` adds only the inputs the caller passes.
- `.claude/skills/dev-build-astro/scripts/verify-csp-freshness.ts:148-157`: same inputs.
- `.claude/skills/dev-build-astro/subroutines/phases/build-verify.md:138`: "never pass `--embed`". `phases/setup.md:88` said to pass one per note.
- `.claude/skills/admin-design-mini-blueprint/SKILL.md:133`: a phase's `inputs` are "Planner-known inputs only".
- `.claude/workspaces/website/blueprints/local-business-website.md:234`: the full blueprint's build-verify handoff carries `font_delivery_path`.

## Reproduction

1. Have a site with `_font-delivery.json` and a `csp-embed-*.json` note.
2. Run build-verify from a mini-blueprint whose phase `inputs` omit `font_delivery_path`.
3. The compile drops the font and embed origins and exits 0.
4. The freshness check later reports `CSP_STALE`, or the narrower policy ships if the record was rewritten.

Frequency: every targeted walk on a site with hosted fonts or an embed.

## Expected behavior

The CSP compile includes every contribution the project has, or fails when one is missing. It never exits 0 with a narrower policy because a caller left out a path.

## Urgency

Medium to high. It blocks build-verify with `CSP_STALE`, or ships a policy that blocks fonts or embeds.

## Suspected cause

Supported hypothesis: the policy is built only from paths the caller passes. A missing path gives a narrower policy and exit 0. Two callers got it wrong:

- Embeds: `build-verify.md` forbade `--embed` while `setup.md` required it.
- Fonts: the mini-blueprint planner passes planner-known inputs only (`admin-design-mini-blueprint/SKILL.md:133`). It left out `font_delivery_path`, which the full blueprint carries (`local-business-website.md:234`).

Local fix for embeds (uncommitted, `git --no-pager diff`, 8 files +86/-83, plus the CSP pre-check paragraph in `post-build-gate.md`):

- `write-policy.ts`: new `findEmbedNotes(project)` reads every `csp-embed-*.json` directly in the project root, sorted. `collectContributions` uses it. The `--embed` flag is removed.
- `verify-csp-freshness.ts`: uses `findEmbedNotes` the same way. `--embed` is removed.
- `phases/setup.md`, `phases/build-verify.md`, `post-build-gate.md`, `libraries/csp-security-guide.md`: drop `--embed` and say notes are found by file name.
- `.claude/hooks/tests/csp-compiler.test.ts`: new tests "csp-embed-*.json in the project root contributes without a flag; another name does not" and "--embed is an unknown argument and exits 2".
- `.claude/hooks/tests/csp-spine.test.ts` and `fixtures/csp-spine/scripts/live-worker-proof.ts`: updated to the flagless form.

Not covered by the local fix: the font path. A caller that omits `--font-delivery` still gets a narrower policy and exit 0.

Whose view: agent and both consultants.

Files read: the diffs above, `write-policy.ts` and `verify-csp-freshness.ts` at HEAD (lines cited), `admin-design-mini-blueprint/SKILL.md:128-136`, `local-business-website.md:234`, dev-build-astro log `561facb2`.

Not inspected: the restore rule code (`build-verify.md:140` per Fable). Why the mini-blueprint phase lacked `font_delivery_path` beyond the planner rule. I did not run the CSP tests.

Related reports:
- Tamdoma/tamdoma-framework#246 (closed): forms contributions missed hosts. Different input.
- Tamdoma/tamdoma-framework#175 (closed): deploy CSP copied only from analytics-config. Earlier case of a missing contribution source.
- Searched "csp embed", "font_delivery_path", "CSP_STALE", all states, limit 8.

## Source: Tamdoma/tamdoma-framework#811

# Section headings rendered small and dark because the typography plugin's .prose beat the carried mockup .prose and .h2, and the guide's @layer utilities role classes cannot take variants in Tailwind v4

Source: Tamdoma/tamdoma-framework#811
URL: https://github.com/Tamdoma/tamdoma-framework/issues/811

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site. This client-review walk (2026-11-21) fixed it on the Buffalo Exterminators site. That fix becomes canonical in the framework after the operator verifies the walk's results.

## Observation

Buffalo Exterminators, Tailwind v4 site, 2026-11-21.

- On the home page and about page, section headings inside a `prose` wrapper rendered small and dark instead of the mockup `.h2` style (browser review tile `home/1440-02.png`).
- The wrapper class `prose` comes from the carried mockup styles (`website/src/styles/variant.css:73-74`). The same class name belongs to the Tailwind typography plugin, registered at `website/src/styles/app.css:5`. The carried styles load in the components layer (`app.css:7`).
- The site had to define the role text classes with `@utility` so variant forms such as `prose-headings:text-role-heading` compile. Its comment says so (`website/src/styles/app.css:181-186`).

## Location

- `.claude/skills/dev-build-astro/libraries/tailwind-integration.md:9`: "custom utilities inside `@layer utilities`".
- `tailwind-integration.md:73-88` (Runtime Binding, from line 70): surface and `text-role-*` classes defined as plain rules inside `@layer utilities`.
- `tailwind-integration.md:123`: the guide then uses them with a variant (`prose-headings:text-role-heading`, `prose-a:text-role-link`).
- `tailwind-integration.md:124`: register `@tailwindcss/typography` when prose classes use `prose`.
- `.claude/skills/dev-build-astro/subroutines/phases/tailwind-setup.md:52`: carried `variant.css` is imported into `layer(components)`.

## Reproduction

1. Follow `tailwind-integration.md:73-88` in a Tailwind v4 project and use `prose-headings:text-role-heading` as line 123 says. The variant class does not compile.
2. Carry a mockup that defines its own `.prose` and `.h2`, register the typography plugin, and import the carried CSS into `layer(components)`.
3. A heading inside `.prose` takes the plugin's `.prose h2` style instead of `.h2`.

Frequency: the variant failure, every site that follows line 123. The `prose` clash, sites whose mockup uses a class named `prose`.

## Expected behavior

Guide CSS compiles in Tailwind v4 with the variants the guide itself uses. A carried mockup heading style is not overridden by the typography plugin.

## Urgency

Medium. Visible styling defects that no gate catches.

## Suspected cause

Supported hypothesis: the guide gives Tailwind v3 patterns. In Tailwind v4 a class used with a variant must be registered with `@utility`, not written inside `@layer utilities` (`tailwind-integration.md:73` vs `:123`). The plugin's `.prose` rules sit in the utilities layer, above carried styles imported into `layer(components)` (`tailwind-setup.md:52`), so `.prose h2` beats `.h2`.

The cascade part is inferred from the CSS. I did not inspect the computed style in a browser.

Whose view: agent and both consultants.

Files read: `tailwind-integration.md:66-126`, `tailwind-setup.md:50-54`, `website/src/styles/app.css:1-10,176-186`, `website/src/styles/variant.css:70-76`.

Not inspected: the built CSS, the Tailwind v4 `@utility` docs, `SectionAboutStory.astro` and `SectionPreventionPlans.astro` wrappers.

Related reports:
- Tamdoma/tamdoma-framework#453 (closed): Check 12 never applied proseClasses. Different mechanism.
- Searched "tailwind prose", "layer utilities", all states, limit 8.

## Agent findings

- Shared opening map: parked-needs/slots/map-A.md, map-B.md, map-C.md, merged in map-merged.md, rebuttals map-rebuttal-B.md and map-rebuttal-C.md (2026-12-03, main 7277b65be1).
- Moved from CHART.md Fog 2026-12-03 (settled map findings, not open questions):
  - parked-needs map, agreed by A, B, C: the stash's verify-variant-parity.ts diff applies whole (stash base blob 74b30526 equals main); item 8 is a named-owner failure with one fixture; embed discovery lives in csp/discovery.ts; callers build-entry.ts and whole-skill-default.md lose `--embed`; `data:` for kind `font` only (M2a); every guide utility becomes `@utility`, surface classes included, proven by one compile test on Tailwind 4.3.3 with three devDependencies.
  - Pitfalls: the six parity fixtures came from a client walk and are made synthetic (P4); a site with only `_font-delivery.json` compiles with no font sources (P5); csp-embed-notes follows parity-mockup-scope because both edit post-build-gate.md (P8); a malformed embed note now fails every compile and its message names the file (B).
- P5 checked 2026-12-03: a set-up site has `<project>/font-delivery.json`, written by `dev-build-astro/subroutines/phases/font-setup.md` ("Write `project_path/font-delivery.json`"); Buffalo `website/font-delivery.json` exists. No leaf work.
