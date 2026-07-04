# Parity Notes — polish-framework-docs

Single parity artifact for the implementation pass. Carries the live inventory, the frozen-structure-and-token ledger, the 28-row shape classification, stale-fact verdicts, per-file parity sections, and deferred findings. Follows the sibling polish leaves' single-parity-artifact precedent.

## Baseline

- Worktree: `issues/worktrees/polish-framework-docs` (branch `worktree-polish-framework-docs`).
- `bun run framework:verify` at baseline: **green** (exit 0), run 2026-07-04 after `bun install` in the fresh worktree. No inherited red; no escalation needed.

## Live Inventory (measured at execution start)

Verification metadata only — never user-facing facts.

- `.claude/docs/` files: **29** (`wc -l .claude/docs/*.md`).
- Polish targets: **28** (`quality-standards.md` exempt per planning decision).
- `reference-index.md`: **511 lines**.
- `llm-context.md`: **169 lines**.

## Frozen-Structure-and-Token Ledger

Byte-frozen surfaces. Nothing listed here may change in this leaf.

### Named instances

1. **Drift-auditor row grammar** — `issues/.scripts/audit-reference-index-drift.ts` `parseReferenceIndexRows()` keeps lines whose trimmed form starts `| \``, splits on `|`, strips backticks from cell 0 as the row path. Frozen: every `reference-index.md` data row leads with `` | `<path>` ``, 3-column `| Path | Purpose | Related Docs |` header, `---` empty-cell sentinel, directory rows ending `/`.
2. **Rename-frozen config-bound paths** — `.claude/docs/reference-index.md`, `.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md` (`issues/config.yaml` grounding; `lifecycle.ts` self-test additionally asserts the index and llm-context paths as config defaults).
3. **`canonical-data-sources.md` verifier-parsed table structure** — the coherence fixture (`.claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js`) asserts the `county-grouped-cities` row documents the `default` and `<service-slug>` variants; table structure and projection/variant cells frozen.
4. **`llm-context.md` Issue Lifecycle Vocabulary section** — byte-identical; whole file: no growth, no shrink, minimal diff.

### Direct machine couplings (from consumer-side sweep)

- `.claude/hooks/tests/test-analytics-config-contracts.ts` scans `analytics-tracking.md`: the literals `2147479553` and `__TRIGGER_REF_{index}__` must stay **absent**.
- `.claude/hooks/tests/test-extension-selection-flow.ts` asserts `reference-index.md` contains the literal paths `.claude/skills/admin-select-extensions/`, `.claude/skills/_shared/subroutines/mapping/extension-selection.md`, `.claude/hooks/tests/test-extension-selection-flow.ts`.
- `issues/.scripts/lifecycle.ts` hard-codes `.claude/docs/reference-index.md` and `.claude/docs/llm-context.md` as config-default grounding identifiers.
- `.claude/hooks/validation/skill-naming.ts:204` embeds the literal pointer `See .claude/docs/naming-convention.md`.
- `.claude/hooks/infrastructure/default-browser-policy.ts:34` allowlists `.claude/docs/` (exclusion coupling; no assertion).

### Spawn-lane canonical wording (×4, aligned byte-for-byte, not reduced)

Canonical source `llm-context.md:164`; copies at `batched-delivery.md:7`, `framework-overview.md:241`, `framework-overview.md:431`. The frozen fragment is the parenthetical `` (`Agent` in current Claude Code, `Task` in legacy/framework-internal prose; normalized at PreToolUse to the framework `Task` enforcement lane via `.claude/hooks/infrastructure/enforcement/normalize.ts`) `` — verified byte-identical at all four sites at baseline; must remain so. `framework-overview.md:243` ("coordinated triple" sentence naming `normalize.ts` + `orchestrator.md`/`llm-context.md` + `test-normalize-agent-canonicalization.ts`) is also frozen.

### Category sweeps (frozen per file)

