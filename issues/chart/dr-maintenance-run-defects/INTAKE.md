# Intake: dr-maintenance-run-defects

## Scope
Territory only, not yet charted. Operator 2026-09-12: "the bug must become their own chart later, so remember that. In fact, you can create the territory immediately, and we chart it later." Destination: the per-phase skill, gate and blueprint defects found on the dr-maintenance client run, which exist independently of the Skill-lane swap. Excerpted sections F13 and F21-F40 of rebuild-on-skill-lane.md with their A-codes.

## Provenance
- Legacy path: issues/open/rebuild-on-skill-lane.md (sections F13, F21-F40 only; the lane sections are owned by issues/chart/skill-lane-rebuild)
- Operator: 2026-09-12 chart-issues answer Q1a

## Source: issues/open/rebuild-on-skill-lane.md (sections F13, F21-F40)
## F13. Deterministic validators flag content that is correct by contract (2026-09-09)

First gate run: 364 violations. 18 were verbatim Google-review blockquotes (`> "..."`) flagged as `paragraph_too_long`; the writing contract requires those quotes byte-for-byte, so the rule cannot apply to them. 1 was the `Terms of Service` H1 flagged as `taxonomy-particle-leak` because the parent slug is `terms`; `privacy` already had a `Privacy Policy` exemption and `terms` did not. Fixes in the website repo: the paragraph splitter tags a paragraph whose lines all start with `>` as `kind: blockquote` and the paragraph-structure rule skips it like a table; `render-ready-prohibitions.json` gains `terms: [Terms of Service]`. Layer: shared library, shared constants.

A24. Every deterministic rule states what it exempts (tables, blockquotes, headings, frontmatter) in its YAML and the splitter carries the paragraph kind so rules can honour it. Anything the writing contract forces verbatim is exempt by construction, not by a skip marker in every page.
A25. Conventional-title exemptions are derived from the standard pages the IA skill emits (privacy, terms, accessibility, sitemap), not hand-listed per client.

### F21. Mockup content coverage gate is unusable as shipped and cannot be watched

Evidence: `mockups-content-verify` on two homepage variants, run directly with `mockup-paragraph-coverage/scripts/run-coverage.ts`. First run: 7640 MISSING. Causes, each fixed in the client `.claude` copy of the shared library:
1. Variant fan-out paired every `variant-NN-*.html` with all 188 writer files; the producer handoff's `inputs.pages` was ignored (`coverage-core.ts` now filters writers by `pages`).
2. `<!-- section: ... -->` comment lines were counted as paragraphs (`writer-extractor.ts` skips them).
3. Writer markdown was matched raw: links, bold, blockquote markers and table pipes never appear in rendered text (`normalizer.ts` strips markdown before comparison).
4. A whole table was one paragraph, and a quote plus its attribution was one paragraph, so any layout that puts rows in cards or the attribution in a footer fails. Extractor now emits one unit per table row (header row skipped: column labels are not prose) and one unit per blockquote part.
5. The script prints nothing on stdout; pass/fail is only the exit code, the report only in `outputs.log_path`, which the handoff names as a `.md` log but receives JSON.
After the fixes: 5 real misses, all invented copy in the mockup (headings inserted mid-paragraph, attributions reworded, CTA sentence split). The mockup skill's checklist claimed "every paragraph appears in both variants" without having run the gate.

Also: no visual check is possible from the orchestrator session. The Bash hook blocks any command that mentions `browser-core`, `connectors/browser-automation` needs a managed Chrome that the same hook forbids starting, and the Chrome MCP `navigate` rejects `file://` URLs.

A47. Ship the five library fixes above upstream (`mockup-paragraph-coverage`), and add fixtures for `pages` filtering, table rows and blockquote attribution.
A48. `run-coverage.ts` prints the summary (status, per-file matched/missing counts, first misses) to stdout, and writes the JSON report to a deliverable path, not the log path.
A49. `design-create-mockup` runs the coverage gate itself before writing the log (script call, not a checklist tick), and the mockup writer rules say no headings inserted inside a writer paragraph, attributions verbatim.
A50. Give the orchestrator one sanctioned way to screenshot a local HTML file (render_html through the connector, or a `screenshot-html` script the Bash hook allows) so mockup and design audits get a real image.

Chart candidate D12 (library, skill): should the paragraph unit for coverage be the writer paragraph, or the sentence? Sentence-level matching survives layout splits (cards, footers) and only fails on invented or dropped copy, which is what the gate is for. Evidence: F21 items 4 and after-fix misses.

