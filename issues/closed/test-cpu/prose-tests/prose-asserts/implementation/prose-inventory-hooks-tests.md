# Prose-Assertion Inventory — .claude/hooks/tests/

Scope: assertions on text read from **committed git-tracked markdown** (.claude/skills/**/SKILL.md + subroutines/libraries, .claude/agents, .claude/workflow/**, .claude/workspaces/**, docs, README/CLAUDE/AREA.md). Files reading only mkdtemp/tmpdir fixtures or tests/fixtures/** are OUT. Fixture trees that are *copies* of committed md and then asserted still count (content is committed-sourced) — noted per file.

Legend:
- **P** — prose wording asserted verbatim (natural-language sentences in doc body)
- **F** — frontmatter field asserted (name, routes, unit_execution, batch, model/effort pins, checkpoint, inputs, argument-kind, project_binding)
- **L** — literal token consumed by code (HALT codes, path literals, regex anchors like the `!` + inject-context.ts line, stale-path fragments, error-code strings, `## Library: <path>` emitted headings)
- **H** — heading/table shape parsed by code (blueprint phase headings, doc step sections, table rows)

**pure-P** = every committed-md assertion in the file is P-class (deleting P-asserts removes all committed-md coupling; file may still have non-md tests).
**MIXED** = file combines P with F/L/H committed-md assertions.
Consumers named only where a real consumer exists; "none" = assert targets the doc as the source of truth itself (invariant pin).

---

## A. Files WITH P-class assertions

### A1. PURE-P (all committed-md asserts are P)

| File | Line(s) | Asserted text | Source md |
|---|---|---|---|
| research-voc-context.test.ts | 22-24 const; 73-74 asserts | 'Quote real language with a source tag; never paraphrase into marketing-speak. When direct sources are thin, label inferred phrasing as a hypothesis — never as a real quote.' — toContain in committed file AND in injector stdout | .claude/skills/_shared/libraries/r0-intel-method/voc-mining.md |
| workflow-forbidden-phrases.test.ts | scan loop | 'Skip PROCEED Gate' (absence, forbidden prose) | .claude/workflow/*.md (walk) |
| retirement-signals.test.ts | ~330 | 'halt runbook names the retirement case' — toContain retirement wording | .claude/workflow/orchestrator/halt.md |
| landing-writer-context.test.ts | ~135-160 | Step-2 section of SKILL.md must carry voc wording; TOOL_TOKENS absent from skill bodies | write-draft-landing-copy SKILL.md + subroutines |
| website-writer-context.test.ts | 147-171, 181-183 | titleFormula tokens must be absent from write-batch SKILL.md stdout + libraries templates + subroutines (usability-readability.md, r1-r7-execution-method.md) — prose-quality pin | write-batch SKILL.md body, libraries/*.md |
| extension-selection-flow.test.ts | 55-75 | 'This refusal is terminal.', 'do not append', 'Do not reconstruct selected', 'conversation summaries and resume-state.md never become their source of truth' | admin-select-extensions/SKILL.md, workflow/orchestrator/startup.md, state-and-modes.md, templates/workspace-state-template.md |
| strategy-output-relocation.test.ts | DISCOVERY_PATH asserts | 'Read' column wording, 'authoritative for positioning', 'older than the raw business folders', 'surface the staleness' | business-data-discovery.md |
| context7-connector.test.ts | 174-175 | md must NOT contain 'HALT' | _shared/subroutines/connectors/context7.md |
| media-manifest-relocation.test.ts | 7, 38-40 | STALE_FRAGMENT 'business/media/media-manifest.json' absent from ALL committed content under .claude | whole-tree prose/path scan |

Borderline P-vs-L in A1: stale-fragment and forbidden-phrase scans assert *absence* of a token; the token is prose/path prose, not a code contract, so P.

### A2. MIXED (P + F/L/H committed-md asserts)

| File | P sites | Other committed-md asserts |
|---|---|---|
| analytics-config-contracts.test.ts | ~118-121: integrations line 'must drop the stale gtm.parent_account_id / ga4.parent_account_id wording' (P) | L80-144: blueprint phases[], route names, inputs.mode, checkpoint flags (F); L165-178 step file token reads (L); ~228-235 gate-row literals OIV-LAND-001, landing-offer-import-verify (L) |
| landing-writer-context.test.ts | TOOL_TOKENS absence (P); Step-2 prose | VOC_MINING_REL '## Library: …' heading (L); SKILL.md frontmatter inputs (F); voc table row (H) |
| website-writer-context.test.ts | titleFormula / nameForbidden prose pins (P) | '## Library: libraries/writer-brief.md' heading shape (L); '## Principles' absence (H) |
| extension-selection-flow.test.ts | refusal/resume prose (P) | 'selected_extension_ids: []' frontmatter template line (F); '/admin-design-mini-blueprint' skill ref (L) |
| strategy-output-relocation.test.ts | discovery-doc wording (P) | '<strategy_path>/*.md' template row (H/L) |
| research-voc-context.test.ts | INFERRED_RULE sentence (P) | '## Library: libraries/local-facts.md' heading (L); route arg to injector (F) |
| research-route.test.ts | 'drops the old area lists' — 'Emphasizes geographical entity vectors', 'location_details.neighborhoods/landmarks' absent; 'inputs.area_facts' present (P) | routes map toEqual (F); route table rows (H); blueprint phases + business_paths (F) |
| page-assembly-fidelity-carrier.test.ts | 47,57,62,65: 'Prep must carry HOME source…', 'Batch must keep no-mockup path inert', 'Schema prose must document page_id', 'One canonical source per (surface,page_id) pair' (P) | 50-51 HALT codes (L); 69 'key: chosen_variant_path' (F); 71 blueprint phase name (F) |
| orchestrator-wrapper.test.ts | satellite wrapper doc prose asserts (P) | SKILL.md + subroutine file reads with token checks (L) |
| client-voice-spine.test.ts | FORBIDDEN_WRITER_TEXT tokens absent from committed SKILL.md (P) | EXPECTED_TIER model/effort pin (F) |

## B. Committed-md readers with ZERO P (F/L/H only — keep)

| File | Class | What it asserts on committed md | Consumer |
|---|---|---|---|
| validate-yaml-frontmatter.test.ts | F | ~L298 'project_binding: offer_slug' in advertising-landing-page.md | validate-yaml-frontmatter.ts |
| validate-handoff-schema.test.ts | F | subroutine *.md discovery (~L2081) + real skill inputs from committed SKILL.md (L6528,6774) | validate-handoff-schema.ts |
| handoff-resolver.test.ts | F/L | input-verification-prompts.md (L1634) | handoff-resolver.ts |
| validate-parallel-execution.test.ts | F | SKILL.md frontmatter (subroutine_path, unit_execution) | validate-parallel-execution.ts |
| parallel-execution-mandate.test.ts | F | unit_execution frontmatter + subroutines dir walk across all SKILL.md | validate-parallel-execution.ts |
| unit-execution-lanes.test.ts | F | unit_execution *_pattern fields across all SKILL.md | validate-parallel-execution.ts |
| context-paging-walk.test.ts | F/L | all SKILL.md frontmatter (argument-kind/routes) + PAGE_USABLE line-length over committed injectable md | inject-context.ts page split |
| inject-context.test.ts | L/H | '## Subroutine: <id>', '## Library: libraries/<name>.md' headings emitted from committed skill md | inject-context.ts |
| apply-change-routes.test.ts | L | injected subroutine headings for real skills | inject-context.ts |
| audit-routes.test.ts | L | same | inject-context.ts |
| batch-lane-fixtures.test.ts | L | ~L396: '## Subroutine: units/dilutor-choice', '## Subroutine: targeted/repair-links' | inject-context.ts |
| foundation-split-acceptance.test.ts | L | L201 '## Subroutine: targeted/apply-change' | inject-context.ts |
| gate-repairs-adapter.test.ts | L | L285 '## Subroutine: targeted/missing-fields' | inject-context.ts |
| direct-variant-route.test.ts | L | L132-160 '## Subroutine: prep/variant-planner', '## Unit brief: ', '## Subroutine: build/variant-builder', 'phases/rendered-variant-review' | inject-context.ts |
| batch-size-fit.test.ts | F | committed SKILL.md route/unit declarations | batch-fit |
| composition-spine.test.ts / csp-spine.test.ts | F | skillPin() reads committed SKILL.md model/effort | checkChildTier |
| media-intake-spine.test.ts | F | skillPin() model/effort from committed SKILL.md (L681) | checkChildTier |
| declared-surfaces.test.ts | F | skillPin() L73 | checkChildTier |
| finished-site-review.test.ts | F | skillPin() L86 | checkChildTier |
| schema-spine.test.ts | F | skillPin() L106 | checkChildTier |
| local-area-facts.test.ts | F | declaredPin on review SKILL.md (L63) | checkChildTier |
| skill-effort-pins.test.ts | F | effort pins across committed SKILL.md | effort oracle |
| backlink-audit-spine.test.ts | F | extractFrontmatter L133 | tier pin |
| contracts-verify.test.ts | F | T68 L715-717 collectEffortOracleFindings on live repo | effort oracle |
| slot-render.test.ts | F/L | committed SKILL.md batch.units keys + the inject-context line shape parsed to compute expected --render output (L52,59,88) | inject-context --render |
| context-page-cli.test.ts | L | page bodies equal buildContext text over committed md | inject-context --page |
| posttool-read.test.ts | F | skill-log-template.md frontmatter has result/written/failed/warnings (L232-240) | posttool read gate |
| posttool-skill.test.ts | L | SKILL.md inject-line shape | posttool-skill.ts |
| checkpoint-skip.test.ts | F | copies committed backlink-portfolio-audit.md into temp root for approval_required proof (L133) | checkpoint-skip gate |
| phase-decomposition-rules.test.ts | F | parses committed local-business-website + advertising-landing-page blueprint phases, asserts phase names + parallel-with refs | parseBlueprintPhases |
| blueprint-checkpoint-cadence.test.ts | F | exact checkpoint phase-name sets per committed blueprint | blueprint parser |
| blueprint-resolution.test.ts | F | shippedBlueprints() name sets | blueprint-resolution.ts |
| blueprint-call-refs.test.ts | F | real blueprints' invokes_blueprint resolution | blueprint-resolution.ts |
| blueprint-pack-refs.test.ts | F | real blueprints' browser_packs refs | pack registry |
| extension-verify-gates.test.ts | F | committed blueprints via listBlueprints (real-blueprints section ~L347) | extension gate |
| write-lane-reachability.test.ts | F | scanLiveWriteLaneReachability over copied committed tree | write-lane validator |
| verification-gates.test.ts | F | L348-359 dev-build-astro SKILL.md routes vs verification-gates.json; skills with phase doc must have gates json | verification-gates |
| satellite-replay-consumer.test.ts | L | L139 rewritten consumer SKILL.md contains inject-context path (consumer root copy) | injector rewrite |
| validate-log-route.test.ts | F | committed route declarations on temp copies | log-route validator |
| log-facts-contract.test.ts | L | generated output equality vs committed _shared/log-facts-contract.md | log-facts.ts |
| paths.test.ts | L | resolveRepoPathField on '.claude/workflow/orchestrator.md' (path math, not content) | paths.ts |

## C. Non-test scripts invoked by package.json lanes

| Script | Lane | Committed-md reads | Asserts |
|---|---|---|---|
| scan-context-loading.ts | hooks:verify-libraries | walks all committed SKILL.md, parses frontmatter libraries/context_loading | F (field consistency) — zero P |
| scan-mojibake.ts | hooks:verify-mojibake | walks .claude/workflow + .claude/skills for mojibake regexes | L-pattern scan — zero P |
| test-satellite-network-paths.ts | test:satellite-network-paths | none (json only) | — |

## D. Lane mapping

- hooks:selftest — runs whole tests/ dir; every file above loads here.
- hooks:parity — enforcement-parity.test.ts only (not a committed-md reader — OUT).
- test:csp-spine — csp-spine.test.ts (F: skillPin frontmatter).

## E. Files that would become EMPTY of committed-md assertions

PURE-P set (delete P asserts → no committed-md coupling left): research-voc-context, workflow-forbidden-phrases, retirement-signals, landing-writer-context, website-writer-context, extension-selection-flow, strategy-output-relocation, context7-connector, media-manifest-relocation, research-route, page-assembly-fidelity-carrier, orchestrator-wrapper, client-voice-spine.
Note: none become literally empty files — all keep fixture/unit asserts; "empty" = of committed-md assertions only.

## F. Notable OUT list (fixture-only readers verified)

docs-identity-proof, deliverable-notice, frontmatter-fence-closure, internal-gate-proof-resume, handoff-fit, manifest-enforcement, manual-gate-entry, phase-actor, phase-advance-replays, phase-close-obligations, log-facts, gate-route-binding, scratch-writer-isolation, scratch-writer-cleanup, handoff-input-contract, mockup-bundle, photo-intake-optimizer, promotion-recheck, session-lease-replay, user-phase-gate, validate-spec-path, shared-promotion, slot-dispatch, userprompt-deliverable-gate, spec-sandbox-paths, website-rewrite, family-artifact, image-slot-assignment, ensure-spec-exists, residue-gate-runner, residue-disposition-branches, driver-failure-mode, run-with-checkout-guard, run-with-root-state-guard, context-delivery, subagent-stop-completion, step-commit, motion-probe-judgment, voc-research-check, website-writer-voice, video-intake-optimizer, unit-outcome-spine, satellite-config-gate, refine-writer-sync-gate, recorder-proof-isolation, recording-driver-cleanup, step-commit-baseline, verify-bun-pin, verify-aliases, hook-runtime-overhead, hooks-selftest-hermeticity, test-satellite-network-paths.
