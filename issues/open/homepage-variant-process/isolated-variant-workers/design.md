# Design: isolated-variant-workers

## Binding decisions, verbatim

### forks/context-trim.md · K2-A
Operator 2026-09-23: "1a | 2a | 3a | 4a - do the prototyping yourself, or leave it for the lifecycle part | 5a |"

- K2-A: each worker gets a short functional contract and its own brief injected, with readable exact paths to brand facts, font delivery notes, homepage copy, navigation, assets and any re-skin reference. Motion and other references are read on demand. The batch wrapper's two-turn/allow-list rule changes so those reads work, one unit per worker is real, each worker sees only its own brief, and the direct whole-skill route follows the same isolation. Foreclosed: planner packs everything into unit specs (B).

### forks/context-trim.md · K3-A
Operator 2026-09-23: "1a | 2a | 3a | 4a - do the prototyping yourself, or leave it for the lifecycle part | 5a |"

- K3-A: no mandatory template. Functional needs move into the injected contract, useful wiring becomes an optional example, and the fixed layout rules in `variant-builder.md:178-200` are removed. Foreclosed: required shell (B).

### forks/context-trim.md · K4-A
Operator 2026-09-23: "1a | 2a | 3a | 4a - do the prototyping yourself, or leave it for the lifecycle part | 5a |"

- K4-A: before/after injected bytes per source, plus files loaded, token/cache usage, wall time and repairs, with variation judged on rendered pages and no byte target. Operator left the placement to A. A's choice: the in-session prototype run (e2e-proof) records the files it loads, usage and time for the new process, and the implementation leaf records before/after injected bytes, because the bytes only change when the skill files change. Foreclosed: bytes plus pass/fail only (B).

### forks/fable-review.md · V1-A
Operator 2026-09-23: "1a | 2a | 3a | 4a | 5a | 6a | effort chart: | 1a | 2a | Build: | 1a"

- V1-A: one self-contained HTML file per variant (`variant-NN-[slug].html`, motion CSS/JS inline), shared binary assets (logo copies, SVG textures, local fonts) in one sibling `assets/` folder referenced relatively. The assembler and content-verify globs ignore `assets/`. Evidence: generate-gallery.ts:14-17 lists top-level .html only. Other consumers are listed in slots/fable-review.md FB1. Foreclosed: folder per variant.

### forks/fable-review.md · V3-A
Operator 2026-09-23: "1a | 2a | 3a | 4a | 5a | 6a | effort chart: | 1a | 2a | Build: | 1a"

- V3-A: builders do not use a browser or run their own tests. This is enforced on the real execution path: the meta-batch slot carrier grants Bash (meta-batch-slot-1/SKILL.md:7) and inject-context strips worker frontmatter (inject-context.ts:227-238), so the worker's `[Read, Write]` alone does not enforce it (B D1). The shared review is the only browser pass. Foreclosed: builder self-testing.

### forks/fable-review.md · V6-A
Operator 2026-09-23: "1a | 2a | 3a | 4a | 5a | 6a | effort chart: | 1a | 2a | Build: | 1a"

- V6-A: the implementation's K4 record carries effective model and effort per worker. Prototype numbers are labelled high-effort (prototype/review/measurements.md). Savings are estimates (B D5).

### forks/motion-design.md · M1-A
Operator 2026-09-23: "1a | 2a - but it also gets created with variants. The variants are shown to the client, always (through Lens, look it up) | 3a | 4a"

- M1-A: the brief states what moves, why, what drives it and what makes it distinct. The builder invents the choreography. A small reference seeded from sources/motion-techniques.md (corrected per F15) plus the useful parts of the three engine files is loaded on demand, written as examples, never a menu. Native CSS/WAAPI first, an engine only where the builder justifies it. It grows when a run exposes a gap. Foreclosed: effect catalogue (B), no reference (C), technique quotas per brief.

### forks/motion-design.md · M2-A
Operator 2026-09-23: "1a | 2a - but it also gets created with variants. The variants are shown to the client, always (through Lens, look it up) | 3a | 4a"