### F22. Operator decision: default skill model is claude-opus-5 at medium effort

Evidence: the two mockup variants produced on claude-opus-4-6 / effort low were rejected by the operator on sight ("none of the designs are good"); the mockup skill also added designer tweaks and an adjacent variant when the reference was already the client's choice. Applied here and in the client `.claude`: every `model: claude-opus-4-6` is now `claude-opus-5`, every `effort: low` is now `effort: medium` in `SKILL.md` frontmatter, checksums regenerated. Both variants deleted; the phase reruns as one variant that rebuilds the reference faithfully on the client tokens.

A51. Keep `model`/`effort` as an install-wide default (one setting the injector or dispatcher reads) instead of 60 copies in frontmatter.
A52. `design-create-mockup` must honour a fixed client reference as a constraint, not a starting point for "senior designer tweaks"; only the handoff objective may authorise deviations.

### F23. Second subagent mockup rejected; orchestrator hand-built it against the built reference site

Evidence: the r2 variant from `design-create-mockup` (claude-opus-5, medium) copied the static `homepagemockup/index.html`, but the client reference is the built Astro homepage (live at longisland-officecleaning.com). The static mockup covers only hero, trust strip and one stat band; the built site has header above hero, intro band with phone card, trust strip, trust signals with stat pair, badge row, services grid (flagship/standard/dark-wide), why-us with slash divider and numbered callouts, service-area teaser with count panel, testimonials, CTA banner with contact card, and a 5-column footer, all with clamp() paddings. The operator rejected r2 on sight and ordered the orchestrator to rebuild by hand from the component source. The rebuild copied every section class verbatim from `src/components/comp-*.astro`, swapped colour tokens, logo, photos and writer copy; coverage gate 33/33. Browser verification needed a fresh Chrome profile driven by browser-core; the Bash hook blocked any compound command naming browser-core (the `raw-browser-core` branch was removed from `browser-policy.ts`), and browser-core read a stale DevToolsActivePort until `CDP_PORT_FILE` pointed at a hand-written file.

A53. Reference inputs must point at the built site (src components plus dist or live URL), never at a static mockup, when a built site exists; the handoff schema should carry `reference_site_path` / `reference_url`.
A54. `design-create-mockup` must map every reference section to client content (or drop it explicitly) before writing, so section order and paddings match the reference one to one.
A55. browser-core: write DevToolsActivePort for the profile it launched, or accept `--port`, so `CDP_PORT_FILE` hand-editing is not needed.
A56. Bash hook: allow any command line whose only browser-core use is the approved script path; block only the raw `cdp-core.mjs` / `render.mjs` engines.

### F24. Operator skipped audit and client review; components phase dispatched on whole-skill route

Evidence: after accepting the hand-built mockup the operator ordered "skip impeccable and client review lens, go directly to creating components" with `design-create-components` on claude-opus-5 / effort high. Three blockers on dispatch: (1) the killed impeccable-audit fork left a `pending_log_reads` entry for a log that never existed, and every Skill call was blocked until the orchestrator wrote a void log and Read it; `.hook-state.json` cannot be edited because each tool call rewrites it. (2) The blueprint routes `design-components` through `prep/compute-batch-assignments`, which batches all 188 written pages (38 agents) for content-shape extraction, although the pages follow 14 wireframe stems; the route was changed to `phases/whole-skill-default` with one representative page per stem listed in the handoff. (3) The blueprint requires `final.html` at `chosen_variant_path`, which only exists after the refine phase; Bash cannot copy inside deliverables, so the handoff points at the variant file directly.

A57. Cancelling or killing a forked skill must clear its declared-output window and pending-log entry (or the pending-log rule must ignore paths that do not exist after the window expires).
A58. `design-create-components` content-shape extraction should sample per wireframe stem (one page per `unit_type` or stem), not per page; drop the batch route from local-business blueprints.
A59. Blueprint phase skips ordered by the operator (audit, lens review, refine) need a sanctioned state transition that records the skip and relaxes downstream input names such as `final.html`.

### F25. Components impeccable audit: markdown output blocked, pass 2 permanently halts