All backticked file paths, commands (`bun run …`, slash commands, `git`/`cp` invocations), schema keys and enum values, HALT/violation codes, gate names, regexes, placeholder tokens, version pins, and table headers across the 28 targets, as inventoried by the frozen-surface sweep. High-density files: `browser-pack-authoring.md` (manifest keys, op enum, banned DSL keys, regexes), `validation.md` (gate types, HALT codes, handoff keys), `secret-env-operator-setup.md` (binding shapes, env-name fields), `analytics-tracking.md` (goal_type enum values, GA4 event names, output filenames, env keys), `input-manifests.md` (schema keys, type list), `extensions.md` (phase-field inventory, activation modes), `troubleshooting.md` (state-machine transition table), `concepts.md` (identifiers), `workspace-impeccable-exceptions.md` (waiver table header `| rule_id | artifact | selector_or_location | justification |`).

## Shape Classification (28 rows)

| file | shape |
|---|---|
| analytics-tracking.md | mixed (teaching + reference) |
| architecture.md | reference |
| batched-delivery.md | mixed (how-to + reference) |
| browser-default.md | reference |
| browser-pack-authoring.md | mixed (how-to + reference) |
| browser-pack-candidates.md | reference |
| browser-pack-interception.md | reference |
| browser-pack-review.md | reference |
| browser-packs.md | mixed (teaching + reference) |
| browser-project-overlays.md | reference |
| canonical-data-sources.md | reference |
| commands.md | reference |
| concepts.md | reference |
| creating-components.md | how-to |
| extensions.md | reference |
| framework-overview.md | teaching |
| getting-started.md | how-to |
| input-manifests.md | mixed (reference + how-to) |
| llm-context.md | reference |
| naming-convention.md | reference |
| phase-lifecycle.md | reference |
| reference-index.md | reference (machine surface) |
| secret-env-operator-setup.md | mixed (how-to + reference) |
| semantic-routing.md | reference |
| system-diagrams.md | reference |
| troubleshooting.md | mixed (how-to + reference) |
| validation.md | reference |
| workspace-impeccable-exceptions.md | reference |

Seven mixed-shape docs flagged: analytics-tracking, batched-delivery, browser-pack-authoring, browser-packs, input-manifests, secret-env-operator-setup, troubleshooting.

## Stale-Fact Verdicts (read-only lane, evidence recorded before any edit)

1. **`analytics-tracking.md` goal count — DOC-STALE.** Live source `.claude/skills/arch-create-analytics-config/kit/goals-schema.yaml` `goal_type` enum: 9 lead-gen/engagement + 13 e-commerce = **22 built-in** plus separate `custom` escape hatch. Doc's own subsection counts (9 + 13) and line 405 ("22 built-in goal types") already match. Stale sites: line 248 (`## The 23 Goal Types`), line 250 ("supports 23 built-in goal types"), line 969 ("Supports 23 built-in goals"). Fix: 23 → 22 at those three sites.
2. **`framework-overview.md` "SvelteKit apps" — DOC-STALE.** Only build skill is `dev-build-astro`; `package.json` has zero SvelteKit references; `naming-convention.md:84` uses `dev-sveltekit-development` only as an *incorrect-name* example. Stale site: skill-category ASCII table lines 262–263 (`dev-` row: "Astro sites, SvelteKit apps"). Fix: drop "SvelteKit apps".
3. **`naming-convention.md` `intel` prefix — PREMISE UNFOUNDED.** The doc's prefix table (lines 21–31) lists exactly `admin, arch, cast, design, dev, improve, meta, test, write`; grep for "intel" in the doc: no matches. No fix. Related live oddity deferred: `principles-intel.md` describes hypothetical "intel-* skills" with no corresponding directories (outside docs scope). Second observation: `improve` is documented as a prefix but has zero live skill directories — recorded as a deferred finding, not corrected (contract question, not polish).
4. **`creating-components.md` H1 — CONFIRMED DIVERGENT.** H1 line 1 is `# Creating New Skills`; filename and index Purpose ("adding or extending framework components", `reference-index.md:292`) and the `naming-convention.md:191` link label all say "components". Safe subset per planning: align H1 to the filename (`# Creating Components`); rename toward "skills" escalated as an operator option.

Pre-excluded: batched-delivery token figures (leaf 13).

## Per-File Parity Sections

Appended per changed file during shape batches. A changed file without a section here is a defect.

### Batch R (reference) — changed files

#### browser-pack-candidates.md

- Changed: removed expiring word "now" in intro prose (line 3).
- Preserved: pack ids, op sequences, input names, subroutine-promotion table and literal paths — byte-identical.
- Parity: one temporal adverb deleted from free prose; no machine-matched string, fact, or contract changed.

