# Intake: truthful-gates

## Scope

K5: every reported gate is deleted with its layer or reports the truth: no success with nothing checked, no false failure, CSP finds its own inputs and output paths, parity checks only what the mockup owns, the Tailwind guide compiles on v4.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#812
- GitHub: Tamdoma/tamdoma-framework#813
- GitHub: Tamdoma/tamdoma-framework#814
- GitHub: Tamdoma/tamdoma-framework#824
- GitHub: Tamdoma/tamdoma-framework#809
- GitHub: Tamdoma/tamdoma-framework#810
- GitHub: Tamdoma/tamdoma-framework#825
- GitHub: Tamdoma/tamdoma-framework#811
- Operator: 2026-11-22 /chart-issues message in door t1xr

## Source: Tamdoma/tamdoma-framework#812

# run-verification-gates.ts --handoff printed "gates recorded" and exited 0 on an apply-change route where no gate applies

Source: Tamdoma/tamdoma-framework#812
URL: https://github.com/Tamdoma/tamdoma-framework/issues/812

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.

## Observation

Buffalo Exterminators, dev-build-astro route `apply-change`, 2026-11-21.

- `run-verification-gates.ts --handoff` exited 0 and printed "gates recorded" (dev-build-astro logs `2026-11-21-cacb9df6-…md:41` and `2026-11-21-eb12fe58-…md:48`).
- No gate ran through it. All 19 gates in `dev-build-astro/verification-gates.json` bind to routes `default`, `build-verify` or `page-assembly-finalize`. None binds `apply-change`.
- In the `cacb9df6` run the agent ran the 19 gates by hand first (`:39`). The runner's line would read the same if it had not.

## Location

- `.claude/hooks/scripts/run-verification-gates.ts:120-125`: `unrecordedGates` lists only gates whose binding matches the route.
- `run-verification-gates.ts:187-194`: with `missing` empty, it prints "gates recorded for attempt …" and returns 0. The "executed: …" part is just left off when nothing ran.
- `.claude/hooks/infrastructure/verification-gates.ts:404-407`: `gateBindingMatches` returns false for a route not in `gate.routes`.
- `.claude/skills/dev-build-astro/verification-gates.json`: 18 gates on `default`, `build-verify`, `page-assembly-finalize`, 1 on `build-verify`.

## Reproduction

1. Dispatch dev-build-astro with route `apply-change`.
2. Run `bun .claude/hooks/scripts/run-verification-gates.ts --handoff <handoff>`.
3. It prints "gates recorded" and exits 0. No gate ran.

Frequency: every apply-change dispatch, and any route no gate binds.

## Expected behavior

When no gate applies to the route, the runner says so and names the route. It does not print the same success line as a real gate run.

## Urgency

Low to medium. It breaks nothing by itself. It hides that an edit to a built site was not verified.

## Suspected cause

Supported hypothesis: the runner treats "no unrecorded gates" as success. With zero applicable gates, the missing list is empty, so it reaches the success print (`run-verification-gates.ts:191-194`).

Whose view: agent and both consultants. Claude Fable cites `:208-210`. The file has 199 lines. The success print is at `:191-194`.

Files read: `run-verification-gates.ts:115-130,178-199`, `verification-gates.ts:398-410`, `verification-gates.json` (route bindings counted), dev-build-astro logs `cacb9df6` and `eb12fe58`.

Not inspected: `executeVerificationGates` and `resolveGateApplicability`. Whether `apply-change` should bind gates is a design question I did not look at.

Related reports:
- Tamdoma/tamdoma-framework#646 (closed): nav-closure exited 0 with "closure not asserted" when nothing was checked. Same class (pass with nothing checked), different script.
- Tamdoma/tamdoma-framework#691 (closed): gate run recorded under the wrong phase. Different mechanism.
- Searched "run-verification-gates", "gates recorded", all states, limit 8.

## Source: Tamdoma/tamdoma-framework#813

# Architecture Check 16 reported "missing import" for a component imported as `import X, { type Y } from './X.astro'`

Source: Tamdoma/tamdoma-framework#813
URL: https://github.com/Tamdoma/tamdoma-framework/issues/813

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.

## Observation

Buffalo Exterminators, dev-build-astro, 2026-11-21.

- The first gate run failed only architecture Check 16: `about-us: missing import for comp-section-client-gallery`.
- The import was there. A gallery srcset fix had changed it to `import X, { type Y } from` the component file.
- The agent split it into a default import and a separate `import type { GalleryPhoto }`. Check 16 then passed. The build output did not change (dev-build-astro log `2026-11-21-bd656dff-…md:33`).

## Location

- `.claude/skills/dev-build-astro/scripts/lib/architecture/composition-page-map-resolver.js:97`: `/import\s+(\w+)\s+from\s+['"]([^'"]+\.astro)['"]/g`.
- `.claude/skills/dev-build-astro/scripts/lib/architecture/composition-checks.js:96`: Check 16, which uses the resolver.

## Reproduction