- M2-A: the variant's own motion code carries forward through refine, components and build. The handoff records per section what moves, trigger, start/end states, dependencies and reduced-motion/touch behaviour. Browser parity check on the build. The no-duplicate-reveal-observer rule stays. Foreclosed: named presets (B), build reinterpretation (C).
  Operator addition: motion is authored in the variant stage, and every variant, motion included, always goes to the client through Lens. Checked: `dev-lens-connector/subroutines/connectors/publish.md:53` and `integrations/lens/README.md:133,141-145`: Lens mirrors the variant files as served HTML and injects its widget at serve time, so the client sees motion live. Constraints this puts on variants: relative references only (root-absolute rejected), allowed extensions only, mockup-host CSP is owned by Lens and was not inspected, and motion must not block the annotation widget (custom cursors, scroll locks, preloader overlays). `upload` is now in `integrations/lens/config.yaml:37`, so the blueprint note that publish halts with UPLOAD_COMMAND_UNAVAILABLE is stale. Carried to e2e-proof.

### forks/motion-design.md · M4-A
Operator 2026-09-23: "1a | 2a - but it also gets created with variants. The variants are shown to the client, always (through Lens, look it up) | 3a | 4a"

- M4-A: signature motion works on every agreed browser. Native where supported, chosen by capability, a compatible JS path elsewhere (today Firefox stable lacks `animation-timeline`, MDN BCD read 2026-09-23). Reduced motion and failed JS leave all content visible. Foreclosed: static page for unsupported browsers (B).

### forks/client-fonts.md · T2-A
Operator 2026-09-23: "1a | 2a | 3a | 4a"

- T2-A: with no client fonts, each variant chooses its own as part of its direction. Supplied families and roles stay fixed, unspecified roles are free. The chosen variant's fonts and loading carry through refine, components and build (F19), no token rebuild, no pairing quota. Foreclosed: one design-system pair for all variants (B).

### forks/client-fonts.md · T3-A
Operator 2026-09-23: "1a | 2a | 3a | 4a"

- T3-A: each font carries a delivery note: family, faces used (with variable ranges and language coverage), source (local files, provider embed, Google, system) and license evidence. Local files when the license allows, provider embed when required, same faces in Lens and build. Build font setup, font check and CSP accept these sources. Verification adds focused Google, licensed-local, hosted-kit and system fixtures. Foreclosed: self-hosted only (B).

### forks/pre-selection-review.md · Correction (Lens testing dropped)
Operator 2026-09-23: "keep fable review, but remove the tests, forget about lens for now". Clarified by choice: "Lens testing only". Then: "I meant, lens testing only".

- P3-B's local Lens simulation (mimicked Lens prefix and widget) is removed. No Lens-specific check runs before or after upload. Variants still go to the client through Lens, and the Lens-safe output rules stay (relative paths, allowed file types, no custom cursor, scroll lock or preloader).
- P1-A and P2-A are unchanged.

