# Slot B: K2 scope position

Blind round, 2026-10-05. Read the requested chart, intake, conservation answers, scope fork and merged map. No other slot's scope or IA-check output was read. Repository evidence below was inspected at HEAD `852bf22ef`, newer than the map's `debdc6494`. Research tiers follow the chart. Recommendations are scope choices, not authorization to change runtime code or model pins.

## SC1 Blueprints and workflow documents

**Options:** O1 include first-party model-facing instructions in both roots. O2 exclude both and rewrite only skills and their injected dependencies. **Recommend O1.** The operator's intake covers skills, libraries and injected material, while CHART's destination includes injected documents. Explicitly extend that boundary to the orchestrator instructions which choose and verify those skills. Keep executable phase definitions and structured metadata fixed under the existing exclusions.

**Research, better-than-training, repository, read 2026-10-05:** `.claude/workflow/orchestrator.md:3–9,38` assigns its instructions to the default instance and describes worker injection. `.claude/workflow/orchestrator/startup.md:25–43` makes the main session resolve and read the active blueprint. Normal workers receive handoffs and route documents, not the complete orchestrator manual. “Never read by a fork” would be too broad: `meta-create-blueprint/SKILL.md:176` explicitly reads the global blueprint template during authoring.

Git HEAD markdown measured as JavaScript UTF-16 length: 11 production blueprints **425,092**, global blueprint authoring template **7,804**, excluded extension fixture **1,887**. Workflow contains 37 markdown files, **278,714**, including the 23,221-character skill-shape contract. These are stored-source sizes, not the amount every session loads.

**Pins and overlap:** blueprint checkpoint sets are exact at `.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts:83–110`. Phase Contracts headings/tables are parsed at `.claude/hooks/infrastructure/phase-contracts-coverage.ts:166–197`; `.claude/workflow/scripts/contracts-verify.ts:943–966` consumes them. Preserve these interfaces and test them after prose changes. The map's active-overlap list is stale: current `git diff main...<branch> --name-only` is empty for paged-injection, component-build-split, extension-routes, host-version-floor, route-required, analytics-early-install and substrate-verify-route. Context-acceptance still has 25 changed files, including five workflow **scripts**, not workflow markdown. Refresh exact changed-file intersections at leaf handoff. Do not delay all blueprint/workflow prose because an older map named #122.

**Pitfalls and removal:** compressing phase tables as prose can break dispatch or remove a checkpoint. Put executable cells, phase identifiers and parsed headings in the protected register and rewrite around them. Count workflow/blueprint units separately, not as savings inside every consuming skill. Preserve main-session reading order and explicit worker reads.

## SC2 Authoring surface

**Options:** O3 include `_template`, both named meta skills, principles-meta and skill-shape-contract. O4 exclude them and rewrite only existing consumers. **Recommend O3.** Otherwise authoring continues producing instructions outside the agreed rewrite rules. Timing remains K6, as requested.

**Research, better-than-training, repository, read 2026-10-05:** `meta-create-skill/SKILL.md:158–168` consumes shape-contract sections and multiple kit templates. `meta-update-skill-subroutines/SKILL.md:229,286` consumes principles and selects a template. `.claude/workflow/skill-shape-contract.md:35–41` requires a literal cross-skill lane sentence, so this surface includes protected interfaces, not just stylistic advice. The three authoring directories contain 27 markdown files, **183,687** characters. Principles-meta adds **3,656**. The shape contract adds **23,221**, already included in SC1's workflow size. Assign it one owner and count it once.

**Pitfalls and removal:** editing `_template` alone misses the meta skills' distinct templates. Include each template they actually select and verify generated output retains the same obligations. Distinguish source authoring templates from generated slot files, fixtures and runtime manifests. Preserve required placeholders and schemas. Do not “modernise” force words by weakening BLOCKING, MUST or verification requirements. A timing choice does not remove any of these files from scope.

## SC3 Client-facing wording and templates

**Options:** O5 allow proposition-preserving changes to unparsed wording, with protected regions fixed. O6 freeze all client-facing text byte for byte. **Recommend O5.** Conservation protects what a question asks, which choices it permits, and what a deliverable must contain. It does not require identical wording everywhere. Keep content from actual client deliverables and runtime answers outside the source rewrite.

