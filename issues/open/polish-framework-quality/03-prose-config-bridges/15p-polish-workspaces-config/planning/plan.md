# Planning Brief

Parent seed: `issues/open/polish-framework-quality.md`
Series: `issues/open/polish-framework-quality/`
Phase: `03-prose-config-bridges`
Issue root: `issues/open/polish-framework-quality/03-prose-config-bridges/15p-polish-workspaces-config/`

## User Intent Snapshot

Polish workspaces, schemas, shared assets, small strays, and root files (~14k lines).

- Requested change: bring `.claude/workspaces/`, `.claude/schemas/`, `.claude/shared/`, the small stray folders (`.claude/{agents,browser-packs,extensions,guides,scripts}`, `.claude/README.md`), and root files (`CLAUDE.md`, `README.md`, `package.json` scripts, tsconfig files) up to quality-standards with behavior preserved.
- Outcome sought: identical schema validation, blueprint phase behavior, and script wiring with cleaner text.
- Why this matters now: these are the framework's configuration and playbook surfaces; they accumulated without a shared quality pass.
- Constraints and exclusions: seed Operator-Locked Decisions bind; every schema key/value/enum/default frozen; blueprint phase names and skill refs frozen.
- Decision trigger: operator grill rounds locked all forks; schema-description fork settled in the Phase-03 round (2026-07-01).

## Observed Symptom

Blueprints, schema descriptions, and stray configs accumulated without a shared quality pass.

Concretely: `.claude/workspaces/` (75 files across 7 packages — 29 md files at 7,966 lines dominated by three ~1,350-line blueprints; 12 code files incl. satellite-network scripts and data-led `.mjs` drafts; 14 workspace JSON schemas incl. `pbn-network-config` at 1,818 lines), 14 `.claude/schemas/*.yaml` (1,463 lines), `.claude/shared/` (34 files / 8,230 lines, mostly deliverable-shaping JSON catalogs), ~750 lines of strays, and root files including the 68-entry `hooks:selftest` chain in package.json.

## Expected Behavior

Identical schema validation, blueprint phase behavior, and script wiring with cleaner text.

Observable end state: schema-consuming hook tests unchanged; blueprint walks resolve identical phases/skills/checkpoints; every package script still runs; root CLAUDE.md drives identical session behavior.

## Scope Of The Leaf