Evidence: `test-audit-design-impeccable` on the D & R component library halted VALIDATION_FAIL on two `side-tab` findings (fresh components with cyan `border-l-*` accents), which is a correct catch. Two framework defects surfaced alongside. (1) The audit handoff copied the mockups-audit shape and declared `outputs.deliverable_path` = `impeccable-audit.json` only, so the hook blocked the required `impeccable-audit.md` with `orchestrator-write ... declared_output_window=none-matched`; the skill requires both files, so the handoff contract must declare `deliverable_dir` = `run_root`. (2) `anti-ai-design-smell` pass 2 always halts `VALIDATION_BLOCKED` because its guard requires `disable-model-invocation: true` in the parent skill frontmatter, which no skill sets; every audit so far has reported the same secondary halt, so pass 2 is dead code. (3) The orchestrator cannot apply a three-line class fix to a deliverable; it had to spawn a haiku Agent for the edit because the write hook allows only subagents.

A60. Audit handoff template (and the blueprint contract PCC-LBW-015/017) declares `outputs.deliverable_dir` = `run_root` so both audit files and the evidence folder are inside the window.
A61. Either set `disable-model-invocation: true` on `test-audit-design-impeccable` or drop the pass-2 guard; a check that can never pass should not exist.
A62. Allow the orchestrator a scoped repair write on a deliverable named by a HALT finding (or ship a `repair` subroutine that takes a finding list), instead of a full skill re-run or an ad-hoc Agent.

A63 (fix applied). `validate-handoff-schema.ts` now lets `outputs.deliverable_dir` satisfy a file-shaped `outputs_written` candidate that lies inside the directory. Before this, a subroutine writing two files (`impeccable-audit.json` and `.md`) could never be declared: `deliverable_path` names one file, and `deliverable_dir` was excluded from file candidates, so the second file was always blocked. A60 is therefore resolved by declaring `deliverable_dir` = `run_root` on audit handoffs.

### F26. Subroutine contracts declare `object` inputs that a JSON handoff cannot carry

Evidence: `design-create-compositions` prep/page-planner required `component_map` typed `object` ("Parsed _component-map.json"). The handoff validator demanded the key, so dispatch was blocked until the input was retyped to `path` (framework ef9ddc0e4). A handoff is a file: every subroutine input must be a path, scalar, or small literal, and the subroutine parses what it needs.

A64. Lint subroutine frontmatter: reject `type: object` on required inputs of prep/batch subroutines reached through blueprint routes; migrate the remaining ones to `path`.

### F27. Placeholder hook treats deliverable `templates/` directories as authoring templates

Evidence: `design-compose-batch` batch 2 wrote seven `template-composition-v1` files under `deliverables/design/compositions/<client>/templates/` and every write was blocked with "Template files must contain placeholders", because `isTemplatePath` matches any path containing `/templates/`. `_composition-plan.yaml` had already been rejected once for bracketed path tokens (`[type]`) for the same reason in reverse. Fix applied: `isTemplatePath` returns false for any path under `.spec/`. No `make-batch-handoffs.sh` exists for `design-create-compositions` although `design-compose-batch/SKILL.md` names it; the orchestrator wrote both batch handoffs by hand from `_composition-plan.yaml`.

A65. Placeholder enforcement: only `.claude/` paths can be authoring templates; `.spec/` deliverables are always checked for the absence of placeholders.
A66. Ship `design-create-compositions/scripts/make-batch-handoffs.sh` (or drop the reference from `design-compose-batch/SKILL.md`) so batch handoffs derive from `_batch-assignments.yaml` instead of hand-writing.

### F28. Composition batches skipped framing hydration; targeted repair has no blueprint route

Evidence: `finalize/composition-validator` halted on four `comp-section-service-area-grid` sections with no `props` (Gate 9) and three without `shape` (Gate 4.6). `design-compose-batch` never received `unit_specs_path`, so it asserted no writer-owned framing, and its SKILL.md handoff contract does not list that input although `kit/contracts.md` requires hydration from it. The repair could not be dispatched as `targeted/apply-change`: the validator resolves a blueprint phase by name AND scope, and the route rule forces `subroutines` to mirror the phase, so a `targeted` scope is unreachable inside any blueprint phase. The repair was folded into a finalize round-2 handoff whose objective performs the edit before validation.

A67. `design-compose-batch` handoff contract lists `unit_specs_path` as required for template batches; `make-batch-handoffs` carries it from the prep handoff.
A68. Blueprint phases accept a `repair` dispatch (same phase, `subroutines: [targeted/apply-change]`, inputs naming the halt log) so a HALT with a bounded fix list does not need a full re-run or an objective that smuggles edits into a validator.