#### browser-pack-interception.md

- Changed: removed expiring words "now" (line 37) and "new" (line 53) in free prose.
- Preserved: network_mutation, mutation_modes, scope keys, reserved ops, CDP names, `status: candidate` — byte-identical.
- Parity: time-relative qualifiers removed; contract-only semantics verbatim.

#### naming-convention.md

- Changed: removed one byte-identical duplicated example bullet `` `write-draft-landing-copy` `` (was listed twice consecutively, old lines 79–80).
- Preserved: prefix table, controlled-verb table, abbreviation list, pattern strings, registry command, counter-example names, filename (hook pointer intact).
- Parity: exact-duplicate line removed with one copy remaining; no name, rule, or example set changes (verbatim-duplication evidence per Part III rule 4).

#### semantic-routing.md

- Changed: line 7 "There is no" opener merged into preceding sentence; retirement history NOT trimmed (deletion test not provable).
- Preserved: all commands, identifiers, table content, headings.
- Parity: identical facts restated; every identifier and negative claim survives in meaning.

#### validation.md

- Changed: three expiring/changelog words in free prose (lines 50, 54, 65: "no new … were introduced" → active "introduce no new…", dropped "still", dropped "now").
- Preserved: gate-type table, all HALT/violation codes, handoff keys, script names, table cells — byte-identical.
- Parity: temporal comparatives removed and one passive restated; no code, key, threshold, or enforcement statement changed.

Unchanged in Batch R (already conformant): architecture.md, browser-default.md, browser-pack-review.md, browser-project-overlays.md, canonical-data-sources.md (near-zero-diff mandate honored — zero diff), commands.md, concepts.md, extensions.md, phase-lifecycle.md, system-diagrams.md, workspace-impeccable-exceptions.md.

### Batch H (how-to + mixed) — changed files

#### creating-components.md

- Changed: H1 `# Creating New Skills` → `# Creating Components` (verified fact correction; rename escalated separately); merged two redundant Step 4 sentences about the `description:` field; `etc.` in the verb-first quick rule → "for example …"; removed verbatim-duplicated `arch-create-wireframe` example bullet.
- Preserved: template copy command, registry manifest command, all SKILL.md frontmatter keys, `<!-- METADATA -->`, supported-types list, validation-requirements table; body "skills" language untouched.
- Shape: steps open with imperative verbs; a restating digression inside Step 4 collapsed into the step's lead sentence.
- Parity: only free prose changed; removed bullet was an exact duplicate; merged sentences preserve both facts; every command/key/delimiter byte-identical.

#### getting-started.md

- Changed: removed expiring "current" (line 3) and "now" (line 43); prerequisite reworded to a parenthetical qualifier "(for browser automation)"; added missing blank line before `## Install` (MD022 defect).
- Preserved: all commands, version pins `Bun 1.3.4+` / `Node.js 18+`, Common-Commands table, `.spec/` tree block.
- Shape: setup sequence unchanged; condition stated before/with the instruction.
- Parity: word-level prose edits plus one rendering-only blank line; no command, pin, path, or table character differs.

#### browser-pack-authoring.md

- Changed: removed expiring "current" (line 65); removed positional "above" + expiring "new" in canonical-op-reference intro (lines 188–189); "shown below" → "follows" (~line 498).
- Preserved: all three regexes, manifest keys, status enum, full 26-op enum and its count, banned DSL keys, binding shapes, `min_items: 1`, op `with:` param names, all YAML fences.
- Shape: mixed shape intact — reference sections describe, workflow steps unchanged.
- Parity: no schema token, enum value, fence, or numeric constraint changed; removed time/position words have their referents stated explicitly in the same sentences.

#### input-manifests.md

- Changed: "you can optionally specify" → "optionally specify" (line 91); "(path security, enum values, etc.)" → "(such as path security and enum values)" (line 248).
- Preserved: validate-handoff-schema.ts, manifest CLI command, all schema keys, type list, path-security examples, presence-semantics list, table headers.
- Shape: mixed shape unchanged; edits are inside explanatory prose only.
- Parity: opener removal and `etc.` replacement keeping the list open ("such as"); no closed-set implication added.

#### troubleshooting.md

