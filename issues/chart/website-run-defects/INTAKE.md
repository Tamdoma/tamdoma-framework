# Intake: website-run-defects

## Scope
Territory only, not yet charted. Operator 2026-09-12: "the bug must become their own chart later, so remember that. In fact, you can create the territory immediately, and we chart it later." Destination: the per-phase skill, gate and blueprint defects found on the dr-maintenance client run, which exist independently of the Skill-lane swap. Excerpted sections F13 and F21-F40 of rebuild-on-skill-lane.md with their A-codes.

## Provenance
- Legacy path: issues/open/rebuild-on-skill-lane.md (sections F13, F21-F40 only; the lane sections are owned by issues/chart/skill-lane-rebuild)
- Operator: 2026-09-12 chart-issues answer Q1a

- Legacy path: issues/open/component-slot-coverage.md (joined 2026-09-12, consolidation)
- Legacy path: issues/open/P-draft-html-comment-annotation-leak.md (joined 2026-09-12, consolidation)
- Legacy path: issues/open/rendered-annotation-leak.md (joined 2026-09-12, consolidation)
- Legacy path: issues/open/sanctioned-canon-invisibility.md (joined 2026-09-12, consolidation)
- Legacy path: issues/open/press-release-playbook.md (joined 2026-09-12, consolidation)
- Legacy path: issues/open/wireframe-traceability-gate-and-split-stems.md (joined 2026-09-12, consolidation)
- Legacy path: issues/open/detector-rendition-blindness.md (joined 2026-09-12, consolidation)
- Legacy path: issues/open/script-firing-unverified.md (joined 2026-09-12, consolidation)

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

A104. Phase YAML is the only contract: move JSON-LD (from `schema-recommendations.md`), `public/robots.txt` with the Sitemap line, and the 404 noindex/no-canonical rule into `page-assembly-finalize` outputs, an

## Source: issues/open/component-slot-coverage.md
# Seeded Issue

## User Intent Snapshot

Operator reported that the location pages "need real titles and keywords above them with subheadlines" and asked the team to "double check the SEO audit post live, so that the title tags and meta descriptions are actually in, because they're not right now." They pointed at the Caldwell, NJ location but meant all location pages. They also asked whether the cause was operator error or a systemic framework gap worth reporting.

## Observed Symptom

Every location page shipped with a bare hero: the `<h1>` was only the city name (e.g. "Caldwell, NJ") with no keyword eyebrow and no subheadline/tagline. The design component the hero is built from declares a three-slot content shape (eyebrow + heading + subheadline), but the assembled pages rendered only the heading slot. This pattern was identical across all four location pages, not a single-page mistake.

The operator's secondary claim — that `<title>` tags and meta descriptions were missing — did not reproduce. The live pages, the local build output, and the most recent Screaming Frog crawl all show correct, indexable `<title>` and `<meta name="description">` on every location page. The visible bare heading led the operator to infer that the head metadata was also broken; it was not. That part is a diagnosis mismatch, not a defect.

## Expected Behavior

When a page is assembled from a design component, the assembled page should render every content slot the component's contract declares, or a verification step should flag the shortfall. A hero component whose contract declares "heading + subheadline (+ eyebrow)" should not be able to ship rendering the heading alone, silently and repeatably, with nothing catching it.

## Violated Intent

The design layer defines a component's content slots as its contract. The page-assembly and content layers are expected to fulfill that contract. Here the assembly fulfilled only the mandatory `heading` slot and dropped the declared subheadline/eyebrow slots, and no verification phase noticed that the shipped page under-filled its own component contract.

## Why This Is Systemic

The failure is not one author forgetting one field. It is a structural gap between three layers:

- The component contract (design deliverables) declares the hero renders heading + subheadline.
- The content shape emitted for the consuming pages carried only a heading.
- The page template wired only the heading through to the component, so the component's optional-but-declared slots received nothing.

Because the component treats the extra slots as optional, an under-filled page renders without error and passes build. Nothing compares "slots the component contract declares" against "slots the assembled page actually populates." Any page type built from any multi-slot component can silently ship under-filled the same way; the location pages are just where it surfaced. There is no deterministic verification gate closing this loop.

## Broken Systemic Contract

The page-assembly pipeline does not guarantee content-slot coverage against the design component contract. A component may declare N content slots; a page may consume it populating a subset; the build succeeds and no verification phase reports the coverage shortfall. The design-to-assembly contract is one-directional (assembly may under-fill a component silently) when it should be enforced (assembly must fill every declared slot or explicitly record the omission).

## Scope Of The Problem

- Applies to any page built from a design component that declares more content slots than the page's shape populates.
- Surfaced on the location pages via the inner-page image hero, whose contract declares heading + subheadline but whose assembly wired heading only.
- Related verification blind spot: the operator's SEO-audit workflow does not distinguish "visible heading content" from "head `<title>`/meta description," which let a visible-content gap be misreported as a metadata gap. The metadata was present throughout.

## Recommended Direction

- Treat the design component contract's declared content slots as the coverage target for page assembly. When a page consumes a component, assembly should populate every declared slot or record an explicit, reviewable omission for that slot.
- Add a deterministic verification check that compares each assembled page's populated slots against the consumed component's declared slots and fails or flags on an unrecorded shortfall.
- Sharpen the post-live SEO-audit step so visible-content coverage (eyebrow/heading/subheadline present) and head-metadata coverage (`<title>`, meta description) are asserted as separate checks, so one can never be misread as the other.

## Acceptance Criteria

- A page that consumes a multi-slot component and leaves a declared slot unpopulated, without an explicit recorded omission, is caught by a verification step rather than shipping silently.
- The location-page hero contract (eyebrow + heading + subheadline) is the coverage baseline the check enforces for that component.
- The SEO-audit step reports visible-content coverage and head-metadata coverage as distinct assertions.

## Constraints And Exclusions

- The local remediation is already applied and is explicitly out of scope for this systemic issue: the four location data files now carry `eyebrow` and `tagline`, and the location template wires `eyebrow`/`description` through to the hero component. This seed captures only the systemic contract-coverage gap and the audit-distinction gap, not that one-off content edit.
- No head-metadata defect is in scope: `<title>` and meta descriptions were present on all location pages in source, build, live site, and the latest crawl.

## Sanitized Evidence Summary

- The inner-page image hero component's design contract declares a heading-plus-subheadline content shape; the assembled location pages populated only the heading slot, identically across all four pages.
- The component itself supports the additional slots — the shortfall was in what assembly emitted and wired, not in the component.
- The most recent site crawl reported every location page as indexable with a present `<title>` and meta description, contradicting the reported "metadata missing" symptom and isolating the real gap to visible hero content.

## Grounding Anchors

- .spec/workspaces/website/deliverables/design/components/essex-union-podiatry/_component-map.json
- .spec/workspaces/website/deliverables/design/components/essex-union-podiatry/_component-notes.md
- website/src/components/heroes/SectionHeroImage.astro
- website/src/pages/locations/[...slug].astro
- website/src/data/locations/caldwell-nj.ts
- website/src/layouts/BaseLayout.astro
- seo/essexunionpodiatry-com/crawls/2026.08.17.10.54.20/raw/page_titles_all.csv
- seo/essexunionpodiatry-com/crawls/2026.08.17.10.54.20/raw/meta_description_all.csv

## Doc/Code Tensions

The design contract (`_component-map.json`, `_component-notes.md`) declares `comp-section-hero-image` renders "centered heading + subheadline + single CTA." The live consuming surface (`website/src/pages/locations/[...slug].astro`) wired only `heading` and the CTA, omitting the subheadline slot the contract declares — a doc-declares / code-under-fills divergence. Resolved locally by wiring the subheadline (`description`) and eyebrow through; the systemic coverage-enforcement gap that allowed the divergence to ship remains open and is the subject of this seed.

## Source: issues/open/P-draft-html-comment-annotation-leak.md
# Seeded Framework Issue

## User Intent Snapshot

The operator expected that author/developer annotations embedded in content JSON (schema-guidance notes, component markers, placeholder reminders, citation tags) would never surface as visible text on the live site. Instead, annotations written as HTML comments were typographically corrupted during content generation — the ASCII comment delimiters `<!--` / `-->` became em-dash forms `<!—` / `—>` — and because those are not valid HTML comment syntax, the markdown renderer escaped them and printed them as visible body text. No framework gate caught the leak; a human spotted `<!— citation-nugget —>` rendered on a service page.

## Observed Symptom