### F29. Template compositions must carry literal framing props that cannot vary per page

Evidence: Gate 9 of `finalize/composition-validator` requires non-empty literal `props.eyebrow/headline/subhead` on `comp-section-service-area-grid`, including inside `template-composition-v1` files shared by 3 to 76 pages. The composition audit then flagged the same props (O1) because they hardcode "Bergen County" and "58 municipalities" for all three county pages and "Office cleaning ... 79 towns" for all eight services. `kit/contracts.md` offers no token or dataSource binding for framing props, so the only correct value on a template is a page-neutral default with a build-time override rule stated in prose.

A69. Template framing props: either bind them to a `dataSource` projection (page-scoped H2/lede from the written page) or let Gate 9 accept `props: { source: "page-section" }` on templates, so no literal page copy lives in a shared template.
A70. The composition audit found the SERVICE template ending on the town grid after the CTA (O2) and three stacked geo surfaces (O3); `build/template-composition.md` should state the rule "every composition ends on its CTA" and the directive rule "one geo surface per service page".

### F30. `arch-create-analytics-config` `prep/analyze-requirements` declares derivable inputs as required

Evidence: the subroutine listed `analytics_requirements` (object) and `goals` (array) under `inputs.required` while its own description says "or null to derive from conversion.md" and the kit contract makes both optional. The handoff validator rejected a plan-mode handoff with `Missing required input: analytics_requirements`, and passing `null` was also rejected. Fixed by moving both to `inputs.optional` (this commit).

A71. Audit every subroutine `inputs.required` list against the parent SKILL.md `inputs.optional` list; a key optional at skill level cannot be required at subroutine level.

### F31. `prep/compute-content-batch-assignments` gates on a navigation pre-pass no blueprint phase runs first

Evidence: the subroutine HALTs with `PHASE_GATE_FAILED` unless `src/data/shared/navigation.json` exists, produced by Steps 2.5/1.6/2.6/2.7 of `phases/content-extraction.md`, and it needs an Astro project root that only `phases/environment-check` creates. The project blueprint that splits data extraction into prep/execution/finalize listed only the batch-assignment subroutine on the prep phase, and `environment-check` sat inside `development-component-build`, which runs in parallel. Its `component_map` input was also typed `object` while the design chain provides `_component-map.json` (same class as A64). Fixed here: `component_map` retyped to path; the project blueprint prep phase now runs `phases/environment-check` first and the pre-pass is directed from the handoff objective.

A72. Extract the sequential pre-pass (Steps 2.5, 1.6, 2.6, 2.7 of content-extraction) into its own subroutine, e.g. `prep/shared-data-prepass`, and declare `[phases/environment-check, prep/shared-data-prepass, prep/compute-content-batch-assignments]` on the data-extraction prep phase of every split blueprint.

### F32. Data-extraction batching: 5 pages per worker is too small, and the batch handoff generator is still missing

Evidence: `dev-extract-batch` is a two-turn worker (read everything, write everything). Round 1 on dr-maintenance: 7 custom pages 169k tokens/4.6 min; 4 category pages and 8 service pages finished in about the same wall time. City template pages are near-identical and small, so the orchestrator packed two assignment batches (10 pages) per handoff, cutting 42 dispatches to 23. `SKILL.md` still names `dev-build-astro/scripts/make-batch-handoffs.sh`, which does not exist (A66); handoffs were generated by an ad hoc script from `_content-batch-assignments.yaml` plus the writer manifest, mapping every route to `src/data/pages/<route segments>.json`.

Also: the service-category template has no FAQ section, so every category page dropped its written `faq` section as an orphan (WARN only). A composition that cannot place a written section is a content-loss path that prep should refuse, not a batch warning.

A73. Set `units_per_agent_per_round` per page class (10 for template pages, 5 for custom) in `prep/compute-content-batch-assignments`, and ship `make-batch-handoffs.sh` (or a bun script) that emits one handoff per batch with `{unit_id, route, content_path, composition_path, output_path}` units from the assignments file and manifest.
A74. `finalize/composition-validator` should fail when a written section of any page in a template family has no receiving composition section (orphan-section gate), instead of letting extraction drop it.
A75. `.env.development` / `.env.example` writes were denied by session permissions for both the worker and the orchestrator; environment-check should not depend on `.env` files and should read `SITE` from `astro.config.mjs` defaults only.