Excluded here: Q1-A, Q3-A, Q4-A, K1-A, G1-A and the industry-bounds addition belong to variant-brief-planner. Q2-A, K5-A and T1-A belong to design-facts-only. P1-A, P2-A, V2-A, V4-A and V5-A (including the `repairs:` block and `reads.repair` on `design-variant-batch`) belong to rendered-variant-review. M2-A carry-through, the general CSS and script carry, M3-A and M4-A build parity belong to variant-code-carry. M2-A is copied here only for its operator addition (the Lens constraints on variants). T2-A carry-through, T3-A build side and T4-A belong to client-font-delivery. Only the per-variant font choice and delivery note are here. L1-A, L3-A and L4-A belong to landing-variant-route. Lens testing, the post-merge E2E, the Safari tester prerequisite, model and effort pins (`design-variant-batch/SKILL.md:7-8`, `design-create-mockup/SKILL.md:6-7`) and E1-E6 are excluded. (A)

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md
Interpretation:
- Tests: hook tests feed real hook stdin JSON through `pretool-bash-astro-init.ts` and `pretool-web-surface.ts` (`bun run hooks:selftest`). A batch fixture runs the real `make-batch-handoffs.sh`, `check-batch-reads.ts` and `inject-context.ts --render`. `direct-variant-route.test.ts` renders every direct-mode stage. No vanity tests. (B)
- Negative and edge cases: a missing or dangling `spec_path` fails at inject and at the read check. A sibling brief marker in a rendered context fails. A `design-variant-batch` agent is blocked on Bash and the browser MCP, including a child call that arrives before its dispatch is bound. Other batch workers, the main session and unrelated unbound agents with no pending variant dispatch are not blocked. (B)
- Known risk: while a claimed `design-variant-batch` dispatch is still unbound, any unbound agent in the same session is blocked on Bash and the browser. The window ends when the PostToolUse receipt binds the dispatch. The block message names the pending dispatch. (B)
- Declared vs effective: render-only runs start no model request, so `effective` is `unavailable`. When a real worker run exists, `effective` comes from that run's recorded usage and `evidence` names the file. (B)
- End-to-end artifact: non-browser. The real invocation is the handoff-generation plus render command. Artifacts go to `.temp/homepage-variant-process/isolated-variant-workers/`, and the check is the exit code. The generator's log dir is a `.spec` logs lane, because the generator rejects `.temp` log paths (`make-batch-handoffs.sh:121-124`). A live model build is not part of this leaf's check. The shared rendered review proves built variants. (B)
- Human prerequisites: none.
- Secrets: none.