.claude/workspaces/**, .claude/schemas/**, .claude/shared/**, .claude/{agents,browser-packs,extensions,guides,scripts}/**, .claude/README.md, root CLAUDE.md, README.md, package.json scripts, tsconfig files.

Explicitly out of this leaf's surface: `.claude/docs/**` — leaf 14 (`polish-framework-docs`) owns that tree, including `llm-context.md`. This leaf's root-context caution applies only to root `CLAUDE.md`, `README.md`, and `.claude/README.md`. (Both consultants converged on this strike; editing `llm-context.md` here would break the `p`-marker `files_disjoint` claim.)

## Non-Goals

- No schema structural edits (keys, types, enums, defaults, constraints all frozen); only description strings and comments polish.
- No blueprint phase renames, skill re-bindings, or checkpoint changes; narratives only.
- No package script renames (other leaves and docs reference them); formatting/ordering of the scripts block only if provably inert.
- No design-token or asset-content changes in `.claude/shared/` (deliverable-shaping data); prose/docs around them only.
- No workspaces file renames or moves: Decision 8's general `git mv` allowance is suspended for this leaf's machine-consumed files — workspace schema and config paths are load-bearing from skills, tests, and sibling leaves (see Findings). The path-freeze list is the enforcement artifact.
- No tsconfig value changes; no `.claude/docs/**` edits; no `hooks:selftest`/`framework:verify` topology changes.

## Deliverables

- Polished blueprint narratives, schema descriptions (high-traffic, hash-cleared fields only), stray docs, and root files with parity notes; two gated code-polish items (data-led `.mjs` dedup, orchestrator-wrapper read caching) executed or aborted per their decision gates; deferred findings; escalations filed (tsconfig tension, selftest runner sketch, `test-preview-server.ts` deletion); index-row updates where purposes changed.

## Inputs Reviewed

Parent seed, quality-standards, reference-index Schemas/Guides/Agents sections, framework-overview workspace/blueprint model, llm-context creation rules; both consultant positions plus both rebuttal addendums plus one operator-invoked deeper-debate round (Claude second-round response and Codex rebuttal-of-rebuttal); live verification of `orchestrator-wrapper.ts` and the `phase-input-map.json` consumer set during synthesis.

## Findings

- Blueprint frontmatter (`phases` arrays) is machine-walked — all values frozen; a workflow test asserts 18 expectedPhases via order-sensitive `JSON.stringify`; body narratives and diagrams are the polish surface (teaching-adjacent register). Before restructuring narrative sections, verify what the walker keys on (frontmatter only vs. body headings).
- Schema `description` fields may surface in validation errors — meaning-preserving rewrites only (operator-locked). Measured coverage is near-zero (`pbn-network-config.schema.json` 5 of ~156 candidate sites; `ledger.schema.json` 0 of 84; the rest 0), so the sanctioned lane is mostly authoring new annotation bytes into machine-read files, which activates the hash-verdict and coverage-bound preconditions in the Decision section.
- **Path-freeze list (rename-frozen workspaces files with external consumers):** `pbn-network-config.schema.json` path-literal in at least four skill files plus blueprint PCC-SAT contracts; `ledger.schema.json` ES-imported by `dev-cf-pages-deploy`'s `ledger.ts:2`, its test, and `test-satellite-network-blueprint.ts:163`; `page-inventory`/`site-domains` schemas path-literal in `write-pbn-drip-cadence`'s `validate-schemas.ts:15`; `voice-seed` in `write-pbn-content`'s quickref; `phase-input-map.json` runtime-read at `orchestrator-wrapper.ts:53`. Implementation completes this list by grepping consumers, not from memory.
- `phase-input-map.json` has exactly one code consumer (`orchestrator-wrapper.ts:53`) and no writer anywhere in the tree — it is static read-only config; the rerun-on-changed-seeds behavior the satellite gate exercises comes from `evaluatePhaseInputs` hashing the input files, not from re-reading the map (verified live during synthesis).
- The three data-led `.mjs` drafts (`press-release-draft` 487, `journalist-pitch-draft` 593, `research-article-draft` 663 lines) share an identical import block, frontmatter parsing, and `usage()` with no shared module — the leaf's largest measured Part I violation, fully in-package with three package tests as instrument. Those tests are indexed but NOT wired into `package.json` or `framework:verify`; the plan must name their direct run commands.
- The three blueprints share a near-verbatim `## Architecture` block and `## Verification Strategy`; blueprints are read standalone, so the merged direction is normalize the three blocks byte-identical, keep all three, record the rejected dedup.
- Package script names are frozen facts (`framework:verify` cited 10+ places; `hooks:typecheck`/`hooks:verify` in root `CLAUDE.md:28`). The 68-entry `&&`-joined `hooks:selftest` chain is order-bearing and failure-semantics-bearing; runner-script cleanup is a deferred finding with sketch, not this leaf's work.
- Root `CLAUDE.md` is already lean (31 lines); polish there is near-nil by design.
- `pbn-ledger.ts:53` writes live operator state under `.spec/` — polish format only, never touch write semantics; re-run the satellite workflow test after any edit there.
- `test-preview-server.ts` (`.claude/scripts/`) is wired nowhere (no package script, hook, or doc reference); its sibling `preview-server.ts` IS referenced — keep and polish the sibling, propose deletion of the orphan at plan approval on the zero-reference evidence.
- `browser-override.schema.yaml:3` says "issue" where it means "schema" — one-word fact fix in Decision 16's obviously-safe class.
- Section-catalogs lack the `version.json` their sibling asset folders carry — recorded as a consistency finding, not fixed (adding one could affect folder-enumerating consumers).

## Judge Synthesis

Both consultants agreed on the spine: frozen maps before edits, risk-separated lanes (prose / description / code / shared-data / root-config), root files last, selftest chain deferred, targeted tests plus full gate. Over the rebuttal rounds three of the four contested items converged: the `llm-context.md` scope strike (Codex accepted), the description-lane preconditions (both landed on high-traffic + hash-cleared + coverage bound), and the data-led dedup's mechanism (both landed on a test-backed in-plan gate — Claude called it a "named decision gate resolved in-plan," Codex called it "eligible, not automatic" with byte/parity requirements; these are the same position).

The one fork surviving to synthesis was the `orchestrator-wrapper.ts` read-caching change: Claude kept it in the main plan citing the brief's own tripwire note naming it as planned; Codex wanted it deferred because existing tests exercise rerun-on-input-content, not the map file's read-lifetime semantics. The synthesis verification resolved this on evidence: the map has one reader and zero writers in the tree, so "same-process map edits" has no live producer, and the satellite gate's rerun behavior hashes input files independently of map re-reads. The change stays in the main plan behind the same decision-gate mechanism as the dedup, with Codex's requirement adopted: the plan explicitly records the contract decision that `phase-input-map.json` is static within a process run, and both named tests must pass unmodified.

Codex's checklist discipline (pre-edit file classification, parity notes per file family, targeted-test naming) and Claude's freeze artifacts (path-freeze list with consumers, per-schema hash verdicts) are both adopted in full.

## Recommended Direction

Schema structure frozen, description text polishable; blueprint phase names frozen, narratives polishable; two well-instrumented code fixes gated in-plan, everything else code-frozen or escalated.

Per surface: Part II register for blueprint narratives and stray docs; description-only pass over schemas bounded to high-traffic hash-cleared fields; Part I over workspace code files with the two gated items; `.claude/shared/` gets the lightest touch in the series (folder-level READMEs/version notes only); root files last with maximal caution and minimal diffs.

## Decision

1. **Lanes and order.** Workstream B runs stray docs and guides → blueprint narratives (phase tables and skill refs untouched; shared blocks normalized byte-identical across the three blueprints; walker-keying verified before any section restructure) → schema descriptions → root files last, minimal (root `CLAUDE.md` near-nil, README clarity, package.json untouched except the deferred-finding entry).
2. **Description lane preconditions (settled, both consultants).** Before any description bytes are added: per-schema hash/snapshot-sensitivity verdict (`ledger.schema.json` is module-imported and workflow-tested — guilty until proven innocent); coverage bounded to high-traffic fields that surface in validation errors agents actually see, not blanket enrichment; meaning-preserving per the Phase-03 ruling.
3. **Decision Gate C1 — data-led `.mjs` dedup (in-plan, resolved during implementation).** Extract the shared import/frontmatter/usage logic into a package-local module inside `data-led-pr-campaign/`. Proceed only if: all shared helpers stay package-local; the three package tests (`tests/press-release-scripts.test.mjs`, `tests/journalist-pitch-scripts.test.mjs`, `tests/research-article-scripts.test.mjs` — run directly; they are not in `framework:verify`) pass unmodified; draft CLI outputs are byte-identical. Abort to a deferred finding otherwise.
4. **Decision Gate C2 — orchestrator-wrapper read caching (in-plan, resolved during implementation).** Hoist `loadPhaseInputMap()` to a lazy module cache. Contract decision recorded here: `phase-input-map.json` is static within a process run (it has no writer in the tree). Proceed only if `test:satellite-network-blueprint` and `test-satellite-network-orchestrator-wrapper.ts` pass unmodified. Abort to a deferred finding otherwise.
5. **Escalations (filed, not executed).** Tsconfig strictness tension → operator, default no change. Selftest-chain runner → deferred finding with a `scripts/run-selftests.ts` manifest sketch, noting the chain's fail-fast ordering must be reproduced exactly. `test-preview-server.ts` deletion → proposed at plan approval on zero-reference evidence.
6. **Freeze artifacts.** Workstream A produces the frozen maps (schema structures, blueprint phase tables, package script names, tsconfig values, satellite verifier needles) plus the two artifacts unique to this leaf: the completed path-freeze list with named consumers, and per-schema hash-sensitivity verdicts.

All forks are resolved; no user choice remains. The phase awaits operator approval to advance to implementation planning.

## Dependencies

- Leaf 14 (`polish-framework-docs`) owns `.claude/docs/**`; this leaf must not touch it (parallelization boundary).
- Leaf 04's satellite tripwires bind (see Cross-Leaf Tripwire Notes); leaves 06/10/11 import workspace schema paths — the path-freeze list protects them.

## Detailed Checklist

Workstream A — inventory and freeze:
- [ ] Enumerate surfaces; classify every touched file as prose-only / description-only / code-polish / shared-data / root-config before editing.
- [ ] Build frozen maps: schema structures, blueprint phase tables (18 entries, order-sensitive), package script names, tsconfig values, satellite verifier needles (`foundation-init` present; `pbn-init`/`network-init` absent).
- [ ] Build the path-freeze list: grep every workspaces file for external consumers (skills, tests, workflow scripts); record consumer paths per file.
- [ ] Record per-schema hash/snapshot-sensitivity verdicts for every schema slated for description enrichment; check canonical-hash tests and `test-satellite-network-blueprint.ts:163`.
- [ ] Baseline: full gate suite green (schemas and blueprints ride `hooks:selftest`).

Workstream B — prose and description polish (in order):
- [ ] Stray docs and guides to Part II; `browser-override.schema.yaml:3` one-word fix flagged inline.
- [ ] Blueprint narratives to Part II teaching-adjacent register; phase tables/skill refs byte-untouched; verify walker keying before restructuring sections; normalize the shared `## Architecture` and `## Verification Strategy` blocks byte-identical across all three blueprints; record the rejected cross-reference dedup.
- [ ] Schema descriptions: high-traffic, hash-cleared fields only; meaning-preserving; parity note per schema.
- [ ] `.claude/shared/`: folder-level READMEs/version notes only; record the section-catalog `version.json` gap as a finding, do not fix.
- [ ] Root files last: root `CLAUDE.md` near-nil, `README.md`/`.claude/README.md` clarity pass with facts frozen; package.json scripts untouched.

Workstream C — gated code polish:
- [ ] Gate C1: data-led shared-module dedup per Decision 3; three package tests run directly and green unmodified; byte-identical CLI outputs; abort path recorded if gate fails.
- [ ] Gate C2: orchestrator-wrapper lazy map cache per Decision 4; satellite blueprint verifier and orchestrator-wrapper test green unmodified; abort path recorded if gate fails.
- [ ] `pbn-ledger.ts`/`origin.ts`: format-only, narrowest diffs; satellite workflow test re-run after any edit; write semantics untouched.
- [ ] Exported shapes byte-frozen across all workspace code files.

Workstream D — verification and preservation:
- [ ] Targeted tests during work: `test:satellite-network-blueprint` after satellite surfaces; `test-workspace-pathing-migration.ts` and `test-blueprint-extension-points.ts` after workspace manifests or blueprint extension prose; typecheck after TypeScript edits.
- [ ] Full gate suite green at closeout (`framework:verify`), or the exact failing command and blocker documented.
- [ ] Frozen-map grep-diffs empty, including path-freeze and script names; schema structural diff empty; blueprint phase-table diff empty.
- [ ] Parity notes per changed file family; deferred findings recorded (selftest runner sketch, section-catalog version.json gap, live-state surface note, any aborted gates); escalations filed (tsconfig tension, `test-preview-server.ts` deletion).
- [ ] Index rows updated only where purposes changed.

## Acceptance Criteria

All gates green; schema-consuming tests unchanged; parity note per changed file.

Checkable: gate suite exits 0; schema structural diff empty; blueprint phase-table diff empty; package script name diff empty; path-freeze list complete with consumers and no renames performed; both decision gates either satisfied with their named tests green unmodified or aborted with a recorded deferred finding; no edits under `.claude/docs/**`.

## Constraints And Exclusions

Every schema key/value/enum/default frozen; blueprint phase names and skill refs frozen; workspaces file paths rename-frozen per the path-freeze list; `.claude/docs/**` excluded (leaf 14's surface).

Binding operator-locked decisions: 1, 2, 4, 5, 7, 8 (git-mv allowance suspended for path-frozen files), 9, 13, 16, 20; plus the Phase-03 schema-description ruling (see seed).

## Done Means

Configuration and playbook surfaces conform or carry justifications, all gates are green, every machine-read value is byte-identical, and the two code gates are resolved (executed clean or aborted to deferred findings).

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/quality-standards.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/llm-context.md`
- `package.json`
- `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts`
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- `quality-standards.md` Part I mandates `noUncheckedIndexedAccess` and `verbatimModuleSyntax`; live tsconfigs omit both and `tsconfig.tests.json:4` sets `strict: false, noImplicitAny: false`. Recorded as the series' clearest standard-vs-config tension; routed to operator as an escalation; default no change in this leaf.
- Consultant drafts initially treated `.claude/docs/llm-context.md` as this leaf's root-context surface; resolved against the series structure — leaf 14 owns `.claude/docs/**`, and this leaf's scope lists no docs path. Struck from this leaf's editable surface.

## Cross-Leaf Tripwire Notes (from leaf 04, polish-workflow-scripts)

Leaf 04 polished `.claude/workflow/scripts/test-satellite-network-blueprint.ts`; these live couplings now bind this leaf's surfaces:

- The script machine-walks `.claude/workspaces/seo/blueprints/satellite-network.md` frontmatter: an 18-element `expectedPhases` array is compared via order-sensitive `JSON.stringify` after field-order normalization. Any change to phase names, skills, checkpoint/actor/scope/parallelizable/parallel-with values — or their count — fails `test:satellite-network-blueprint`.
- The script asserts the satellite-network blueprint body contains `foundation-init` and does NOT contain the strings `pbn-init` or `network-init` anywhere; narrative polish that introduces either string (even as a historical mention) fails the gate.
- The script imports and behavior-tests `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` (`StatusDebouncer` flush thresholds 2999/3000/30100; `decideAndRecordPhaseRun` idempotency incl. rerun-on-input-change) and `pbn-ledger.ts` (`appendPhaseLog`). Run `test:satellite-network-blueprint` after any edit to those files — including the planned `phase-input-map.json` read-caching change (now Decision Gate C2), whose rerun-on-changed-seeds behavior this gate exercises directly.
- The script also asserts `.claude/commands` does not exist and `.claude/workspaces/seo/satellite-network/coordination-ask-registry.json` does not exist (parallel-artifact absence).

## Addendum Log

- Materialized from `issues/open/polish-framework-quality.md`; grill rounds 1–4 plus the Phase-03 round bound this brief (2026-07-01).
- Cross-leaf tripwire notes delivered by leaf 04 implementation (2026-07-02).
- Planning synthesis: both independent positions, both rebuttals, and one operator-invoked deeper-debate round merged; llm-context.md struck from scope; path-freeze and hash-verdict artifacts added; two code items gated in-plan (C1 dedup, C2 read caching, the latter resolved on live no-writer evidence); escalations filed (2026-07-04).