### F33. Cost profile of the dr-maintenance run (106 agent runs, 580 agent-minutes, 2.76M output tokens, 11.8M cache-create, 176M cache-read, as of phase 24)

Where the money went, from `.spec/user/analytics/agent-runs.tsv`:

| phase | runs | min | output k | cache-read k | re-runs |
|---|---|---|---|---|---|
| content-writing-execution | 35 | 187 | 714 | 34372 | 35 |
| main orchestrator session | 1 | - | 309 | 58253 | - |
| ad hoc agents (no handoff) | 19 | 59 | 266 | 4169 | - |
| design-components (effort high) | 1 | 47 | 177 | 13381 | 0 |
| wireframing | 5 | 38 | 171 | 10376 | 4 |
| content-quality-repair | 12 | 34 | 149 | 2355 | 12 |
| content-writing-prep | 2 | 37 | 141 | 10176 | 1 |
| seo-planning | 2 | 22 | 127 | 4159 | 1 |
| development-data-extraction (23 handoffs planned) | 3 | 16 | 95 | 625 | 0 |

Observations:

1. Turn count, not page count, drives cost. Content-writing r1 workers ran 30 to 51 turns and read 4 to 7M cache tokens each; the same batch size in r4+ ran 3 turns and read 0.12M. The two-turn pattern (read everything in one message, write everything in one message) is a 30x cut in cache-read and about 2x in wall time. `dev-extract-batch` was written that way and runs 10 pages in 5 to 8 minutes at 95 to 170k tokens.
2. Re-runs are the second cost. 35 of 35 writing runs, 12 quality repairs, 4 wireframing and most finalize rounds were repeats caused by halts, and every halt costs an orchestrator turn plus a fresh worker context. Most halts this session were hook or schema rejections of the handoff itself (A57–A72), not bad work.
3. The orchestrator session is the single most expensive actor at 58M cache-read. Every hook block, every forced log Read, and every state.md edit is a re-send of the whole session context.
4. Nineteen ad hoc agents without handoffs spent 266k output tokens, more than any single blueprint phase after writing.
5. `design-components` on effort high cost 177k tokens and 47 minutes for one run; its medium-effort repair run cost 4k and 1 minute for the same file. Effort high has not paid for itself anywhere in this project.

A76. Make the two-turn worker contract the default for every batch skill (write-content batches, dev-assemble-batch, design-compose-batch): one Read burst, one Write burst, no Bash, and a hard turn budget in the SKILL.md.
A77. Ship a handoff dry-run: `bun .claude/hooks/validation/validate-handoff-schema.ts <handoff>` runnable by the orchestrator before dispatch, printing the same errors the Skill hook prints, so schema and parity halts cost one cheap Bash call instead of a dispatch attempt.
A78. The pending-log hook should accept a Read of the log frontmatter (first 20 lines) and every log must open with a frontmatter `result`, `written`, `failed`, `warnings` block, so the orchestrator never re-sends its context to read prose it does not need.
A79. Remove the "no handoff" lane for orchestrator side work: every ad hoc Agent call should be a declared skill (`admin-*`) or a Bash script, so its cost is attributed and its output window is enforced.
A80. Default `effort: medium` framework-wide and drop `high` from the template; record per-skill token and minute medians in the analytics summary so an operator can see when a skill would benefit from more.
A81. Impeccable-audit pass 2 halts on every run (A61). Either make structured output enforceable in the forked runtime or remove pass 2 until it is; today it is paid for and never produces a finding.
A82. Template-family pages should not be extracted per page at all. A city page differs from its siblings only in the writer file, so extraction can be one deterministic script (composition + markdown to JSON) run once for the family, with an agent only for CUSTOM pages and for the review of one representative per family. That removes about 150 of 188 agent-page extractions and the same share of assembly.

### F34. `finalize/content-extraction-finalize` declared `media_manifest_mode` as `enum` without `values`

Evidence: the Skill hook rejected the data-extraction finalize handoff with `Malformed manifest entry at dev-build-astro.inputs.optional[1]: enum type requires values array`. The malformed entry is in the subroutine frontmatter, not the handoff, so no handoff could ever pass. Fixed by adding `values: [auto, require, skip]`.

A83. Add a framework test that parses every SKILL.md and subroutine frontmatter through the same manifest loader the handoff validator uses and fails on any malformed entry, so these surface at commit time instead of at dispatch.