## Leaf architecture
Owned surfaces:
- `.claude/skills/design-variant-batch/SKILL.md`: 2 (description), 13-20 (`batch` block: `libraries: []`, `inject.create`, `reads.create`; the `repairs` key and `reads.repair` belong to rendered-variant-review), 36-44 except 42 (Work section: injected brief, on-demand reads, no sibling reads, no second Read of the brief, write `output_path` plus `assets/variant-NN-*` text files). Not 7-8. (B)
- `.claude/skills/_shared/scripts/inject-context.ts`: the `Frontmatter.batch` type 27-32 (`inject?: {create?: string[]}`), the batch branch 146-156 and the batch render 208-215 (one `## Unit brief: <unit_id>` section per create item). (B)
- `.claude/skills/design-create-mockup/SKILL.md`: 4 (description), 77-82 (engine libraries become `libraries/motion-reference.md`), the engine-library `context_loading` entries 91-93, 97-104, 107, 110, 114-116, 120-122, 126-128, 131, 140-142, 149, then 159 (`units_per_agent_per_round: 1`), routes 176-182 and 187-190 (delete `homepage-variants`, keep `variant-planner`, add `variant-finalize`), 282 (template reference). The `landing-variants` route 183-186 belongs to landing-variant-route. (B)
- `.claude/skills/design-create-mockup/subroutines/build/variant-builder.md`: 1-297 rewrite. That covers the whole-assignments read 99-109, tokens and Google Fonts 122-126, variant-01 reference 128-135, animation tiers 137-156, mandatory template 158-160, bold aesthetic 162-174, fixed layout rules 178-200 (delete), reference mapping 210-216 (re-skin only), Google Fonts 223 and output 268-283. The one_of line 60 belongs to variant-brief-planner.
- `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-homepage-variants.md`: delete (1-351). This leaf is the only one that touches it. (A)
- `.claude/skills/design-create-mockup/kit/contracts.md`: 31-47 (token categories, Google URL), 49-57 (variant HTML requirements become the functional contract), 69-89 (per-variant checklist, including CDN resilience 78 and Google Fonts 84), 107 (page checklist CDN resilience).
- `.claude/skills/design-create-mockup/kit/pattern-mockup-template.html`: 1-224 (optional example, Google Fonts 8-9 removed).
- `.claude/skills/design-create-mockup/kit/quickref.md`: 6-8, 62-64.
- `.claude/skills/design-create-mockup/libraries/{motion-patterns,gsap-patterns,animation-strategy,variant-html-template}.md`: delete. New `.claude/skills/design-create-mockup/libraries/motion-reference.md`, seeded from `issues/chart/design-homepage-variants/sources/motion-techniques.md` (read only, corrected per F15 in `slots/motion-design-merged.md`), `prototype/input/motion-reference.md` and the useful parts of the three engine files.
- `.claude/skills/design-create-mockup/subroutines/build/page-builder.md`: 198, 242. `subroutines/finalize/page-assembler.md`: 208. These are references to the deleted `animation-strategy.md`, reworded so page mockups reuse the chosen variant's own code.
- `.claude/skills/design-create-mockup/subroutines/finalize/variant-assembler.md`: Step 2, 79-87 (glob only top-level `variant-*.html`, ignore `assets/`). This leaf alone owns Step 2. (A)
- New `.claude/hooks/infrastructure/enforcement/rules/variant-builder-no-browser.ts`. Register it in `.claude/hooks/infrastructure/enforcement/engine.ts` `RULE_PRIORITIES` (24-40). It reads `context.agentId`, resolves a bound dispatch with `resolveDispatchByAgent` (`hook-state-tracking.ts:230`) then `resolveDispatchIdentity` (`hook-state-tracking.ts:145-151`), and for an unbound agent checks the session's claimed, unbound slot dispatches (`claimSlotDispatch`, `hook-state-tracking.ts:112-131`). (B)
- `.claude/hooks/types/index.ts`: `EnforcementContext` 75-79 gains `agentId?: string`. `.claude/hooks/pretool/pretool-bash-astro-init.ts`: 133-144 and `.claude/hooks/pretool/pretool-web-surface.ts`: 22-29 pass the stdin `agentId` into the context. (B)
- New tests in `.claude/hooks/tests/`: the hook stdin test for the rule and `direct-variant-route.test.ts`. Update `.claude/hooks/checksums.json` if `hooks:verify` requires it. (B)
- `.claude/workflow/orchestrator/domain-routing.md`: 23 (the four direct-mode stages). `.claude/workflow/orchestrator/mini-blueprint-plan.md`: 16-27 (optional phase `route`) and 97-99 (a phase may name a declared route). (B)
- `.claude/hooks/tests/context-loading-coverage.md`: generated by `bun run hooks:verify`. Every leaf that changes `context_loading` commits the regenerated file. On a merge conflict, re-run `bun run hooks:verify` and commit its output. (A)
- `.claude/workspaces/website/blueprints/local-business-website.md`: 63-66 (phase list), 483-488 (phase table), 739-760 (Phase 4b section) except 743, 745-748 and 752, which belong to variant-brief-planner, and 71-73, which belong to rendered-variant-review. `national-brand-website.md`: 62-65, its table and 750-773 except 754, 756-759 and 765, and 70-72. `ecommerce-website.md`: 62-65, its table and Phase 4e 733-753 except 737, 739-742 and 746, and 70-72. (B)
- New fixture `.claude/skills/design-create-mockup/test/batch-fixtures/`: `manifest.yaml`, `_batch-assignments.yaml`, 3 briefs with unique markers (one lists a staged local font as available) and `objective.txt`. (B)
Interfaces:
- Manifest, the same literals as variant-brief-planner: envelope `blueprint` (repo-relative), `output_dir` (repo-absolute with a leading `/`) and `units[]`. Unit keys `unit_id`, `unit_type: variant`, `path: variant-NN-[slug].html` (relative to `output_dir`, the only rebased key), and repo-relative `spec_path`, `tokens_path`, `content_files`, `ia_path`, `asset_paths`, `reference_path`. (B)
- Generator command, the same literal as variant-brief-planner apart from the leaf name: `bash .claude/skills/_shared/scripts/make-batch-handoffs.sh <fixture>/manifest.yaml <fixture>/_batch-assignments.yaml .temp/homepage-variant-process/<leaf>/handoffs fixture__mockups 1 <fixture>/objective.txt .spec/testing/logs/homepage-variant-process mockups design-variant-batch`. (B)
- `batch.inject: {create: [spec_path]}` and `batch.reads.create: [tokens_path, content_files, ia_path]`. The injected section heading is `## Unit brief: <unit_id>`. (B)
- Brief path: `.spec/workspaces/[workspace]/context/design/[project]/unit-specs/variant-NN-brief.md`. Free Markdown with no fixed headings. The worker never parses it. (B)
- Variant output: `[output_path]/variant-NN-[slug].html` plus `[output_path]/assets/`. Every section has `data-section`. References are relative or scheme-qualified, never root-absolute. Files in `assets/` use only `.css .js .mjs .json .svg .png .jpg .jpeg .webp .gif .ico .woff .woff2 .ttf` and stay under 10 MiB each. No custom cursor, scroll lock or preloader overlay.
- Font delivery note in each variant `<head>`: `<script type="application/json" id="font-delivery">{"assets_root":"assets","fonts":[...]}</script>`. Each entry uses the shared schema below plus `chosen_by: client|variant`. Client entries copy `primitive.typography.client_fonts`. A variant-chosen font may be `google`, `system`, or a licensed local file or hosted kit its brief lists as available. A needed font that is not available is written with `access.status: missing`. (B)
  - `family`: string. `roles`: string[]. (B)
  - `faces`: `{weight_min: int, weight_max: int, style: normal|italic|oblique}[]`. (B)
  - `variable_axes`: `{tag: string, min: number, max: number}[]`. (B)
  - `language_coverage`: string[] of subset names, such as `latin` or `latin-ext`. (B)
  - `source`: `local|provider-embed|google|system`. (B)
  - `files`: `{path: string, weight_min: int, weight_max: int, style: normal|italic|oblique}[]`. `path` is relative to `assets_root`. (B)
  - `embed_url`: the exact embed URL, or null. (B)
  - `license_evidence`: string. (B)
  - `access`: `{status: granted|missing|not-needed, evidence: string, owner: client|operator}`. (B)