A service page rendered the literal text `<!— citation-nugget —>` inline above a citation blockquote. Investigation found the same defect across 22 content files from a single content-generation pass: 20 product files (`<!— Schema guidance for developer handoff —>`), one service testimonials placeholder (`<!— component: testimonial-carousel —>` / `<!— placeholder: … —>`), and one service intro (`<!— citation-nugget —>`). The common cause: what were meant to be HTML comments had their `--` delimiters replaced by em-dashes (U+2014), so `marked` refused to treat them as comments and escaped them to `&lt;!— … —&gt;` visible text. Two of the 22 were on user-facing render paths; the rest sat in a block the template never emits, so they were latent but equally invalid.

## Expected Behavior

1. Content-generation should never emit HTML comment delimiters with typographic (smart-dash) substitution. Comment syntax is code, not prose, and must retain ASCII `<!--` / `-->`.
2. Failing that, a verification gate should catch HTML-comment / author-annotation leakage in built output — both the corrupted-and-escaped form (`&lt;!—`) and any raw author annotation that reaches shipped HTML — before deployment.
3. The framework should have an explicit position on whether developer-facing annotations (schema handoff notes, component markers, placeholders) belong in shipped content at all, or should be stripped at build.

## Violated Framework Intent

The framework runs writer-prose JSON fields through a markdown processor (`marked`) via `set:html={md(...)}`. That processor is correct: it escapes anything that is not valid HTML. The intent violation is upstream and sideways of it:

- **Content generation**: the pipeline that produced these files applied typographic normalization (straight quotes → curly, `--` → em-dash) indiscriminately, including inside HTML comment delimiters, silently converting valid comment syntax into visible-text-producing garbage.
- **Verification**: the framework owns a dist-level leak gate (`_shared/libraries/markdown-leak-walker`, driven by `dev-build-astro/scripts/verify-markdown-leak.js`) whose whole job is to catch unrendered authoring syntax in built HTML. Its `LEAK_PATTERNS` set covers bold, italic, markdown links, headings, inline code, images, and tables — but has **no pattern for HTML comment markers** (neither ASCII `<!--`, nor the em-dash `<!—`, nor the escaped `&lt;!—`). This entire class of leak passes the gate clean.

## Why This Is Framework-Owned

The framework owns (a) the content-generation/typography normalization behavior that corrupted the delimiters, (b) the markdown-leak-dist gate and its pattern set, and (c) the authoring convention of embedding developer annotations as HTML comments inside content JSON. The consumer project cannot fix the class centrally: it can only scrub the 22 files by hand (done), which does nothing to prevent the next generation pass from reproducing the corruption or to catch it if it does. The durable fix lives in the framework's generation and verification surfaces.

## Broken Systemic Contract

The framework promises that authoring syntax does not leak to rendered output, and backs that promise with the markdown-leak-dist gate. The contract is broken in two places:

- Typographic normalization is applied to code-syntax substrings (HTML comment delimiters), not just prose punctuation.
- The leak gate's pattern set is scoped to markdown inline/block syntax and omits HTML-comment / annotation leakage entirely, so the promise is not actually enforced for this class — the gate reports clean on pages that visibly leak `<!— … —>`.

## Scope Of The Framework Problem

Affects any consumer project whose content JSON carries developer annotations as HTML comments and whose content passes through a typography-normalizing generation step. This includes:

- Projects where writers/generators embed schema-handoff notes, component markers, or placeholders as `<!-- … -->` in prose fields
- Any pass (LLM generation, doc import, "smart punctuation" formatter) that rewrites `--` to em-dash across content
- Any project relying on markdown-leak-dist as its safety net, since that net has a hole for this class

## Recommended Direction

1. **Extend the leak-walker pattern set**: add an `html-comment-leak` pattern that flags HTML comment markers in scanned text segments — ASCII (`<!--` / `-->`), typographic (`<!—` / `—>`), and entity-escaped (`&lt;!--`, `&lt;!—`). This is the highest-value fix: it closes the detection hole regardless of how the annotation got there. Add pass/fail fixtures mirroring the existing `markdown-leak/{pass,fail}` structure.
2. **Protect code-syntax during content typography normalization**: whatever step converts `--` to em-dash must exclude HTML-comment delimiters (and other code-syntax spans). Simplest guard: never transform `--` when adjacent to `<!` or `>`; better: tokenize and skip comment spans.
3. **Decide the fate of dev annotations in shipped content**: if schema-handoff / component / placeholder notes are developer-facing only, strip them from prose at build (or forbid them in content JSON and move them to a sibling `_notes` field the renderer ignores) rather than shipping them as HTML comments in production source.

## Acceptance Criteria

- [ ] The markdown-leak-walker flags HTML comment markers (ASCII, em-dash, and entity-escaped) as a distinct `html-comment-leak` finding with file/line/column/snippet
- [ ] Fixtures prove pass (no comment markers) and fail (each of the three marker forms) for the new pattern
- [ ] The content-typography normalization step provably leaves `<!-- … -->` delimiters ASCII and intact (regression fixture: input containing an HTML comment survives normalization unchanged)
- [ ] Framework documents whether developer annotations may appear in shipped content, and if not, the build strips or rejects them
- [ ] Existing markdown-leak fixtures continue to pass

## Constraints And Exclusions

- The 22 consumer-project file scrubs are app-local remediation and out of scope for this framework issue
- No change to `marked` or the `md()`/`mdInline()` rendering contract — the renderer behaved correctly by escaping invalid comment syntax
- Distinct from `P-draft-markdown-enforcement-coupling`: that issue is bare `{variable}` interpolation of markdown-bearing props (rendering-path gap); this issue is corrupted/leaked HTML-comment annotations that slip through a correctly-wired `md()` path and past the leak gate's pattern set

## Sanitized Evidence Summary

During post-launch maintenance on a consumer project, a service page was found rendering `<!— citation-nugget —>` as visible text above a citation blockquote. The source JSON contained em-dash comment delimiters (`<!— … —>`) instead of ASCII (`<!-- … -->`). A sitewide sweep found 22 files with the identical corruption from one generation pass — 20 product `Schema Markup Notes` blocks, one TMS testimonials placeholder, one anemia-support intro. `marked` (GFM) escapes the invalid delimiters to `&lt;!— … —&gt;`, producing visible text; a valid `<!-- -->` comment would have passed through invisibly. The dist-level markdown-leak gate did not flag any of it because its `LEAK_PATTERNS` do not include HTML comment markers. Remediation converted all delimiters back to ASCII comments; the framework-level generation and detection gaps remain.

## Framework Context Anchors

### Skills
- `.claude/skills/_shared/libraries/markdown-leak-walker/index.js`
- `.claude/skills/_shared/libraries/markdown-leak-walker/markdown-leak-walker.md`
- `.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js`
- `.claude/skills/dev-build-astro/scripts/fixtures/markdown-leak/`

### Documentation
- `.claude/docs/framework-overview.md`
- `.claude/docs/validation.md`
- `.claude/docs/reference-index.md`

### Workflow
- `.claude/workflow/skill-shape-contract.md`

### Principles
(none consulted)

### Root Artifacts
(none consulted)

## Doc/Code Tensions

1. **Leak-walker scope vs. its stated purpose**: `markdown-leak-walker.md` frames the walker as the guard against authoring syntax reaching rendered HTML, but the implemented `LEAK_PATTERNS` cover only markdown inline/block constructs. HTML comments — a common authoring-annotation vehicle in this framework's content JSON — are outside the pattern set, so the doc's promise is broader than the code's coverage.

2. **Annotation convention is undocumented**: developer annotations appear as HTML comments across 20+ product files (`Schema Markup Notes` blocks) and service placeholders, but no framework doc establishes that convention, whether such annotations are allowed in shipped content, or how they should be delimited/stripped. The convention exists only as emergent generation output, which is exactly why a typography pass could corrupt it unnoticed.

## Source: issues/open/rendered-annotation-leak.md
# Seeded Issue

## User Intent Snapshot

The operator expects that author/developer annotations embedded in content JSON — research nuggets, schema-handoff notes, component markers, placeholder reminders, citation tags — never reach the live site as visible, user-facing text. The framework backs this expectation with a dist-level leak gate whose job is to catch authoring artifacts before HTML ships. The operator reasonably assumes that gate covers the annotation class, not just one syntactic form of it.

## Observed Symptom

Service pages shipped a visible authoring label at the top of their intro prose: `Citation Nugget: <definitional sentence>`, rendered from a source field of the form `> **Citation Nugget:** <sentence>`. Unlike the previously-seeded HTML-comment leak (corrupted `<!— … —>` delimiters that `marked` escaped into visible text), this form is **valid, well-formed markdown**: it renders to a clean `<blockquote><strong>Citation Nugget:</strong> …</blockquote>`. Nothing is malformed, nothing is escaped — the authoring label simply ships as ordinary body copy on a patient-facing page. Every build gate reported clean. The two leaks came from a single content-generation pass that embedded the same "citation nugget" annotation in two different vehicles (an HTML comment and a labeled blockquote); the earlier remediation swept only the comment vehicle, in at least one file editing one block while an untouched blockquote-form annotation sat a few lines above it in the same file.