### F35. `phases/font-setup` `project_path` lacked `path_class: workspace-artifact-root`

Evidence: the handoff validator resolved `/website/` as a filesystem path and rejected the component-build handoff with `references non-existent file: /website/`, while `environment-check` and `compute-content-batch-assignments` accept the same value through the artifact-root path class. Fixed by adding the path class (this commit). Covered by A83 (frontmatter lint): any input that names the Astro project root must carry the artifact-root class.

### F36. Data-extraction and component-build round on dr-maintenance: 188 pages re-extracted to 100% coverage, 86 components built, five framework gaps found

Cost of the round (from `agent-runs.tsv`): 34 extraction handoffs at 95–210k tokens and 3–9 minutes each, two component-build handoffs at 122k/19 min (48 leaf components, includes environment-check, font-setup and the one-time library analysis) and 44k/19 min (38 section and chrome components). Finalize coverage was 94.83% after round 1; the 96 orphans traced to four template gaps, which `design-create-compositions` repaired in one 7-minute finalize round, after which 92 pages were re-extracted with 0 failures.

1. The ad hoc handoff generator derived batch log names from the handoff index, so the re-extraction runs overwrote the round-1 logs h01–h11 before the orchestrator renamed the rest. Batch log paths must carry the handoff stamp, not the index.
2. `tokens.yaml` from `design-create-design-system` has no `semantic.colors.<scheme>.surface_foreground` map, which `tokens/color-system.md` requires and `libraries/tailwind-integration.md` halts on. Neither `finalize/brand-tokens` nor `test-audit-design-impeccable` checks for it, so the defect surfaced two blueprint phases and ten days of work later, at component-build, and page assembly cannot start until a targeted design-system run adds it.
3. `dev-assemble-batch/SKILL.md` names `dev-build-astro/scripts/make-batch-handoffs.sh` as the generator of its handoffs; the script does not exist (same as A66/A73). Every page-assembly handoff has to be hand-written by the orchestrator.
4. The pending-log hook blocks any new Skill dispatch while a forked run is still in flight, because that run's log does not exist yet. Independent work (a design-system repair while test-verify runs) is forced to serialize, and each wait is an orchestrator turn.
5. Component-build needed the logo SVGs under `website/public/` and had no lane to put them there; the media-asset step copies photos only. The orchestrator copied them by hand from `.spec/shared/business/brand/assets/`.
6. Composition finalize r4 left a Gate 6 WARN (two adjacent sections on the same surface) because re-flowing backgrounds was out of the repair's scope. The validator knows the rule, so it can re-flow parity itself instead of warning.