- Motion in the variant: inline `<style>` and `<script>` blocks. A capability check (for example `CSS.supports('animation-timeline: view()')`) picks the native path, with a JS path otherwise. Nothing hides content unless JS has run first. `prefers-reduced-motion: reduce` leaves content visible.
- Hook rule id `variant-builder-no-browser`. `EnforcementContext.agentId?: string`. (B)
- Blueprint phase names `mockups-prep`, `mockups`, `mockups-finalize`. Route names `variant-planner`, `variant-finalize`. Direct mode ends with test-audit `route: rendered-variants`. (B)
- `injected-bytes.json`: `{sources: [{name, base_bytes, after_bytes}], workers: [{unit_id, model: {declared, effective, evidence}, effort: {declared, effective, evidence}}]}`. `effective` is a value or `unavailable`. `evidence` is a path or null. (B)
Exclusions: the `repairs:` block and `reads.repair` on `design-variant-batch/SKILL.md` (line 42 and the repair keys) belong to rendered-variant-review. `variant-assembler.md` Steps 3 and 6 belong to rendered-variant-review, and Steps 1, 4, 5 and 7 belong to variant-brief-planner. The planner copies binaries into `assets/`. Carrying the chosen variant's CSS, scripts and motion through refine, components and build belongs to variant-code-carry. Build font setup belongs to client-font-delivery. The landing blueprint and the `landing-variants` route belong to landing-variant-route. The `rendered-variants` route and its subroutine belong to rendered-variant-review. (A)
Dependencies: blocked-by rendered-variant-review. `direct-variant-route.test.ts` renders the `rendered-variants` route, which that leaf adds. Other field names are fixed above and repeated literally in variant-brief-planner, rendered-variant-review, variant-code-carry and client-font-delivery. (B)
Credentials: none.