## Expected Behavior

1. Authoring annotations must never appear as visible text in shipped output, regardless of the markup vehicle that carries them (HTML comment, blockquote label, bold run, bare prose sentence).
2. The framework's leak safety-net must fail the build when a known authoring label reaches rendered, user-facing text — not only when unrendered markdown *syntax* survives.
3. The framework should hold an explicit position on whether developer-facing annotations may live in shipped prose fields at all; if not, they belong in a renderer-ignored sibling field or are stripped at build.

## Violated Intent

The framework runs writer-prose JSON fields through a markdown processor and guards the output with the shared markdown-leak walker (`.claude/skills/_shared/libraries/markdown-leak-walker/`), run at build by `.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js` as the `markdown-leak-dist` gate. That walker's stated contract is to "prove writer markdown **syntax** has been rendered before HTML ships," and its match set is limited to leaked syntax markers: bold, single-asterisk emphasis, markdown links, line-start headings, inline code, image syntax, and table separator rows. The violation is that the *operator-facing promise* ("authoring artifacts do not reach the live site") is broader than the *implemented contract* ("unrendered markdown syntax does not reach the live site"). An annotation that renders to valid HTML carries no leaked syntax, so it is outside the walker's contract by construction and passes every gate. There is no framework surface that asserts the semantic property — that rendered prose is free of authoring labels.

## Why This Is Systemic

Two shared surfaces own this, not any one content file:

- **Content generation** emits authoring annotations directly into shipped prose fields, and does so in more than one vehicle. A single generation pass produced both a comment form and a blockquote-label form of the same annotation. The convention of embedding developer notes inside user-facing prose fields is emergent generator behavior with no documented boundary, so nothing constrains which vehicle appears or whether it is user-visible.
- **Verification** keys exclusively on markdown syntax. Because the only leak gate detects unrendered syntax, the entire class of "authoring lexeme rendered as valid prose" has no detector. This is the same structural hole the sibling seed identified for HTML comments, one level more general: even a perfectly-formed comment or blockquote that renders cleanly is invisible to a syntax-only walker.

A consumer project cannot close this centrally. It can only scrub the specific labels it happens to find, which neither prevents the next generation pass from reintroducing annotations nor gives any build a way to catch them. The durable fix lives in the framework's generation convention and its leak-gate contract.

## Broken Systemic Contract

The framework promises that authoring artifacts do not leak into rendered, user-facing output, and backs that promise with `markdown-leak-dist`. The contract is broken in two places:

- The generation step is permitted to place developer annotations inside shipped prose fields, with no rule forbidding it or normalizing where such notes live.
- The leak gate enforces a strictly *syntactic* invariant (no unrendered markdown syntax) while the promise is *semantic* (no authoring content). Any annotation that renders to valid HTML satisfies the gate and violates the promise. The gate reports clean on pages that visibly display authoring labels.

## Scope Of The Problem

Affects any consumer project whose content JSON carries developer annotations in prose fields and whose only leak safety-net is the syntax-scoped markdown-leak walker. This includes:

- Any generation pass (LLM authoring, doc import, template expansion) that embeds nuggets, schema-handoff notes, component markers, or placeholder reminders into user-facing prose.
- Any annotation vehicle that renders to valid HTML — labeled blockquotes, bold lead-ins, definition-style sentences — which the syntax walker cannot see.
- Any project relying on `markdown-leak-dist` as its authoring-leak guarantee, since that guarantee is syntactic and does not cover rendered-prose annotations.

## Recommended Direction

1. **Add a lexeme/deny-list leak detector over rendered visible text.** Extend or complement the markdown-leak walker with a check that scans the same stripped, entity-decoded visible-text stream for known authoring labels — for example `Citation Nugget`, `Schema guidance`, `placeholder:`, `component:`, `TODO`, `FIXME`, `handoff`, `draft note`. This is the only class of check that catches annotations which render as valid prose, because it keys on the authoring *word*, not the markup. Ship it as a distinct gate/finding (e.g. `authoring-lexeme-leak`) with file/line/column/snippet output, and add pass/fail fixtures mirroring the existing `markdown-leak/{pass,fail}` structure, including a fixture where a valid blockquote label renders cleanly yet must fail.
2. **Forbid authoring annotations inside shipped prose fields at the source.** Establish that developer notes never live in user-facing content strings: move them to a sibling `_notes`-style field the renderer ignores, or strip them at build. This removes the class at its origin rather than relying on detection alone.
3. **Document the annotation-residency rule** so future generation passes and importers have an explicit contract for where developer-facing notes may and may not appear, and so the leak gate's promise and coverage are stated to match.

## Acceptance Criteria