- Changed: removed doubled `---` separator (lines 96–97, hygiene defect); "get latest framework updates" → "get framework updates" (line 82); "Currently designed for Claude Code" → "Designed for Claude Code" (line 180).
- Preserved: all commands, placeholder tokens, `.hook-state.json` paths, full state-machine transition table, `halted_task:`, state-machine path, `parallelizable: true`.
- Shape: issue→cause→fix entries unchanged.
- Parity: visual duplicate rule removed; two expiring qualifiers dropped stating identical facts; every machine-matched token byte-identical.

Unchanged in Batch H (already conformant): batched-delivery.md (spawn-lane parenthetical, BATCH_* signals, all token/threshold numbers confirmed byte-identical), secret-env-operator-setup.md.

### Batch T (teaching + mixed) — changed files

#### framework-overview.md

- Changed: lines 262–263 skill-category ASCII table — `dev-` row examples collapsed from "Astro sites, / SvelteKit apps" to "Astro sites"; padding adjusted so the box alignment stays exact (verified fact correction; live evidence in the Stale-Fact Verdicts section). No other edits.
- Preserved: both canonical spawn-lane sentences (~241, ~431) and the coordinated-triple sentence (~243) byte-identical; all commands, contract identifiers, other ASCII diagrams; filename (rename-frozen).
- Voice: fact fix only — teaching register, analogies, and diagrams untouched.
- Parity: one example cell in an illustrative diagram aligned with the sole live build target; no machine-parsed string affected.

#### analytics-tracking.md

- Changed: 23 → 22 at lines 248 (heading), 250, and 969 (line 405 already correct; 9/13 subsection counts untouched); line 971 `etc.`-based platform phrasing replaced with the enumerated list from the doc's own E-commerce Platform Support section.
- Preserved: forbidden literals `2147479553` / `__TRIGGER_REF_{index}__` remain absent (grep = 0); all output filenames, goal_type enum values, GA4 event names, env keys, integration path, `__TRIGGER_REF__all_pages__`, every table/fence/diagram byte-identical.
- Voice: before — "**Platform-aware** - Generates Shopify, WooCommerce, etc. specific code"; after — "**Platform-aware** - Generates platform-specific code for Shopify, WooCommerce, Magento, BigCommerce, and custom platforms".
- Parity: number corrections align stale prose with the live 22-entry registry; platform list restates the doc's own support section; no parsed surface changed.

#### browser-packs.md

- Changed: expiring words removed at lines 96 ("now") and 119 ("current").
- Preserved: `browser_packs:`, verify/install commands, id regex, `status:` enum + defaults, warnings, install paths, `outputs[].format` — byte-identical.
- Voice: before — "Browser automation now uses a four-stage confidence ladder:"; after — "Browser automation uses a four-stage confidence ladder:".
- Parity: single time-anchoring words deleted from free prose; every validator-relied surface character-identical.

Cross-batch checks after Batch T: spawn-lane parenthetical is ONE unique string across all `.claude/docs/` occurrences (`grep -oh | sort -u | wc -l` = 1); analytics forbidden literals absent.

### Step 4 — index pass (reference-index.md)