A84. Batch handoff generators must name logs `<handoff-stamp>-<batch>.md`; a log path that already exists with `status: DONE` should be a dispatch-time error.
A85. Add a mechanical gate to `finalize/brand-tokens` (and the design impeccable audit) that fails when `semantic.colors.<scheme>.surface_foreground` is missing a scheme, surface, or role for any scheme implied by `meta.theme_mode`.
A86. Ship the page-assembly handoff generator named in `dev-assemble-batch/SKILL.md` (with A73's extraction generator, one script with a mode flag) so the orchestrator never hand-writes per-batch handoffs.
A87. The pending-log hook should only block on logs of runs that have reported completion, not on runs still in flight; in-flight runs are visible to the harness as background tasks.
A88. `phases/media-asset-integration` should also copy `.spec/shared/business/brand/assets/` into `public/images/` (or a `public/brand/`), and `navigation.json` should carry the logo path so header and footer do not take it as a prop.
A89. `finalize/composition-validator` should re-flow `background` parity after inserts instead of emitting a WARN the next phase has to interpret.

### F37. Page-assembly round on dr-maintenance: 13 units for 188 routes, nine framework gaps

Cost of the round: prep 1 run, four assembly batches (b1 5 units, b2 4, b3 1 file for 91 routes, b4 3 files for 76 routes), one finalize. Assembling template families as dynamic routes (`[...slug].astro` per family) is what made 188 pages cost four batch runs instead of the per-page fan-out the extraction phase paid for (A82 confirmed from the assembly side).

1. `prep/compute-batch-assignments` names its output under `context/development/<project>/` but the structured-context hook only allows the `unit-specs/_batch-assignments.yaml` lane; the worker had to guess the allowed path.
2. SECONDARY pages (privacy, terms) reach assembly with no hero `eyebrow`, while the hero component requires one. The extractor/writer contract does not say which hero fields are mandatory per page type; the orchestrator patched the JSON by hand.
3. `home.json` lists a `site-chrome` section with no data, and nothing produces `src/data/shared/site-chrome.json`; prep invented it.
4. Component-build built the header, dropdown, mega-menu and mobile nav from the mockup instead of `kit/typed-header-template.astro` and `kit/typed-mobile-nav-template.astro`, so none of the `data-nav-panel-type` / `data-nav-panel-label` markers that `verify/nav-render-coverage` greps for exist. A targeted repair run is needed before render verify can pass.
5. `analytics.public.json` from `analytics/apply-config` carries `spa_mode: false` while the layout ships `ClientRouter`; page-view tracking would fire once per session.
6. `tokens.yaml` `contrast_verified` still says the pre-surface_foreground state after the targeted design-system repair rewrote the palette.
7. `about.astro` matched county groups by exact label and broke on `Hudson County (select areas)`. Any page-to-dataset join must key on slug or id, never on display label; the batch skill should say so.
8. `comp-section-local-districts` has no slot for the `intro` nugget the writer always produces, so 76 city pages dropped a paragraph until finalize added the prop. Component-build should be given the per-section nugget inventory, not only the composition names.
9. The batch worker log format has no frontmatter result block (A78 again): the orchestrator read four full logs to learn "written 13, failed 0".

A90. Write `_batch-assignments.yaml` lane into `prep/compute-batch-assignments` frontmatter and point `dev-assemble-batch` at the same constant.
A91. Extraction schema per page type: mark required hero fields (eyebrow, heading, primary CTA) and fail extraction finalize when a page is missing one.
A92. `phases/page-assembly-prep` owns `src/data/shared/site-chrome.json`; declare it as an output built from `navigation.json` plus business profile so no page lists a chrome section.
A93. Component-build must instantiate header and mobile nav from the typed-nav kit templates; add a mechanical check in `verify/component-coverage` that greps the nav components for the panel markers.
A94. `analytics/apply-config` should read the view-transition setting from the Astro config and set `spa_mode` from it.
A95. Any targeted design-system run must re-run the contrast gate and rewrite `contrast_verified` (fold into A85).
A96. `dev-assemble-batch/SKILL.md`: joins to shared datasets key on slug, and every conditional nugget in a section's writer output must render or be listed under "Unrendered keys" with the component prop it needs.

### F38. Render verify halted on `IMAGE_COVERAGE_NO_DIST` with a clean 189-page dist

Evidence: `image-slot-coverage/run-coverage.ts` reported `dist_path: ""` and `project_path: ""` although the producer handoff carried `output_path: /website/` and `dist/` existed. Two defects, fixed in 0ceeb1f00:

1. `repo-paths.resolveRepoPathField` only treated `/.spec`, `/.claude` and `/.temp` as repo-rooted, so the workspace artifact root `/website/` (the `path_class: workspace-artifact-root` value every dev handoff uses) resolved to the filesystem root. The handoff validator has its own artifact-root resolver, so dispatch passed and the runner failed later. Now any rooted first segment that exists under the repo root resolves repo-relative.
2. The runner read `inputs.dist_path` while `test-verify/SKILL.md` declares `dist_root`; with neither matching it fell through to `outputs.deliverable_dir` of the producer (`/website/`, the project root, not dist) and cited every page as `/dist/...` with every image `BROKEN_SRC`. Now `dist_root` is accepted.
3. On failure the runner writes its JSON report to `outputs.log_path`, the same file the skill run must write its markdown log to, so the orchestrator's pending-log wait fires on the runner's halt while the agent is still working.
4. Also: the phase-sequence rule passed direct-mode handoffs to blueprint resolution (blocked the nav marker repair with "appears in 5 phases"); fixed in 9448ba8e2 by skipping `mode: direct`.

A97. One artifact-root resolver: the handoff validator's `validateWorkspaceArtifactRoot` and `repo-paths` must share the resolution, with a fixture for `/website/dist/`.
A98. Input keys are a contract: a runner invoked by a subroutine must read exactly the keys the owning SKILL.md declares (A83 lint can check script `stringField(inputs, '...')` keys against the manifest).
A99. Runners write reports next to the log (`<log>.image-coverage.json`), never to `log_path`; only the skill run owns the log.

### F39. Render verify round 1 on dr-maintenance: 433 writer paragraphs dropped on 141 of 188 routes, plus one over-cap title

Evidence: `verify/render-coverage` sampled 16 pages and found one miss, then a whole-build census showed 433 of 3824 `blocks[].content` paragraphs absent from the built HTML. Root cause was one class: the assembly batches read `block.items`, `block.intro`, `block.outro`, `entry.body` and gated link sections on `links[]`, while extraction emits every block as `{ shape, content }` markdown and often writes link rows as prose. Foundation verify (phase 27) reported 100% content coverage because it checks the data files, not what pages read from them. A targeted repair wrote one `src/utils/section-content.ts` helper and rewired three page files; census after: 5 breadcrumb strings, 0 prose. The second failure was one 66-character planned title that the meta plan's own summary claimed could not exist, and the fix needed a dedicated skill run because the orchestrator cannot edit the plan deliverable.

1. The block shape contract (`{shape, content}` markdown, shapes list-items / paragraph / table / blockquote) lives only in the extractor. Assembly batch workers each invented their own partial parser, four different ways.
2. Sampling one page per family caught the defect only because the census ran; the census is what found the 433.
3. Meta plan self-checks are prose claims ("188/188 within 50-60") with no script behind them.

A100. Ship `section-content.ts` (sectionParts / sectionBody / sectionProse / itemText / firstLink) in the dev-build-astro kit as the single reader of extracted blocks, and make `dev-assemble-batch` forbid page-local block parsing.
A101. `verify/render-coverage` runs the paragraph census over every route by default (it is one script and seconds of wall time); sampling is only for the human-readable citations.
A102. Meta plan validation summaries are produced by a script over the table, and the same script runs in `verify/meta-content-coverage`, so a plan cannot contradict itself.
A103. Allow the orchestrator a one-row deliverable edit when a verify log names the exact line and the fix is a literal value; a 61k-token skill run to change one table cell is the current cost.

### F40. SEO validation on dr-maintenance: blueprint prose promises what no phase YAML delivers

Evidence: phase 32 `validation/crawling-analysis` and `validation/security-audit` returned needs-work (HIGH-001 no CSP, MED-001 no robots.txt, MED-002 no security-header source, MED-003 `is:inline` scripts force `'unsafe-inline'`, LOW-001 404 self-canonical to `/404/`) and noted out of scope that zero of 189 pages carry JSON-LD. The blueprint's Phase 5c prose lists JSON-LD from `schema-recommendations.md`, robots.txt, and CSP headers from `security.csp_hints` as developer outputs, and Phase 5d prose says it validates schema presence, but the phase YAML for page-assembly-prep/batch/finalize never names them and the seo-validation YAML declares only the two subroutines above. Three of five findings were owned by nobody until the audit named them; robots.txt and the 404 canonical took the orchestrator two minutes to fix by hand.

1. Blueprint prose and phase YAML disagree; prose is never executed, so the promise is silently dropped.
2. `BaseLayout` emitted a canonical on `noindex` pages; the kit layout should tie the two together.
3. `Analytics.astro` island uses six `is:inline` blocks per page, so the CSP the audit derives must carry `'unsafe-inline'` unless `experimental.csp` hashes are enabled; nothing in the framework decides this.
4. `deploy-accounts.yaml` and `infrastructure/deploy.yaml` do not exist at phase 33 and nothing earlier collects them; the checkpoint fires with all 19 required inputs missing.

A104. Phase YAML is the only contract: move JSON-LD (from `schema-recommendations.md`), `public/robots.txt` with the Sitemap line, and the 404 noindex/no-canonical rule into `page-assembly-finalize` outputs, and add `validation/schema-validation` to the seo-validation phase subroutines. Lint (A83) rejects blueprint prose outputs that no phase YAML declares.
A105. Kit `BaseLayout`: `noIndex` suppresses the canonical and `og:url`; robots meta lives only in the layout, never in page-level `slot="head"`.
A106. `analytics/apply-config` decides the CSP posture once (hash via `experimental.csp` or `'unsafe-inline'`) and writes the full header set to `analytics-config.yaml`, so `prep/emit-deploy-config` copies rather than re-derives it.
A107. Add a `deployment-intake` step (or fold into project-init) that writes `deploy-accounts.yaml` and `infrastructure/deploy.yaml` from operator answers before the build phases start, so phase 33 never opens with zero inputs.

## Agent findings
- None yet. Charted later.