1. In a page file, import a section as `import SectionX, { type Item } from '../components/SectionX.astro';`.
2. Run the architecture-compliance gate with composition maps.
3. Check 16 reports `missing import for <comp-id>`.

Frequency: any page that imports a default component and a named type from the same `.astro` file in one statement.

## Expected behavior

Check 16 accepts any valid import of the component, including a default import combined with named or type imports.

## Urgency

Low. It blocks the gate with a false failure. The workaround is to split the import.

## Suspected cause

Supported hypothesis: the regex at `composition-page-map-resolver.js:97` requires `from` right after the default name. `, { type Y }` between them stops the match, so the import is not found.

Whose view: agent and both consultants.

Files read: `composition-page-map-resolver.js:90-105`, `composition-checks.js` reference to the resolver, dev-build-astro log `bd656dff`.

Not inspected: multiline imports and `import * as` forms, which the same regex also misses by reading.

Related reports:
- Tamdoma/tamdoma-framework#758 (closed): Check 16 did not follow the shared layout a page renders. Same check, different cause.
- Searched "check 16 import", "composition-page-map-resolver", all states, limit 8.

## Source: Tamdoma/tamdoma-framework#814

# Raw markdown quote markers (`> "..." >`) showed on a built page and the blocking markdown-leak-dist gate passed

Source: Tamdoma/tamdoma-framework#814
URL: https://github.com/Tamdoma/tamdoma-framework/issues/814

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.

## Observation

Buffalo Exterminators, dev-build-astro, 2026-11-21.

- `/locations/buffalo-ny/amherst` showed the services-grid intro as `working: > "..." >`. The `>` signs are markdown blockquote markers. They were in the built HTML as `&gt;` (test-verify log `2026-11-21-3758b46d-…md:109`, finding F8).
- The blocking `markdown-leak-dist` gate passed on that build.
- The site fix was in the component: the section head flattened a blockquote to inline text. It now renders the field as full markdown (dev-build-astro log `2026-11-22-04f5c5ef-…md`, item 18).

## Location

- `.claude/skills/_shared/libraries/markdown-leak-walker/index.js:6-15`: `LEAK_PATTERNS`. It has bold, italic, link, heading, inline code, image, table and HTML comment patterns. It has no blockquote pattern.
- `.claude/skills/dev-build-astro/verification-gates.json:44-50`: the `markdown-leak-dist` gate. Its description lists a subset of those tokens and no blockquote marker.

## Reproduction

1. Put a markdown blockquote (`> "quote"`) in a field that a component renders inline (through `mdInline()` or plain text).
2. Build and run `markdown-leak-dist`.
3. The page shows `> "quote"`. The gate passes.

Frequency: any writer field holding a quote that a component renders inline.

## Expected behavior

A blockquote marker left in visible page text fails `markdown-leak-dist`, whether it starts the line or sits mid-line as here. Ordinary text such as a breadcrumb "Home > Services" does not fail.

## Urgency

Medium. Visitors see raw markdown. The gate built to stop that does not catch this token.

## Suspected cause

Supported hypothesis: `LEAK_PATTERNS` (`index.js:6-15`) has no blockquote rule, so a leaked `>` marker is never matched.

Whose view: agent and AGY Neon (bv25 F187).

Files read: `markdown-leak-walker/index.js:1-22`, `verify-markdown-leak.js:1-30`, `verification-gates.json:44-50`, test-verify log `3758b46d` line 109.

Not inspected: the walker's text-extraction step, to see whether `&gt;` is decoded before matching.

Related reports:
- Tamdoma/tamdoma-framework#755 (closed): `markdown-leak-dist` false italic-leak on `(*)` markers. Same gate, opposite problem.
- Searched "markdown leak blockquote", "markdown-leak-dist", all states, limit 8.

## Source: Tamdoma/tamdoma-framework#824

# verify-content-specimen.js fails every build because design-create-components never writes the comp-rich-text wrapper it requires

Source: Tamdoma/tamdoma-framework#824
URL: https://github.com/Tamdoma/tamdoma-framework/issues/824

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.

## Observation

Buffalo Exterminators, build-verify, 2026-11-22.

- Every build-verify and site round on this site ran `verify-content-specimen.js` and got exit 1: `ERROR: no comp-rich-text wrapper found (expected id="comp-rich-text")`. The latest is `.spec/workspaces/website/logs/development/dev-build-astro/2026-11-22-9e62e00c-129b-41d5-ab55-a3e54cbd49b7.md:65`.
- Each run logged it as a known gap and moved on, because it is not one of the 19 registry gates.
- The site's component library (`.spec/workspaces/website/deliverables/design/components/buffalo-exterminators/_component-library.html`) has 0 matches for `comp-rich-text` and 0 for `content-specimen`.
- No file under `.claude/skills/design-create-components/` mentions `comp-rich-text` or `content-specimen`.
- AGY Neon flagged it (bv28 F303).

## Location