- Changed: 18 Purpose cells trimmed to 1–3 sentences (every trim carries relocation evidence — the removed detail verified present in the row's target file; the one unevidenced detail found, the 24h-cache TTL on the `dev-cf-domain-purchase` row, was KEPT); 8 near-empty Purpose cells expanded to one honest sentence written from the target file's actual content (`patterns.md`, `spec.md`, four schema rows, `agents/README.md`, root `README.md`).
- Preserved: path-cell sequence sha256 identical before/after (independently re-diffed by orchestrator: PATHS-IDENTICAL); row count 429 unchanged; file line count 511 unchanged; headers, separators, section headings, `---` sentinels, and ALL Related Docs cells untouched; the three hook-asserted literal paths present.
- Link check (report-only): all 429 Path cells resolve (three are intentional glob/placeholder patterns); two unresolved path-like Related Docs entries recorded as deferred findings (`.claude/shared/design-systems/` — created at bootstrap runtime; `libraries/humanizer-seo-reconciliation.md` — written skill-relative on the `write-content` row). Pre-existing literal `|` inside Purpose cells at rows 117–119 left untouched.
- Parity: only Purpose-cell free prose changed; the drift auditor parses path cells and row grammar, both byte-identical; `bun run docs:audit-drift` green immediately after (self-test ok, exit 0).

### Step 5 — llm-context.md (minimal)

- Changed: two `etc.` defects replaced with open-set "such as" phrasing (line 9 Root folders; line 149 partition folders). Nothing else; line 45's "latest framework updates" deliberately left ("latest updates" is durable semantics for an update command and matches the row wording in `reference-index.md`).
- Preserved: line count exactly 169 (no growth, no shrink); Issue Lifecycle Vocabulary section byte-identical (diff hunks touch only lines 9 and 149); spawn-lane sentence at line 164 byte-identical; Skill Inventory untouched (trim remains an operator option, see Deferred Findings); prefix list, HALT codes, state paths, slash commands untouched.
- Parity: two same-line open-set rephrasings inside free prose; both lists were already explicitly non-exhaustive ("created as needed"), so no closed-set meaning was introduced; no machine-matched string changed.

## Deferred Findings

- `reference-index.md` Agents-section skeleton (planning carry-forward).
- `creating-components.md` rename toward "skills" (filename + index label + link text) — operator option; requires rename approval.
- `llm-context.md` Skill Inventory trim — operator option only.
- Spawn-lane fourfold duplication reduction → leaf 18.
- Batched-delivery token-figure corrections → leaf 13.
- `principles-intel.md` describes "intel-* skills" — a prefix with no skill directories and absent from `naming-convention.md`'s table (live surface outside `.claude/docs/`).
- `improve` prefix documented in `naming-convention.md` and CLAUDE.md but has zero live skill directories.
- `lifecycle.ts` config-default emits `.claude/docs/project-overview.md` in grounding docs, but no such file exists among the 29 (live-code observation; out of docs scope).
- `.claude/skills/arch-create-analytics-config/SKILL.md:147` still says "23 goal types" against the live 22-entry enum — the sibling stale site of the analytics-tracking.md correction, outside `.claude/docs/` scope (QA finding).
- Two unresolved path-like Related Docs entries in `reference-index.md` (report-only, left as-is): `.claude/shared/design-systems/` (created at bootstrap runtime) and `libraries/humanizer-seo-reconciliation.md` (skill-relative on the `write-content` row).

## QA Review (mandatory pass)

Verdict: PASS-WITH-NOTES. The reviewer re-derived the reference-index path-cell AND Related-Docs-cell sequences against HEAD (byte-identical), confirmed the 26 changed rows touch Purpose cells only, verified box alignment in framework-overview (all box lines 67 chars), re-verified the 22-goal enum against `goals-schema.yaml`, spot-checked 3 index expansions and 3 trims for truthfulness/relocation, confirmed zero diff on `canonical-data-sources.md`, `llm-context.md` at exactly 2 changed lines / 169 lines, sibling-leaf parity-notes precedent (4 leaves), and no stale references to the old `Creating New Skills` H1. All 10 regression-checklist items checked off in `plan.md` with evidence. Notes: (1) sibling stale "23" in `arch-create-analytics-config/SKILL.md` recorded above as deferred; (2) `context-loading-coverage.md` showed a content-empty CRLF working-copy artifact (restored, not committed); (3) precision note — the trimmed `test-audit-backlink-portfolio` index row also carried embedded literal `|` inside its Purpose cell that the trim removed; drift auditor reads only cell 0 and the Related Docs cell survived byte-identically; (4) `browser-pack-authoring.md:189` positional→categorical reference shift verified accurate against the 26-op enum.

## Gate Log

- Baseline `framework:verify`: green (2026-07-04).
- After Batch R (reference): `framework:verify` green (exit 0).
- After Batch H (how-to + mixed): `framework:verify` green (exit 0).
- After Batch T (teaching + mixed): `framework:verify` green (exit 0).
- After index pass: `docs:audit-drift` green (self-test ok, exit 0); path-cell sequence byte-identical (independent diff).
- Closeout: full `framework:verify` green (exit 0). Frozen-ledger diff empty: spawn-lane parenthetical one unique string repo-docs-wide; analytics forbidden literals absent; config-bound filenames present; `llm-context.md` 169 lines with vocabulary section byte-identical; `reference-index.md` 511 lines / 429 rows with path cells byte-identical. Changed-file count 15; parity sections 15 — every changed file covered.