- [ ] A build gate fails when a known authoring label appears in rendered, user-facing text, independent of the markup vehicle (comment, blockquote, bold run, bare sentence) that produced it.
- [ ] Fixtures prove pass (clean prose) and fail (a valid-markdown blockquote label that renders cleanly, plus at least one other vehicle) for the new detector.
- [ ] The generation/authoring convention provably keeps developer annotations out of shipped prose fields (regression fixture: an annotation authored for a page does not appear in that page's rendered visible text).
- [ ] Framework documentation states whether developer annotations may appear in shipped content and, if not, where they live and how the build enforces it.
- [ ] Existing `markdown-leak` syntax fixtures continue to pass unchanged.

## Constraints And Exclusions

- The consumer-project file scrubs that removed the visible labels are app-local remediation and are out of scope for this framework issue.
- No change to the markdown renderer contract; the renderer behaved correctly by producing valid HTML from valid markdown. The gap is upstream (what may enter prose fields) and sideways (what the leak gate asserts), not in rendering.
- Sibling to `html-comment-annotation-leak`: that seed covers the *syntactic* vehicle (corrupted/escaped HTML-comment delimiters that leak as visible text and could be caught by a syntax pattern). This seed covers the *semantic* vehicle (authoring labels that render as valid prose and cannot be caught by any syntax pattern). Both originate from the same generation pass; the recommended lexeme detector here subsumes the comment case when the comment renders visibly, but the two seeds should be resolved together and their guidance kept aligned.

## Sanitized Evidence Summary

During post-launch maintenance on a consumer Astro site, service intro pages were found displaying the authoring label `Citation Nugget:` as visible body copy. The source prose fields carried `> **Citation Nugget:** <sentence>` — valid markdown that renders to a clean blockquote, so no unrendered syntax survived and the `markdown-leak-dist` gate reported clean. Investigation traced the labels to a single content-generation pass that had also produced HTML-comment-form annotations of the same "citation nugget"; an earlier remediation had swept only the comment form, in one instance editing a testimonials block while a blockquote-form label remained untouched in the same file. All occurrences of the visible label were scrubbed locally. The framework-level generation convention (annotations in shipped prose fields) and detection gap (leak gate keyed on markdown syntax, not authoring lexemes) remain open.

## Grounding Anchors

- `issues/config.yaml`
- `.claude/skills/_shared/libraries/markdown-leak-walker/index.js`
- `.claude/skills/_shared/libraries/markdown-leak-walker/markdown-leak-walker.md`
- `.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js`
- `.claude/docs/reference-index.md`
- `issues/P-draft-html-comment-annotation-leak.md`

## Doc/Code Tensions

1. **Gate promise vs. gate scope.** `markdown-leak-walker.md` frames the walker as the guard that authoring syntax does not reach rendered HTML, and the operator generalizes that to "authoring artifacts do not reach the live site." The implemented `LEAK_PATTERNS` in `index.js` match only markdown *syntax* markers (bold, emphasis, links, headings, inline code, images, table separators). Annotations that render to valid HTML carry no such markers, so the doc's promise is broader than the code's coverage for the whole rendered-prose annotation class.

2. **Annotation-residency convention is undocumented.** Developer annotations appear inside user-facing prose fields (research nuggets, schema-handoff notes, component/placeholder markers) with no framework doc establishing whether that is permitted, which field they belong in, or how they are stripped. The convention exists only as emergent generation output, which is exactly why a generation pass can place a user-visible label into shipped prose with nothing to catch it.

## Source: issues/open/sanctioned-canon-invisibility.md
# Seeded Issue

## User Intent Snapshot

Across a long website build, the operator repeatedly made deliberate design and content decisions that deviate from a generic best-practice rule — some of them mandated by the project's own upstream deliverables. Every automated gate that runs afterward re-flags those decisions as defects. The operator expected a decision, once made and recorded, to stay made. Instead each new verification round re-litigates settled ground, and the only working defense is for the orchestrator to hand-write prohibitions into the next handoff from memory.

## Observed Symptom

Verification and audit skills evaluate output against rules they carry internally, with no channel through which a sanctioned deviation can be declared. Consequently a gate can fail a deliverable for satisfying a requirement that an upstream deliverable in the same project explicitly mandates.

The failure mode recurs in distinct shapes:

- A gate applies a generic rule to output whose governing deliverable mandates the opposite, and reports every conforming page as a defect.
- A gate re-flags a class of by-design construct that a previous round already adjudicated, because the adjudication lives in prose (state files, logs, handoff text) that no gate reads.
- A gate flags an artifact deliberately left stale under a recorded operator override, because staleness is detectable and the override is not.
- A deterministic checker's thresholds disagree with the project's authoring conventions, producing large violation counts that are resolved by a blanket operator waiver rather than by reconciliation.

In each case the finding is machine-detectable and the sanction is not, so the sanction loses by default.

## Expected Behavior

A decision that has been made and recorded should be legible to the tooling that would otherwise re-raise it. Concretely, the framework should carry a first-class, machine-readable record of sanctioned deviations — what is exempt, on whose authority, and scoped to what surface — that verification skills consult before reporting, and that lets them distinguish "violates a rule" from "violates a rule we already decided to violate here, for this reason."

Gates should still be able to surface a sanctioned deviation as an informational note. What they should not do is classify it as a defect requiring remediation, or force each downstream handoff to re-state the exemption in prose.

## Violated Intent

The framework's phase structure exists so that decisions accumulate: each phase produces deliverables that bind the phases after it. A gate that cannot see those bindings breaks the accumulation — later phases are judged against generic defaults rather than against the project's own accreted decisions, and the deliverables that were supposed to be authoritative are authoritative over humans only.

The practical cost compounds. Because the only defense is prose in the next handoff, the exemption set must be carried forward by whoever is writing handoffs, from memory or from re-reading state. Every context boundary is an opportunity to drop one. Dropping one produces either a false defect that costs a remediation round, or — far worse — an actual "fix" that destroys a deliberate decision. The framework's own state artifacts have begun carrying hand-written all-caps warnings against specific by-design constructs, which is a symptom of tooling that cannot represent what the project already knows.

## Why This Is Systemic

It is not a bug in any one checker; it is a missing contract that every checker independently needs and none has:

- Upstream planning deliverables routinely mandate variation, exemption, or deliberate divergence, but they are prose-and-table documents with no machine-readable exemption surface.
- Verification skills encode their rules internally and take deliverable paths as inputs to *evaluate*, not as authorities that can *override* their rules.
- Operator decisions and waivers are recorded in workspace state, execution logs, and checkpoint waiver documents — none of which sit on any gate's input path.
- The one mechanism that does work, writing prohibitions into handoff objectives, is manual, unversioned, unenforced, and lost at every context boundary.

The recurrence is the strongest evidence: the same structural gap has now produced separate incidents against distinct rule families and distinct surfaces, resolved each time by a bespoke prose workaround rather than by any shared mechanism.

## Broken Systemic Contract

The deliverable-authority contract: "an upstream deliverable governs the phases downstream of it." The framework honors this for humans and for skills that consume a deliverable as content, and silently drops it for skills that evaluate output against internal rules. There is no defined precedence between a gate's built-in rule and a project deliverable that contradicts it, so the gate wins by construction.

## Scope Of The Problem

- Every verification, audit, and deterministic-checker skill that evaluates project output against rules it carries internally.
- Every planning deliverable that mandates deliberate deviation from a generic default.
- Operator waivers and checkpoint rulings, which currently persist only as prose.
- Orchestrator handoff authoring, which is absorbing the cost as hand-maintained prohibition text.
- Long-running projects most severely, since the exemption set grows monotonically while the mechanism for carrying it does not.

## Recommended Direction

Introduce a per-project sanctioned-deviation register as a first-class artifact: a machine-readable record of exemptions, each carrying the rule or rule-family it exempts, the surface it applies to expressed as a matchable scope rather than a file list, the authority that granted it, and a short rationale. Make it a standard input to verification-class skills, and define precedence explicitly: a matching sanction downgrades a finding to informational rather than suppressing it, so nothing becomes invisible.

Require the register to be *appended by the act that creates the sanction* — the phase that mandates a variation, or the checkpoint that records an operator waiver — rather than by later remembering. An exemption that must be transcribed by hand into the next handoff will be dropped eventually; one written where the decision is made will not.

Keep the register scoped and auditable: entries should be reviewable as a set, so an operator can see everything the project has exempted, and stale entries can be retired when the underlying decision changes.

## Acceptance Criteria

- A verification skill consulting the register reports a sanctioned deviation as informational, never as a defect requiring remediation.
- An exemption created by a planning phase or an operator waiver is machine-readable without any handoff-authoring step.
- A gate with no matching sanction behaves exactly as today (regression-locked).
- The register is inspectable as a whole, and each entry names its granting authority and rationale.
- Suppression is impossible: sanctioned findings remain visible in output, downgraded rather than removed.
- Handoff objectives no longer need hand-written prohibition prose to prevent known false-positive classes.

## Constraints And Exclusions

- Do not allow a sanction to silence a finding entirely; downgrade-with-visibility is the required semantics.
- Do not require every project to maintain a register; absent or empty, gates behave as they do today.
- Do not retrofit the specific exemptions of the project that exposed this; migrating existing prose sanctions is local cleanup and out of scope.
- Reconciling any individual checker's thresholds against authoring conventions is a separate concern from providing the exemption channel, and is excluded here.

## Sanitized Evidence Summary

A verification pass failed a large majority of a site's pages for omitting a keyword from their page titles. The project's own upstream planning deliverable mandates that those titles rotate through a set of phrasing patterns precisely so that no group of pages shares a mechanical template, and a separate subset draws its titles from a different single source entirely. Both classes were confirmed correct against the rendered output; the entire failure was the gate applying a generic rule that the project had already, deliberately, and documentedly overridden. The same project has separately recorded an all-caps warning in its own state file against "fixing" a different by-design construct that a prior gate misreported, has a formal operator waiver absorbing a large deterministic-checker violation count attributed to threshold-versus-convention mismatch, and maintains a deliberately stale artifact under a recorded override that gates continue to see as stale. Four incidents, four bespoke prose workarounds, one missing mechanism.

## Grounding Anchors

- .claude/docs/reference-index.md
- .claude/docs/validation.md
- .claude/workflow/skill-shape-contract.md
- .claude/workflow/orchestrator/verification.md
- .claude/workflow/orchestrator/invoke-contract.md

## Doc/Code Tensions

- The framework documents deliverables as binding on downstream phases, but verification-class skills take deliverable paths only as evaluation inputs, with no documented precedence for the case where a deliverable contradicts a gate's internal rule (diverged).
- Checkpoint waiver artifacts are a documented output of the quality-check flow, yet no gate consumes them, so a formally granted waiver has no effect on any subsequent automated run (diverged).

## Source: issues/open/press-release-playbook.md
# Press Release Playbook — Local Business

Instructions for the agent writing or revising a press release for a local service business. Follow this process every time. Do not draft from general knowledge alone.

## The failure modes this prevents

1. **Hallucinated offerings.** A release that promises services, freebies, or guarantees the client never published ("complimentary wellness checks, no purchase required"). It sounds generous and on-brand, but the client now owes the public a service they never agreed to provide, in a document distributed to journalists.
2. **Atmosphere without news.** A release that reads well but is built on generic seasonal framing ("hurricane season is here"), unverified or vague claims ("about a thousand homes"), and no peg to anything that happened recently. Journalists discard these because there is nothing to report: no event, no numbers, no tension.

The fix for both is never better prose; it is better raw material, gathered before drafting.

## Rule Zero: never invent a client offering

Every claim about what the client does, offers, guarantees, or charges must be traceable to a live source you fetched **during this session**: the client's website, their social media, or a document the client provided. If you cannot point to the source, the claim does not go in the release.

## Step 1 — Anchor in the client's real footprint (before writing anything)

Fetch and extract, at minimum:

1. **Homepage** — exact service list, service areas, headline claims (years of experience, review count/rating), phone, licenses, brand voice.
2. **Specials/promotions page** — every current offer with its **exact price, exact terms, and exact expiration date**. Offers expire; a release that cites a dead promo is worse than no promo.
3. **About page** — founding year, owners' names, certifications **exactly as worded**, guarantees **exactly as worded**, awards, mission, ownership claims ("locally owned").
4. **Relevant service pages** — for whatever the release angle touches (e.g., generators, maintenance plans).
5. **Client social media** (Facebook, Instagram, Google Business posts) — recent jobs, photos, community involvement, promos not yet on the website. These supply authentic local color and quote material, and reveal what the client actually talks about.
6. **Existing client materials** — prior releases, blog posts, the draft being revised. Preserve the client's voice, spokesperson placeholders, boilerplate, and any content the operator said is good. Revise around it, not over it.

Write the fact sheet as claim → source URL pairs. Then obey these constraints:

- **Do not upgrade language.** "Trained, certified, and licensed technicians" does not become "EPA-certified." "Comprehensive guarantees" does not become "written guarantee program." Use the client's exact wording or a strictly weaker paraphrase.
- **Carry the fine print.** A free second opinion that requires proof of a paid diagnostic fee from another company must say so. An offer expiring 06/28 cannot be lumped under "through June 30."
- **If the angle needs an offering that doesn't exist, do not create it.** Either (a) bend the angle to the closest real offer, or (b) flag the gap to the operator as a suggestion the client could adopt before distribution. Example that worked: an invented "free wellness checks for at-risk neighbors" angle was replaced by the client's real $69 Seasonal Efficiency Check and free second opinion, reframed as heat-readiness.
- **Know the editorial/offer boundary.** Safety tips, checklists-as-body-content, and seasonal advice printed *inside* the release are editorial — fine. The moment the release says people can *request, schedule, claim, or receive* something, it is an offer and must exist. ("Call us for our free heat-safety checklist" = offer; a bulleted tip list in the release = editorial.)
- **Boilerplate is sourced, not remembered.** The "About" paragraph is assembled only from the About page and homepage: founding year, owners, services, service areas, experience claim, rating/review count, license numbers.
- If a claim about the client cannot be confirmed from these sources, cut it or leave it as a bracketed placeholder for the client to fill.

## Step 2 — Find the news peg (timeliness + conflict)

A release is newsworthy only if it attaches to something that just happened. Score the angle against the seven newsworthiness factors — timeliness, impact, proximity, prominence, novelty, conflict, human interest — and don't draft until it clearly carries at least three. Search the web for:

1. **A verifiable external event or fresh data release** (< ~60 days old) relevant to the client's trade: a heat wave, a utility conservation request, a season opening, a new regulation, a local record, NOAA outlooks, FEMA programs, insurance data. Verify it with a web search; do not trust the brief's description of the event — find the actual utility release, NWS data, agency report, or local news story, and note the exact date and figures.
2. **Tension between that news and local reality.** The strongest hooks are contrarian: the official story points one way, the client's ground-level experience points another. (Example that worked: NOAA predicted a *below-normal* hurricane season — but the storm that flooded ~1,000 local homes never reached hurricane strength. Quiet forecast = complacency = the story.)

If there is no tension, there is no story yet — keep searching angles, don't pad the draft.

## Step 3 — Load the body with verified hard numbers

Search local news, county/state government pages, and agency reports for statistics that prove the client's central claim. State agencies are the goldmine for local businesses: health department surveillance stats (e.g., heat-related ER visit counts), governor proclamations, utility announcements, NOAA/NWS records. Target three layers:

- **The incident layer** — what actually happened locally, in numbers (rainfall totals, temperature records, gallons spilled, homes flooded, system capacity vs. peak load). These substantiate the spokesperson's anecdotal claims so they don't stand on vibes.
- **The institutional layer** — what government is spending, building, or reporting locally (project budgets, completion percentages, surveillance reports, proclamations). Look for the **gap angle**: the public-side story already in the local news cycle, with a private-side half only the client can solve ("the county's $41M dredge stops at the property line").
- **The stakes layer** — who is concretely affected and what it costs. One credible broader study, named precisely (journal, scale, finding), that explains why it matters to people (e.g., a Health Affairs study of 44M patients' claims). Cost math the reader feels (FEMA: one inch of floodwater = up to $25,000 damage) contrasted against the price of the client's fix.

Rules for every number:
- It must come from a source you fetched this session, with a URL you can hand the operator.
- Never invent, round up, or "remember" a statistic. If you cannot verify it, it does not go in.
- **Verify inherited statistics too.** If a draft you're revising cites a figure ($78.7B disaster, 95–96°F readings, "a recent study"), search and confirm it — and replace vague references with the named source.
- Prefer numbers with built-in contrast (capacity vs. peak, cost of prevention vs. cost of damage).

## Step 4 — Structure for journalists

- **Headline**: carries the conflict and at least one number; specific and active; no promotional adjectives ("revolutionary," "leading"). Data headlines outperform by ~36%. No company name in the headline unless the company is the news.
- **Subhead** (italic): the second-strongest fact plus the client's thesis — one sentence bridging the news event to what the client is actually doing about it, real offers only, with timeframe.
- **Lede**: the news peg with its date, then the client's angle — within the first two sentences.
- **Inverted pyramid**: dateline lede (the external event) → hardest local numbers in paragraphs 2–3 → broader-impact paragraph (the named study) → company response (real offers, prices, exact expiration dates) → quote → editorial tips list (optional) → CTA → secondary seasonal angle tied to a real service → About boilerplate → Media Contact block → `###`.
- **Quotes do work**: conversational, concrete, no corporate excitement ("we're thrilled"). Tie at least one quote directly to a verified statistic so the data and the voice reinforce each other, and let it connect the data to the offer in a human voice — insight plus empathy, not marketing fluff.
- **CTA restates only real offers** with their exact expiration dates.
- **Tips lists track an authoritative source** (e.g., the utility's own published guidance) so the advice is attributable, not invented.
- **Placeholders stay visible**: `[Spokesperson Name, Title]`, `[phone]`, `[Email]`, `[Website]` — never fill these with guessed values.
- **Length**: 400–600 words ideal for wire distribution. If the draft runs longer, tell the operator which paragraphs are the cheapest cuts rather than silently trimming.

## Step 5 — Humanize (remove the AI scent)

After the draft is structurally done, scrub it of AI writing patterns before delivering. Work through this loop:

1. Scan the draft for every pattern listed below.
2. Write a rewrite. Rewrite, don't delete: cover everything the original covers, keep the paragraph count, preserve the meaning and the register.
3. Ask: "What makes this still obviously AI-generated?" List the remaining tells.
4. Produce the final version that answers them, with zero em or en dashes in prose.

### Content patterns

- **Significance inflation.** Watch for: stands/serves as a testament, pivotal moment, vital/crucial role, underscores/highlights the importance, reflects broader trends, evolving landscape, setting the stage for, indelible mark. State the fact; cut the claim about why it matters to history.
- **Notability padding.** Listing media outlets or follower counts to prove something matters ("featured in X, Y, and Z"). Cite one source, with context for what it actually said.
- **Superficial "-ing" tack-ons.** Participle clauses bolted onto sentences to fake depth: "...highlighting the community's resilience", "...ensuring peace of mind", "...showcasing its commitment". Cut the clause or turn it into a sourced sentence.
- **Promotional language.** Vibrant, nestled, breathtaking, boasts, renowned, stunning, rich heritage, natural beauty, in the heart of, groundbreaking, must-visit, commitment to. Replace with neutral description. Editors smell a free ad instantly.
- **Vague attributions.** "Experts say", "industry reports", "observers have noted". Replace with the named source and year verified in Step 3.
- **Formulaic challenges/outlook sections.** "Despite these challenges... continues to thrive." Replace with concrete facts and dates.

### Language patterns

- **AI vocabulary.** Words that cluster in machine text: delve, crucial, pivotal, key (adjective), vital, landscape (abstract), tapestry, testament, underscore, showcase, foster, enhance, garner, intricate, interplay, vibrant, additionally, actually, valuable, enduring, emphasizing. One alone is nothing; several together are a tell.
- **Copula avoidance.** "Serves as", "stands as", "boasts", "features", "offers" where "is" or "has" would do. Use is/has.
- **Negative parallelisms.** "It's not just X, it's Y", "not only... but...", and clipped tailing negations ("no digging, no mess"). Write the positive claim as a real clause.
- **Rule of three.** Ideas forced into triads to sound comprehensive ("innovation, inspiration, and insights"). Break the rhythm: use two, or four, or one.
- **Synonym cycling.** Calling the same thing "the company", "the firm", "the business", "the local provider" in successive sentences. Pick one name and repeat it; repetition is human.
- **False ranges.** "From X to Y" where X and Y are not on a scale ("from water heaters to peace of mind"). List the items plainly.
- **Passive and subjectless fragments.** "No appointment needed. Results are guaranteed." Name the actor: "Homeowners do not need an appointment."

### Style patterns

- **Em and en dashes: zero in prose.** This is the hard rule, the single most reliable tell. Replace each one, in order of preference: a period (new sentence), a comma (tight aside), a colon (introducing an explanation), parentheses (true aside), or restructure. Catch spaced dashes and double hyphens too. (Format exceptions below.)
- **Mechanical boldface.** Bold sprinkled on phrases for emphasis. Plain text.
- **Bold-header bullet lists.** "- **Speed:** Service is faster..." Convert to prose or plain bullets.
- **Emojis.** None, anywhere.
- **Quote marks.** Match the client's existing document. If their materials use straight quotes, use straight quotes.
- **Title-case section headings.** Sentence case for headings inside the body. (The headline itself follows the client's convention; see exceptions.)

### Communication and filler patterns

- **Chatbot artifacts.** "I hope this helps", "let me know", "here is an overview", "would you like...". These are correspondence, not copy; delete.
- **Knowledge-gap filler.** "While specific details are limited...", "likely founded in...", "maintains a low profile". Say what is known from a source, or cut the sentence. Never dress a guess as a fact.
- **Sycophancy.** "Great question", "you're absolutely right". Delete.
- **Filler phrases.** "In order to" → "to"; "due to the fact that" → "because"; "at this point in time" → "now"; "has the ability to" → "can"; "it is important to note that" → cut entirely.
- **Excessive hedging.** "Could potentially possibly" → one qualifier, maximum.
- **Generic upbeat closers.** "The future looks bright", "exciting times ahead". End on a concrete fact or a real quote.
- **Hyphenated-pair overuse.** Keep the hyphen when the compound sits before the noun ("a flood-prone street"); drop it after ("the street is flood prone").
- **Fake profundity.** "The real question is", "at its core", "what really matters", and aphorism formulas ("X is the currency of Y"). State the ordinary point without the ceremony.
- **Signposting.** "Let's dive in", "here's what you need to know". Just say the thing.
- **Staccato drama.** Runs of short fragments for manufactured punch ("No permits. No digging. No surprises."). One short sentence lands; three in a row sound engineered.
- **Fake-candid openers.** "Honestly?", "Here's the thing:". A person being honest just says it.

### Don't over-edit (false positives)

Look for clusters of tells, not isolated hits. One em dash, one "however", or curly quotes alone prove nothing; Word auto-curls quotes and journalists love dashes. Polish is not a tell, formal vocabulary is not a tell, and dry prose without the specific patterns above is just dry prose. Do not flatten brainy words that are not on the list.

Preserve the human signals already in the draft: specific hard-to-fabricate details, mixed or hedged takes, varied sentence length, genuine asides and self-corrections, and the speech rhythm of real quotes. Prose the operator already approved gets the dash-and-quote scrub only, not a rewrite.

### Press-release format exceptions (keep)

These are wire conventions, not AI tells. Do **not** "fix" them:

- The AP dateline ("SARASOTA, Fla. — June 8, 2026 —") keeps its dashes.
- The centered `———` divider and `###` close stay.
- The title-case headline stays if the client's prior releases use it.
- Spokesperson placeholders, About boilerplate, and the Media Contact block stay untouched.

Final check before delivering: scan the body for `—` and `–` outside the dateline and divider. Any hit means the pass is not done.

## Step 6 — Verification pass (mandatory, after humanizing)

Go claim by claim through the finished draft and confirm each one is either:

1. sourced to a client page/post fetched this session (offerings, prices, dates, boilerplate),
2. sourced to an external page found this session (stats, events, studies), or
3. a visible placeholder.

Anything that fails all three gets removed or flagged to the operator. Pay special attention to verbs that create obligations: *offers, provides, includes, guarantees, free, complimentary, no purchase required*. Confirm the humanizing rewrite did not drift any number, date, offer term, or attribution away from its source.

## Step 7 — Report honestly

In the summary to the operator: state what was changed and why, link every statistic to its source, and disclose tradeoffs (what was cut to make room, where the word count stands vs. wire ideal). Note that the humanizing pass (Step 5) ran and which format exceptions were kept. Do not present unverified material as fact.

## Source: issues/open/wireframe-traceability-gate-and-split-stems.md
# Seeded Issue

## Observed Behavior

Two gaps surfaced in the same wireframing run. First, the section traceability gate logic exists only inside `scripts/verify-section-traceability-fixtures.ts`, so a worker running the gate on live deliverables has to copy the logic into a scratch script. Second, `kit/contracts.md` maps SERVICE-AREA and SERVICE-AREA-COMBO to single wireframe files, while the IA's cannibalization strategy requires county and city stems for both, so the worker split them and recorded the stems in `manifest.yaml` with no contract backing.

## Expected Behavior

The gate is a callable script that accepts output and context paths. The contract allows a template type to expand to several stems and names `manifest.yaml` as the source downstream skills read.

## Where It Happened

Consumer project, phase wireframing round 5, worker handoff notes 1 and 3.

## Reproduction Context

Run `arch-create-wireframe` on any LOCAL IA with county hubs and city pages. Recurs every run.

## Urgency

Low for the gate, medium for the contract. `write-content` and later skills that read stems from `contracts.md` instead of `manifest.yaml` will miss half the SERVICE-AREA templates.

## Recommended Direction

Extract the gate into `scripts/verify-section-traceability.ts` with path arguments, and have the fixture verifier call it. Update `contracts.md` so template types map to one or more stems and state that `manifest.yaml` is authoritative.

## Grounding Anchors

- `.claude/skills/arch-create-wireframe/scripts/verify-section-traceability-fixtures.ts` — only home of the gate logic
- `.claude/skills/arch-create-wireframe/kit/contracts.md` — single-file mapping for SERVICE-AREA and SERVICE-AREA-COMBO

## Source: issues/open/detector-rendition-blindness.md
# Seeded Issue

## User Intent Snapshot

A remediation round fixed a defect class across a large page set and verified the fix with a purpose-built detector. To guard against a detector that trivially reports success, the round validated the detector against the pre-change state and confirmed it reproduced the original defect count exactly. It then reported zero remaining occurrences, and an independent scan agreed. Several rounds later, a differently-constructed check found the same defect class still present on a large fraction of the same pages. The operator expected a verified fix to be fixed.

## Observed Symptom

The remediated data is rendered into output more than once, through two different presentations. The fix reached one presentation; the other kept emitting the defect. The verifying detector was written against the shape of the presentation that had been fixed, and that shape assumption made it structurally incapable of matching the defect in the other presentation — not merely likely to miss it, but unable to match it by construction.

The detector-validation step did not catch this, and could not have. Validating a detector against the known-positive baseline confirms it recognizes the defect *in the form the baseline contains*. When the baseline is drawn from the same presentation the detector was built for, the validation is circular: it proves the detector sees what it was shaped to see. Both the reported figure and the independent cross-check inherited the same shape assumption, so agreement between them added confidence without adding coverage.

The result is a verified-and-recorded zero that was true of one rendition and false of the deliverable as a whole, carried forward into project state as a green verdict.

## Expected Behavior

A verification claiming a defect class is eliminated should establish that claim over the delivered artifact, not over the subset of it matching the detector's structural assumptions. Where a check's validity depends on a structural assumption — the shape, nesting, or containment in which a defect can appear — that assumption should be stated as part of the verdict, so a reader can see what the zero is a zero *of*.

Detector self-validation should be recognized as evidence of sensitivity, not of coverage, and should not on its own license a claim of elimination.

## Violated Intent

Verification converts a claim into evidence. The specific value of a zero is its universality: it asserts that no instance survives anywhere. A zero that silently means "no instance survives in the places I looked, where where-I-looked is defined by the defect I was built from" is a categorically weaker claim wearing the stronger claim's notation.

The detector-validation ritual makes this worse rather than better, because it manufactures justified confidence. The round did more diligence than usual — built a detector, validated it against a known-positive, cross-checked with a second scan — and every one of those steps increased confidence while leaving the blind spot untouched. Diligence that cannot fail is indistinguishable from diligence that did not happen, and it discourages later re-examination precisely because the record shows the question was already investigated carefully.

Downstream, the false zero was recorded into workspace state as verified. Subsequent rounds treated the class as closed and built on that assumption, so the cost of the blind spot was not one missed defect but several rounds of accumulated work resting on it.

## Why This Is Systemic

The pattern is general to any verification of a fix, and nothing in the framework counteracts it:

- Ad-hoc detectors are written after the defect is understood, so they inherit the defect's observed shape as an implicit specification. This is the normal, and otherwise sensible, way such checks get built.
- Validating a detector against the pre-change baseline is the framework's best available anti-tautology practice, and it is blind to exactly this failure, because the baseline shares the shape assumption.
- Independent cross-checks are typically written from the same understanding of the defect, so they correlate rather than triangulate, while presenting as corroboration.
- Nothing requires a verification to state the structural assumption its result is conditioned on, so the assumption is not visible to reviewers and does not travel with the verdict into state.
- A single logical fact rendered through multiple presentations is a routine architecture, which means the precondition for this failure is ordinary rather than exotic.

## Broken Systemic Contract

The verification-evidence contract: "a reported zero means the defect class is absent from the deliverable." The framework permits a zero scoped to a detector's structural assumptions to be recorded in the same notation, with the same authority, and carried into state as green, with no channel for the scope qualifier that would make the claim honest.

## Scope Of The Problem

- Every verification of a remediation where the check is authored from the observed defect.
- Every deliverable in which one logical source is rendered through multiple presentations, where a fix can reach one and not another.
- The detector-validation practice itself, which currently confers more confidence than it earns.
- Workspace state and resume artifacts, which record such verdicts as green without their scope qualifiers, so the qualifier is unavailable to any later reader.
- Multi-round remediation work generally, since later rounds build on the closed-class assumption and multiply the cost of a false zero.

## Recommended Direction

Require verifications that claim elimination to state their coverage basis: what surface was searched, in what representation, and what structural assumption the result is conditioned on. Carry that qualifier with the verdict wherever it is recorded, so a green result cannot be read later as broader than it was.

Strengthen the anti-tautology practice from sensitivity to coverage. Detector validation against a known-positive should remain, but should be paired with a coverage argument: enumerate the places the defect class could appear — the renditions, containers, and representations the source data reaches — and show the check addresses each, or state which it does not. Where a defect is defined over a relationship between elements, require the containment scope to be stated explicitly, since the scope choice is usually the load-bearing assumption and is usually implicit.

Prefer verifying over the final delivered artifact rather than over intermediate sources, and where multiple renditions of one source exist, treat "which renditions were checked" as a required part of the verdict rather than an implementation detail.

## Acceptance Criteria

- A verification claiming elimination records the coverage basis and structural assumption its result depends on.
- That qualifier travels with the verdict into workspace state and resume artifacts.
- Detector validation against a known-positive is documented as evidence of sensitivity only, and does not by itself support an elimination claim.
- Where one source renders through multiple presentations, a verdict states which were checked.
- Verifications whose coverage genuinely is complete are unaffected in outcome and gain only the explicit qualifier (regression-locked).

## Constraints And Exclusions

- Do not mandate a specific detector implementation or a fixed enumeration of rendition types; the requirement is that the assumption be stated, not that it take one form.
- Do not remove detector-vs-baseline validation; it is useful and should remain, correctly scoped.
- Fixing the specific defect that exposed this, and re-verifying the affected pages, is local remediation and out of scope.
- The separate defect whereby a dispatched objective can go unexecuted is tracked in its own issue, though it delayed discovery here.

## Sanitized Evidence Summary

A remediation round corrected a link-labelling defect across a large page set and verified it with a detector requiring the colliding elements to share one containing leaf. It validated that detector against the pre-change build, confirming it reproduced the original defect count exactly, then reported zero remaining occurrences; a second independent scan over the built output agreed. The underlying data renders twice per page — once as a list of standalone links and once as prose. The fix and both checks addressed the prose rendition. In the list rendition each link is its own leaf, so the leaf-containment assumption made the collision unmatchable by construction. A later check scoped to the containing element found the defect present on a large fraction of the same pages, and it was confirmed directly in the delivered output. The intervening rounds had proceeded treating the class as closed and verified.

## Grounding Anchors

- .claude/docs/reference-index.md
- .claude/docs/validation.md
- .claude/workflow/orchestrator/verification.md
- .claude/workflow/skill-shape-contract.md

## Doc/Code Tensions

- The verification runbook directs the orchestrator to run verification gates and advance state on pass, with no requirement that a verdict carry the scope or structural assumption it was established under; state consequently records unqualified green verdicts for scope-qualified results (diverged).
- Detector-versus-baseline validation is treated in practice as sufficient grounds for an elimination claim, while it establishes only that the check is sensitive to the defect in the form the baseline contains; no documented surface states that limit (diverged).

## Source: issues/open/script-firing-unverified.md
# Seeded Issue

## User Intent Snapshot

An operator reported a marketing-critical tag ("GTM not firing, though I can see it in the page source") and asked, before any task is handed back to them, for assurance that the build workflow actually checks that third-party scripts are not blocked — "if this is all done through an AI workflow, the workflow needs to be adjusted to handle this." The intent is that the page-generation skill, not the operator, should be the party that confirms declared third-party scripts (tag manager, pixels, call-tracking, booking embeds) actually execute in a real browser before the work is presented as done.

## Observed Symptom

For the pages under investigation the tag was, in fact, firing: loaded in a real browser, the tag-manager bootstrap ran, its container initialized, the container script request completed, and every downstream tag (call-tracking dynamic-number-insertion, ads conversion, social pixel, analytics) fired. The reported "not firing" was therefore attributable to causes outside the generated page code (a different/undeployed surface, a container-side tag/consent configuration, or a client-side blocker).

The systemic symptom surfaced only because a human went looking with browser tooling. The page-generation skill's own verification suite proves script *presence and shape* in the built HTML — a declared analytics ID appears in `dist`, an inline script is a literal rather than a bundled module, the consent lifecycle has the right HTML shape — but no gate ever loads a built page in a browser and observes that the scripts *run*. The subroutine that installs the tag manager delegates that last check to a person: it instructs "use the browser DevTools Network tab to verify." Presence is gated by the machine; execution is gated by the operator's eyes.

## Expected Behavior

A page-generation workflow that installs third-party scripts should verify the behavior it installs them *for* — that the scripts execute and reach their endpoints — not merely that their text is present and well-formed in the output. The renderer's intent is "this container/pixel/embed runs for a real visitor"; the framework builder that already renders the page and already ships browser automation should be able to assert that intent automatically, and should not be able to hand a page-generation task back as complete while the only proof that the scripts run is a manual human check.

## Violated Intent

The workflow's implicit promise — "when this skill reports a page as built and verified, its declared third-party integrations work" — is only partly kept. The skill guarantees the scripts are *shipped correctly as text*; it does not guarantee they *do anything*. The operator asked to be removed from the role of last-line script-execution checker, and today the contract structurally keeps them in it.

## Why This Is Systemic

This is not about one tag on one site. It is a property of the shared build-and-verify contract:

- The failure mode it guards against is generic to the renderer. The builder can, by omitting the "ship verbatim, run in place" directive on a `<script>`, cause the bundler to relocate that script into a deferred module and silently break any tag manager or pixel that must run in place. The same class of silent break is reachable through a content-security-policy interaction, a consent-gate misconfiguration, or a mis-ordered init — none of which a static HTML scan reliably catches.
- The verification suite is defined once, centrally, and applied to every page the skill builds. Its gates are uniformly static: they read the built output as files. There is no runtime-behavior gate in the set, even though the framework already ships the exact capability one would need (a browser-automation connector and a reusable browser-pack invocation path used elsewhere for live verification).
- The only place the contract acknowledges runtime verification, it offloads it to a human ("verify in DevTools"). That makes operator vigilance a structural dependency of correctness rather than a backstop.

Because the gap lives in the shared verification contract and the analytics subroutines of the builder skill — not in any one generated page — it recurs for every site and every future page the skill produces.

## Broken Systemic Contract

The build-verification contract asserts, in effect: "static conformance of the built output is sufficient evidence that a page's declared behavior is correct." For behaviors that are purely structural (routes exist, IDs present, one H1, sitemap parity) that holds. For behaviors that are *executed at runtime by third parties* — a tag manager booting, a pixel firing, an embed loading — static conformance is necessary but not sufficient, and the contract currently treats it as sufficient. The missing invariant: **a declared runtime integration must be proven to execute in a real browser before the build is reported verified.**

## Scope Of The Problem

- The centrally-defined verification-gate set of the framework's Astro page-builder skill, which today contains only static gates.
- The analytics/third-party-script subroutines of that skill, which document runtime verification as a manual operator step rather than an owned automated gate.
- The reusable browser-automation / browser-pack invocation surface the framework already ships, which is the natural engine for the missing gate but is not wired into the builder's gate set.

Out of scope: any one consumer project's pages. The consumer pages that exposed this already ship the correct "run in place" directive on every tag-manager script; they are evidence, not scope.

## Recommended Direction

Add a blocking **runtime script-execution gate** to the page-builder skill's verification set, analogous to the existing static analytics-ID-presence gate but observing behavior instead of text:

- Load each built page (or a representative, config-declared subset) in a real browser via the framework's existing browser-automation/browser-pack path.
- Assert, for each declared integration, the runtime facts that prove it fired — for a tag manager: the data layer received its start event, the container object initialized for the declared container id, and the container-script network request completed; for other declared embeds/pixels: their loader request completed and their expected global/DOM effect is present.
- Drive the gate from the same analytics/embed configuration the builder already consumes, so it verifies exactly what was declared, and pass trivially (no-op) when a project declares no third-party scripts.
- Fail closed and block handoff on any declared integration that does not execute, with a diagnostic that distinguishes "script absent/misbuilt" from "script present but did not run."
- Retire the manual "verify in DevTools" instruction in the analytics subroutine in favor of the owned gate, keeping DevTools only as an optional debugging aid.

## Acceptance Criteria

- The builder skill's verification-gate set includes a runtime gate that loads built pages in a browser and asserts declared third-party scripts execute; it is blocking and runs before task handoff.
- A page whose tag-manager script is (deliberately, in a fixture) demoted from "run in place" to a bundled/deferred module — so it is still present in output but does not run — fails the new gate, while the existing static gates still pass. This proves the gate catches what static checks miss.
- A page with correctly-firing integrations passes the gate; a project with no declared third-party scripts passes trivially.
- The analytics subroutine no longer names manual DevTools inspection as the verification of record for script execution.
- The gate reuses the framework's existing browser-automation/browser-pack capability rather than introducing a parallel browser stack.

## Constraints And Exclusions

- Do not fix or restructure any individual consumer project's pages as part of this issue; they are evidence only.
- Do not introduce a second, parallel browser-automation mechanism; the framework already ships one and the raw engine path is policy-gated in favor of the connector/browser-pack surface.
- Do not overreach into container-side configuration correctness (e.g., whether a specific tag has the right trigger inside the tag-manager dashboard) or into third-party blockers/consent choices a visitor controls; the gate's remit is "the declared script executes and reaches its endpoint from a clean browser," not "every downstream tag is business-correctly configured."
- Related sibling seed `render-behavior-unverified` covers the deploy-time worker-routing precedence for the review widget; keep this issue scoped to build-time third-party *script execution* in the page-builder skill and do not merge the two contracts.

## Sanitized Evidence Summary

- During investigation of a reported "tag manager not firing" symptom, a live browser probe showed the tag manager and all downstream tags executing correctly, while the page-builder skill's own verification suite — which had no reason to flag anything — contains only static output checks and no runtime-execution check.
- The builder's tag-manager subroutine mandates the "run in place" script directive (so presence/shape is protected) but records runtime verification as a manual human DevTools step, leaving script *execution* ungated by the machine.
- The framework already ships a browser-automation connector and a reusable browser-pack invocation path used elsewhere for live verification, so the capability to close the gap exists and is unused by the builder's gate set.

## Grounding Anchors

- issues/config.yaml
- .claude/skills/dev-build-astro/verification-gates.json
- .claude/skills/dev-build-astro/subroutines/analytics/gtm.md
- .claude/skills/_shared/subroutines/invoke/browser-pack.md
- .claude/skills/_shared/subroutines/connectors/browser-automation.md
- issues/open/render-behavior-unverified.md

## Doc/Code Tensions

- The tag-manager subroutine (`analytics/gtm.md`) documents runtime verification as a manual operator action ("Use DevTools Network tab to verify"), while the skill's gate manifest (`verification-gates.json`) claims to be the authority for verifying built output. The tension: the document assigns the runtime-execution check to a human, and the gate system silently declines to own it — so no automated surface owns "the declared scripts actually run," even though the framework ships the browser capability to do so.

d add `validation/schema-validation` to the seo-validation phase subroutines. Lint (A83) rejects blueprint prose outputs that no phase YAML declares.
A105. Kit `BaseLayout`: `noIndex` suppresses the canonical and `og:url`; robots meta lives only in the layout, never in page-level `slot="head"`.
A106. `analytics/apply-config` decides the CSP posture once (hash via `experimental.csp` or `'unsafe-inline'`) and writes the full header set to `analytics-config.yaml`, so `prep/emit-deploy-config` copies rather than re-derives it.
A107. Add a `deployment-intake` step (or fold into project-init) that writes `deploy-accounts.yaml` and `infrastructure/deploy.yaml` from operator answers before the build phases start, so phase 33 never opens with zero inputs.

## Source: dr-maintenance factory-update run (2026-09-14)

### F41. `/admin-factory-update` and the sibling script-lane admin commands cannot be invoked argument-less

Evidence: `admin-factory-update` is `user-invocable` with `argument-hint: "(no arguments)"`, yet its SKILL.md carried the `_template` shell lines `!` `cat "$(git rev-parse --show-toplevel)/${ARGUMENTS#/}"` and `!` `bun .../inject-context.ts admin-factory-update "$ARGUMENTS"`. With `$ARGUMENTS` empty the first cats the repo root ("Is a directory") and the second exits 2 on a usage error, so the slash command aborts before its body loads. Guarded both lines with `[ -z "$ARGUMENTS" ] ||` in this repo and the client repo (framework `4ee6287a9`). The same fragility exists on every argument-less script-lane admin command, and also breaks when a script-lane skill is crossed into via the `Skill` tool rather than a slash command: `$ARGUMENTS` is not populated for tool-based invocation, so `admin-fetchmerge` invoked through the canonical Skill lane (as `admin-factory-update` step 3 instructs) hits the identical empty-args cat failure.

A108. Make the `_template` shell lines no-ops on empty `$ARGUMENTS`, and apply the guard to every `user-invocable` skill whose `argument-hint` declares no arguments. `scan-skill-shape` should reject an unguarded `${ARGUMENTS...}` shell line paired with a no-argument hint. Separately, define how `$ARGUMENTS` reaches a script-lane skill invoked through the `Skill` tool (not a slash command); until then `admin-factory-update` cannot cross into `admin-fetchmerge` through the canonical lane it documents.

### F42. `local-business-website` phase renumber has no consumer-state migration

Evidence: the merged blueprint inserted `deployment-intake` (checkpoint, index 24) and split `development-data-extraction` and `development-page-assembly` into prep/finalize, shifting every phase from `development-foundation-verify` onward by +2. The live dr-maintenance workspace sat at `current_phase_index: 32, phase: seo-validation`; under the new blueprint index 32 is `development-page-assembly-finalize` and `seo-validation` is index 34. `admin-apply-framework-update`'s reconcile core returned the workspace "clean" (0 hard-block, 0 repair) because it reconciles only skill-name staleness (renames/removals), and there were none. Phase-table rebuilding is the owner's model-wrapper step, which the deterministic core does not run, so a pure index shift is silently missed. The orchestrator remapped state by hand to `current_phase_index: 35, phase: deployment-prep`.

A109. The reconcile core must detect phase-index drift: for each live/dormant workspace, resolve the recorded `phase` name against the merged blueprint's ordered phase list and, when its index moved, flag the workspace (repair for dormant, hard-block for live) with the old→new index. A rename-only reconciliation that leaves `current_phase_index` pointing at a different phase is a silent contract break, exactly the failure factory-update exists to prevent.
A110. When a blueprint inserts a checkpoint phase (here `deployment-intake`) upstream of a live workspace's current position, reconciliation must surface it as MANUAL ATTENTION: the operator decides whether to run the newly-inserted checkpoint or record its responsibility as discharged, never silently skip it.

### F43. `-X theirs` unrelated-histories merge leaves `.claude` a hybrid

Evidence: `admin-fetchmerge` merges with `--allow-unrelated-histories -X theirs`. `-X theirs` only decides *conflicting* hunks; non-conflicting local hunks to a file upstream also changed are kept, so 29 `.claude` skill/blueprint files retained local content (e.g. `dev-build-astro/SKILL.md` kept `agent:`/`background:` frontmatter and a `## Handoff` block upstream had deleted). The result passed the merge but left `.claude` a mix of upstream and stale local, which is what the ownership rule (".claude upstream-preferred") is meant to prevent, and it produced hook typecheck noise. Corrected by taking upstream `.claude` wholesale (`git checkout <upstream> -- .claude`) while preserving the 8 genuinely local-only files the preflight had listed.

A111. For `.claude/**` (except the six protected root artifacts) the merge must take upstream wholesale, not `-X theirs` union: after the merge, `git checkout <upstream_sha> -- .claude` then re-add the preflight's `local_only_paths`. `-X theirs` on unrelated histories does not achieve "upstream-preferred" for files present in both trees.

## Agent findings
- None yet. Charted later.