- `.claude/skills/dev-build-astro/scripts/verify-content-specimen.js:54-66`: requires `id="comp-rich-text"` and a `content-specimen` div.
- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md:207-213`, also `fidelity-gate.md` and `whole-skill-default.md`: run it whenever `component_library_path` is provided.
- `.claude/skills/design-create-components/`: the producer of the library never writes that wrapper.

## Reproduction

1. Build any site whose component library came from design-create-components.
2. Run the post-build subroutine checks.
3. `verify-content-specimen.js` exits 1.

Every build on this site.

## Expected behavior

The check and the component library producer agree. A library made by design-create-components passes, or the check is not run.

## Urgency

Low. Nothing blocks. But a check that always fails trains every run to ignore a red result, and it hides a real specimen failure if one ever happens.

## Suspected cause

- Supported hypothesis (agent): the consumer check requires a library element the producer skill does not define.
- Files read: the files above.
- Not inspected: whether an older design-create-components version wrote `comp-rich-text`.
- Related reports: #805 mentions a thin-state specimen in the library, a different element. None found for this check. Searched Tamdoma/tamdoma-framework, all states, queries "comp-rich-text" and "verify-content-specimen", limit 5 to 8.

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

## Source: Tamdoma/tamdoma-framework#825

# The documented write-policy command writes _headers and csp-policy.json into website/website/ when output_path is relative

Source: Tamdoma/tamdoma-framework#825
URL: https://github.com/Tamdoma/tamdoma-framework/issues/825

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.

## Observation

Buffalo Exterminators, mini-blueprint build-verify runs, 2026-11-22.

- Three dev-build-astro runs ran the CSP compile as `write-policy.ts --project website ... --out-headers website/public/_headers --out-policy website/csp-policy.json`, all with exit 0 (`.spec/workspaces/website/logs/development/dev-build-astro/2026-11-22-871ba43a-5b14-4856-a6f9-7f9ee346a0a2.md:28`, `2026-11-22-57ea7ccb-0c1d-4ba5-974d-061bdde67b9f.md:28`, `2026-11-22-9e62e00c-129b-41d5-ab55-a3e54cbd49b7.md:28`).
- The writer resolves a relative output path against `--project`, so these runs wrote `website/website/csp-policy.json` and `website/website/public/_headers`, a stray folder, and left the real `website/csp-policy.json` and `website/public/_headers` untouched.
- The next build-verify (3128a1c0) found the stray folder by chance. No check reported it.
- No visible harm this time: the stray files are byte-identical to the real ones because the policy had not changed.

## Location

- `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts:468-470`: `resolveOutput` resolves a relative `--out-headers` or `--out-policy` against the project root. Relative input flags resolve the same way (`:481`).
- `.claude/skills/dev-build-astro/subroutines/phases/setup.md:88`: the documented command passes `[output_path]` to `--project` and also writes `--out-headers [output_path]/public/_headers --out-policy [output_path]/csp-policy.json`. When `output_path` is relative, as a worker writes it from the handoff's `/website`, the folder name appears twice.

## Reproduction

1. From the repo root run `bun .claude/skills/_shared/libraries/csp/scripts/write-policy.ts --project website --out-headers website/public/_headers --out-policy website/csp-policy.json`.
2. The files land in `website/website/`, with exit 0.

Seen in 3 runs on this site.

## Expected behavior

The documented command writes the real `_headers` and `csp-policy.json` whether `output_path` is absolute or relative, or the writer refuses an output path that resolves outside the expected place.

## Urgency

Low now, higher when the policy changes. A run of this form that adds a CSP source writes the new header to the stray folder and the build copies the old `public/_headers`. `verify-csp-freshness.ts` should then report `HEADERS_STALE`, so the build fails late instead of shipping. Workaround: pass absolute output paths.

## Suspected cause

- Supported hypothesis (agent): the documented command and the writer's path rule disagree. The document repeats `[output_path]` in both flags, and the writer joins relative outputs to the project.
- Files read: the files above and the three build logs.
- Not inspected: whether other callers (`fidelity-gate.md`, emdash setup) use the same form.
- Related reports: #810 (CSP compile dropped sources, a different defect). None found for path doubling. Searched Tamdoma/tamdoma-framework, all states, queries "write-policy out-headers", "website/website" and "relative path project write-policy", limit 5 to 8.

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

## Source: operator 2026-11-22 /chart-issues

I just pulled a bunch of issues. Right now, we're only going to focus on the ones that are coming from the Buffalo Exterminators repository. These are the systemic framework issues. You need to get all of them, consolidate them, and categorize them, find the actual systemic problems, and then chart them out. You will use two consultants. Slot B will be Claude Code Fable 5.2 High Effort, and Slot C will be AGY Neon High Effort. Your task and the consultant's task is to find systemic problems, simplify the bad parts, and make sure that the framework is as efficient, as cheap, and as fast as possible. Full autopilot mode, even the signposts. After every chart, nudge the w-framework watcher agent to start the process.

## Agent findings

See CHART.md and the opening map under the page-data-by-script chart, slots/map-A.md, map-B.md, map-C.md (2026-11-22).
