# Frozen-Token Exclusion Filter — verify-series-closeout

Built BEFORE any terminology edit (Phase 3b discipline). Any prose surface or token matched by this filter is untouchable by the consistency sweep. Sources are the seventeen leaves' recorded frozen maps plus live matcher surfaces confirmed on the tree at `1f49871e`.

## Sources — per-leaf frozen maps (as recorded by each leaf)

| Leaf | Source artifact | Filter contribution (summary) |
|------|----------------|-------------------------------|
| 01 | `01p-.../implementation/plan.md` ## Frozen Surfaces | emitted tokens (`checkpoint-gate`, `spawn-confirmation-required`, `BEGIN INJECTED LIBRARIES`, `[tamdoma][BLOCK][…]`, `EnforcementResult` JSON fields), rename-frozen exports, `hook-state` module path |
| 02 | `02p-.../implementation/artifacts/parity-ledger.md`, tokens.txt inventory | `HALT: MISSING_INPUT:`, `PARALLEL_EXECUTION_MANDATE_VIOLATION`, user control tokens, gate IDs, scanner error kinds, CLI usage strings, exit codes, all 9 userprompt control-token regexes, `SKILL_PREFIX_PATTERN`, `[BLOCK]`/`[WARN]`/`[NOTICE]` rule labels |
| 03 | `03p-.../implementation/parity-notes.md` | all test assertions/expected values/matcher substrings byte-frozen (1902 call sites); fixture corpora |
| 04 | `04p-.../implementation/plan.md` Frozen-Surface Inventory | stdout contracts (`contracts: ok`, `check-merge-recipe-coverage: self-test ok`, `[git-executor]` prefix, `PASS|FAIL <name>:` rows), `KNOWN_COVERAGE` 22-entry map, `REGISTRY_HEADER_LINE`, 18-element `expectedPhases`, `BLOCKLIST_PATTERNS` |
| 05 | `05p-.../implementation/freeze-artifacts/` a1–a5 | 128 export lines, 30 subroutine IDs, 44 template placeholders, scanner-matched strings (`scan-skill-shape.ts` 170 literals, `scan-section-shape-alignment.ts` 138, `SECTION_SHAPE_VOCABULARY` 13 roles), humanizer-contract INDEX sha-pinned blocks, `common-boilerplate.md` 11 anchors with 100+ inbound references |
| 06 | Lane-0 token list (recorded as execution scratch, not preserved in leaf folder — noted) | bootstrap halt tuple (12), teardown `HaltCode` union, 9 pbn `intent_id` values, `context_loading.mode` values, `context: fork`, `disable-model-invocation`, dispatch keys, `DONE`/`Log:` tokens |
| 07 | `07p-.../implementation/freeze-map.md` | cast section IDs, partial-render markers, 13+14 state vocabularies, cast HALT codes, version constants, `STATUS.html` paths, wireframe traceability halt codes, `## Sections`/`## Subroutines` heading regexes, `HARD_THRESHOLD = 500`, analytics `analytics-apply-output: ok` vocab, prose-is-contract spans (§8) |
| 08 | `08p-.../implementation/freeze-map.md` | `component-map-v1`/`composition-v1`/`template-composition-v1`/`navigation-spec-v1`/`handoff-v1`, halt codes, canonical component names, gate numbers 1–9, taxonomy slugs, Tailwind CDN pin, contracts.md positional markers, `execution_log_entry` YAML, `canonical-data-sources.md` row format (leaf-14-owned, verifier-asserted), kit emission templates (byte-frozen) |
| 09 | `09p-.../implementation/frozen-tokens.md` | `verification-gates.json` byte-frozen, entrypoint export forms, Tier-1 byte-exact stdout fixtures, ~60 Tier-2 diagnostic/HALT codes + `[PASS]`/`[FAIL]`/`[WARN]` verdicts + usage strings/exit codes, Tier-3 prose-cited contract sentences, check-22/23/25 ↔ kit lockstep |
| 10 | `10p-.../implementation/plan.md` freeze-map pattern set | 39 ERE patterns (halt codes, `_schema_version` literals, env var names, wrangler commands, GitHub API headers, retry constants, `setup_action` values, schema filenames) |
| 11 | `11p-.../implementation/ledger.md` Frozen Map | HALT prose lines, `RULE_SCHEMA_MISMATCH`, `_schema_version` values, `CONTENT_DEPTH_FLOORS`, `binds_to_pass`, `INSUFFICIENT_SITES`, `NETWORK_COMPARISON_FAILED`, heuristic-engine names, ALL FOUR verdict vocabularies (`pass|fail|needs-revision`, `PASS|FAIL|PARTIAL`, `pass|needs-work|critical-issues`, `block|fix-required|approve`) |
| 12 | `12p-.../implementation/evidence/frozen-surface-ledger.md` (9 sections) | humanizer rule tables + thresholds + 34 banned words + 24 chatbot phrases, weaver exports (`BODY_LINK_SENTINEL` et al.), 12 drip error codes + version regex, dual-frozen prompt templates (`# version: 1.0.0`), frontmatter key sets, fixture-asserted literals, 906-line templates.md whole-file, 64 section markers, `context_loading: mode: legacy_full` block, hash-pinned duplicate blocks ×32; terminology forks `Definition Nugget`/`Citation Nugget` and `Vector Space & Semantic Clustering`/`Semantic Embeddings` span frozen surfaces — EXCLUDED from sweep |
| 13 | `13p-.../implementation/freeze-map.md` | ~130-token Machine Token List (operator control tokens, gate names, handoff-v1 keys + INV_* codes, parallel-mandate tokens, 15 rule IDs, forbidden phrases, contracts-verify headings/columns, gate script names, three byte-frozen headings, `#spawn-lane-unavailable` anchor, `verification.md` path); coordinated-triple legs; fixtures/** and `.spec-template/**` |
| 14 | `14p-.../implementation/parity-notes.md` ledger | reference-index row grammar (audit-parsed), rename-frozen config-bound paths (reference-index/llm-context/framework-overview), `canonical-data-sources.md` verifier-parsed table, llm-context Issue Lifecycle Vocabulary section (byte-identical; whole file no-growth), `2147479553`/`__TRIGGER_REF_{index}__` must stay ABSENT from analytics-tracking.md, three literal paths must stay PRESENT in reference-index.md, spawn-lane parenthetical frozen at 4 docs sites + `framework-overview.md:243` coordinated-triple sentence |
| 15 | `15p-.../implementation/freeze-artifacts.md` (43 sha256 surfaces) | all schema skeletons, blueprint frontmatter (18 ordered satellite phases, `JSON.stringify`-compared), `package:scripts`, tsconfigs verbatim, satellite verifier needles (must-contain `foundation-init`, must-NOT-contain `pbn-init`/`network-init` anywhere incl. historical mentions; runbook needles; coordination-ask-registry table header must stay absent from `issues/**/*.md`), path-freeze list |
| 16 | `16p-.../implementation/evidence.md` | 26 `COMMAND_MAP` op names, config.yaml keys, env vars (`BROWSER_CORE_QUIET`, `CDP_PORT_FILE`, `CDP_HOST`, `BROWSER_CORE_RUNTIME_DIR`, `CHROME_PATH`, `SEO_SPIDER_SSH_*`), NDJSON `render.start`/`render.ok`, capability-block contract |
| 17 | `17s-.../implementation/plan.md` | lifecycle phase names, CLI verbs, state.yaml fields, locked consult-issue template blocks, forbidden-term lists, footer/label formats, fixture-matched merge-issue sentences, grounding trio byte-identity across five carrier skills, role-swap vocabulary in global mirrors (`AskUserQuestion`/`request_user_input`, Standard Review Sequence order, Claude/Codex role names) — mirrors untouchable except via sanctioned lanes |

## Live matcher surfaces (rg-confirmed on the tree)

- `.claude/hooks/tests/test-workflow-forbidden-phrases.ts` — forbidden-phrase literals over workflow prose
- `.claude/hooks/tests/test-normalize-agent-canonicalization.ts` — coordinated-triple: `normalize.ts` semantics + canonical spawn-lane prose + this test change only together
- `.claude/hooks/scripts/scan-skill-shape.ts`, `scan-section-shape-alignment.ts` — 170 + 138 literal matcher lines over skill/section prose
- `.claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js:30,118` — regex-asserts `canonical-data-sources.md` row format
- `.claude/workflow/scripts/contracts-verify.ts` — heading/column grammar over workflow contracts
- `.claude/workflow/scripts/check-merge-recipe-coverage.ts` — `KNOWN_COVERAGE` 22 token→regex map over BOTH mirrors' merge-issue SKILL.md
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts:216–218,373` — blueprint needles incl. must-NOT-contain tokens
- `.claude/skills/test-verify/scripts/verify-proper-noun-consistency-fixtures.ts` — proper-noun matcher
- `.claude/hooks/tests/scan-context-loading.ts`, `scan-mojibake.ts` — repo-wide scans (any new prose must not introduce mojibake or context-loading rows)
- `issues/.scripts/audit-reference-index-drift.ts` — reference-index row grammar parser
- `issues/.scripts/lifecycle.ts` self-test — asserts grounding doc paths exist

## Blanket exclusion classes (operative filter)

1. Any backticked path, command, schema key, enum value, HALT/error code, gate name, regex, placeholder token, version pin, or table header anywhere in framework prose.
2. All matcher-owned literals listed by the live surfaces above, and every string a leaf freeze-map pins (per-leaf rows).
3. `canonical-data-sources.md` table rows; all four verdict vocabularies (leaf 11); role-swap terms in global mirrors (leaf 17); the spawn-lane coordinated-triple parenthetical at its 27 sites (separate Phase 3c lane); the three grounding-doc paths; `llm-context.md` Issue Lifecycle Vocabulary section.
4. Frozen headings, anchors, section markers, kit/emission templates, fixture corpora, `.spec-template/**`, test expected-values.
5. Must-stay-ABSENT tokens (leaf 14 analytics pair; leaf 15 `pbn-init`/`network-init`; coordination-ask-registry header in `issues/**/*.md`) — the sweep must also not INTRODUCE these.

## Sweep consequence

Terminology one-liners may only touch free prose in non-frozen spans, must not add or remove any filter-matched token, and each edit is followed by the targeted tripwires (forbidden-phrases + normalize-canonicalization tests) with the full matrix re-run in Phase 4 as backstop.