**Research:** operator tier, `forks/conservation-proof.md`, answer 1a, 2026-10-05 permits rewording while preserving every proposition and force. Better-than-training, repository, read 2026-10-05: `arch-create-ia/subroutines/detection/business-scope.md:81–89` contains both a quoted routing question and specific ambiguity cases. The architecture template has a literal tree grammar at `kit/architecture-template-physical-location-business.md:30–44`. `write-satellite-publish-cadence/scripts/run-drip-cadence.ts:324–331,584–593` hashes prompt-template bytes to select and validate canned output.

**Pitfalls and removal:** generic shorter questions can omit a routing distinction, and cosmetic prompt changes can invalidate hash-selected fixtures. Audit question conditions and choices, template fields, examples and report requirements semantically. Freeze literal commands, enums, placeholders, machine-consumed markers and hash-pinned prompts under K3. A collision with an incorrect protected sentence needs its explicit disposition, not a fixture refresh hidden in a prose rewrite. Do not turn every human heading or sentence into a new byte-level test.

## SC4 Stale domain facts

**Options:** O7 include researched domain corrections as explicit meaning changes separate from compression. O8 preserve domain facts and modernise only model-facing wording. **Recommend O7**, subject to K4's authority decision. Preserving an identified false claim forever conflicts with the operator's instruction to fix contradictions. Calling an unresearched preference “modernisation” also fails conservation.

**Research, better-than-training, primary Google documentation, read 2026-10-05:** `arch-create-ia/libraries/ecommerce-ia-guide.md:227` attributes search-engine sequencing to `rel=next/prev`. Google's [pagination documentation](https://developers.google.com/search/docs/specialty/ecommerce/pagination-and-incremental-page-loading), updated 2025-12-10, says Google no longer uses those tags, while other engines may. It instead describes crawlable sequential links and individual page URLs/canonicals. Correct the Google claim without inventing a universal ban.

`arch-create-ia/libraries/product-page-guide.md:21` gives a blanket duplicate-content penalty as the reason to avoid manufacturer descriptions. Google's [SEO Starter Guide](https://developers.google.com/search/docs/fundamentals/seo-starter-guide), updated 2025-12-10, distinguishes duplicate URLs and inefficient crawling from a manual penalty. Its [spam policies](https://developers.google.com/search/docs/essentials/spam-policies), updated 2026-08-28, separately cover manipulative scraping and low-value scaled content. These sources support correcting the blanket rationale, not declaring copied manufacturer content harmless.

**Pitfalls and removal:** silently replacing a false rationale obscures an intentional meaning change and can contradict another skill or test. Record the old claim, current primary evidence, proposed replacement, affected consumers and authority decision. Keep the correction distinguishable from no-loss compression and establish the rewrite baseline after the correction. Preserve unresolved facts until decided, explicitly recording the gap. Do not promise a complete SEO or product-domain overhaul without finding-specific evidence.

## SC5 Other scope boundaries the map needs

**Options:** O9 include additional framework-owned instruction sources only when a consumer actually reads or emits their text. O10 restrict work to the named roots even when equivalent instructions live elsewhere. **Recommend O9**, with an explicit inventory rather than a repository-wide Markdown sweep.

**Research, better-than-training, repository, read 2026-10-05:** `.claude/workspaces/global/blueprints/_template.md` is an authoring source, not a test fixture (`meta-create-blueprint/SKILL.md:176`). The same skill places companion contracts and templates under sibling workspace umbrella folders (`:194–201`), outside `/blueprints/`. `.claude/skills/_shared/scripts/make-batch-slots.sh:15–41` owns generated slot Markdown. The existing exclusions already require editing its source instead of generated copies. These boundaries must appear in the inventory even if little text there needs rewriting.

Also distinguish **frontmatter prose values** from protected keys and structural values. Anthropic's [Claude Code skills documentation](https://code.claude.com/docs/en/skills), primary/better-than-training, read 2026-10-05, explains that descriptions influence automatic skill selection. Keep description trigger coverage and scope under the semantic audit. “All frontmatter is protected” would unnecessarily exclude model-facing prose, while changing names, pins, tools, routes, enums or array order remains excluded.

**Pitfalls and removal:** directory location alone does not establish ownership or runtime use. Include a workspace companion guide only with a named first-party consumer. Exclude imported third-party reference material, fixtures, unit briefs, handoff values and generated outputs as already agreed. For emitted prose embedded in a generator, change only that owned prose, preserve executable behavior and generated-file equality, and do not claim the entire script as Markdown savings. Additional hook/runtime implementation, new parsing systems and dependency cleanup remain outside this scope round.

No tests or model sessions were run. `ia-check-B.md` was written first. This is the final output file for this request.
