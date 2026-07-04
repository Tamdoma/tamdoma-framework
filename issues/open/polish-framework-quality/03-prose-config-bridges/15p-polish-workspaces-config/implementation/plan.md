# Implementation Plan

Issue root: `issues/open/polish-framework-quality/03-prose-config-bridges/15p-polish-workspaces-config/`
Status: synthesized execution brief; awaiting operator approval to advance to I-ready.

## Inherited Intent Snapshot

Requested change: Polish workspaces, schemas, shared assets, small strays, and root files (~14k lines).
Execution outcome sought: the leaf's scope conforms to `.claude/docs/quality-standards.md` with observable behavior byte-for-byte preserved — identical schema validation, blueprint phase behavior, and script wiring.
Why this implementation matters now: these are the framework's configuration and playbook surfaces; the approved planning synthesis resolved every fork and left only execution.
Constraints and exclusions: the seed's Operator-Locked Decisions bind (1, 2, 4, 5, 7, 8 with the git-mv allowance suspended for path-frozen files, 9, 13, 16, 20, plus the Phase-03 schema-description ruling); every schema key/type/enum/default frozen; blueprint 18-phase frontmatter frozen; package script names frozen; tsconfig values frozen; workspaces file paths rename-frozen per the path-freeze list; `.claude/docs/**` excluded (leaf 14's surface); forbidden strings `pbn-init`/`network-init` must not appear in the satellite blueprint body.
Complexity posture: prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
Execution trigger: issue reaches I-ready after operator approval of this brief.

## Implementation Scope

Editable surfaces: `.claude/workspaces/**` (blueprint narratives, workspace code per the two gates, package docs), `.claude/schemas/*.yaml` (description strings and comments only), `.claude/shared/` (folder-level READMEs/version notes only), strays (`.claude/{agents,browser-packs,extensions,guides,scripts}/**`, `.claude/README.md`), root `CLAUDE.md` and `README.md`.

Inspect-and-freeze-only surfaces (no diff expected): `package.json`, all tsconfig files, blueprint frontmatter `phases` arrays, all schema structure, `.claude/shared/` catalog JSON, every file on the path-freeze list (paths, not contents). `package.json` and the tsconfigs are JSON — there is no prose lane inside them; they enter Workstream A as freeze inputs and Workstream D as empty-diff assertions.

## Non-Goals

Inherited from planning verbatim: no schema structural edits; no blueprint phase renames, skill re-bindings, or checkpoint changes; no package script renames or topology changes; no design-token or asset-content changes in `.claude/shared/`; no workspaces file renames or moves; no tsconfig value changes; no `.claude/docs/**` edits; no `hooks:selftest`/`framework:verify` restructuring. Additionally at implementation grain: no extraction of the three `*-deliverables.mjs` siblings under Gate C1 (measured diagnostically only — see Gate C1); no extraction of any helper whose body differs across the three draft scripts (domain-specific validation stays in place); no mandated commit cadence (verification is per-lane; commit granularity belongs to the operator's workflow, with lane-scoped commits recommended for bisectability but not required).

## Deliverables

- A named freeze-evidence artifact at `issues/open/polish-framework-quality/03-prose-config-bridges/15p-polish-workspaces-config/implementation/freeze-artifacts.md` carrying: frozen maps (blueprint phase tables, schema structural skeletons, package script names, tsconfig values, satellite verifier needles), the grep-built path-freeze list with named consumers, per-schema hash-sensitivity verdicts, the lane classification of every touched file, baseline run results, and Gate C1's pre-change CLI reference captures (or pointers to them).
- Polished blueprint narratives, schema descriptions (high-traffic, hash-cleared fields only), stray docs, shared-folder READMEs, and root files, each family with a parity note.
- Gate C1 and Gate C2 either executed clean or aborted to recorded deferred findings.
- Escalations filed: tsconfig strictness tension (default no change), selftest-chain runner sketch, `test-preview-server.ts` zero-reference deletion proposal.
- Deferred findings recorded: section-catalog `version.json` gap, live-state surface note (`pbn-ledger.ts`), deliverables-sibling duplication measurement, any aborted gate.
- Index rows updated only where purposes changed.

## Risks

- **Gate C1's byte-identical criterion is only objective with pre-change capture.** Reference outputs (usage text plus one fixture run per draft script) must be captured before any extraction edit; captured after, the comparison is circular and the criterion degrades to "tests pass."
- **Description enrichment is the only step adding bytes to machine-read files**; a missed hash/snapshot consumer fails far from the edit. Mitigated by Workstream A's per-schema verdicts plus per-schema consuming-test reruns in Workstream B — not by the closeout gate alone. `ledger.schema.json` is guilty-until-proven-innocent (module-imported by `dev-cf-pages-deploy`'s `ledger.ts:2`; exercised by `test-satellite-network-blueprint.ts:163`).
- **The satellite blueprint is touched twice** — narrative polish in Workstream B, the C2 wrapper change in Workstream C. Run `bun run test:satellite-network-blueprint` immediately after each touchpoint so a failure attributes to exactly one edit.
- **Blueprint walker keying**: if `test-satellite-network-blueprint.ts` scans body content beyond the frontmatter and needle assertions, narrative restructuring could break the walk; the pre-check in Workstream B is mandatory, and polish must never introduce `pbn-init`/`network-init` even as historical mentions.
- **Gate C1 drift from polish into refactor**: extraction is bounded to helpers whose bodies are byte-identical (or identical up to the script-name literal) across all three drafts — confirmed live for the import header, `SCRIPT_DIR`/`PACKAGE_ROOT` resolution, `usage()`/`parseArgs()` structure, `sha256()` (`press-release-draft.mjs:114`, `journalist-pitch-draft.mjs:116`, `research-article-draft.mjs:133`), and `sendPromptToBrowserCore` (`press-release-draft.mjs:297-310`, `research-article-draft.mjs:521-534`). Anything structurally different stays put.
- **Lane confusion across 120+ files** is the leaf's central failure mode; the Workstream A classification (prose-only / description-only / code-polish / shared-data / root-config) is the guard, and `.claude/shared/` catalog JSON is data, never prose.

## Ordered Execution Structure

**Workstream A — baseline and freeze (no edits).**
1. Run `bun run framework:verify` and `bun run test:satellite-network-blueprint`; record green baselines in `freeze-artifacts.md`. If either fails, stop: the leaf does not start on a red tree.
2. Build the frozen maps into `freeze-artifacts.md`: blueprint `phases` frontmatter per blueprint (18 entries, order-sensitive), schema structural skeletons (keys/types/enums/defaults, descriptions excluded), package script names, tsconfig values, satellite verifier needles (`foundation-init` present; `pbn-init`/`network-init` absent).
3. Build the path-freeze list by grep: every file under `.claude/workspaces/` and `.claude/schemas/` referenced by path or import from outside its own package, with consumer paths named (seed entries from planning: `pbn-network-config.schema.json`, `ledger.schema.json`, `page-inventory`/`site-domains` schemas, `voice-seed`, `phase-input-map.json`).
4. Record per-schema hash/snapshot-sensitivity verdicts for every description-enrichment candidate: grep consumers for `createHash`/`JSON.stringify`-over-schema/snapshot patterns; the `ledger.schema.json` verdict must name `ledger.ts:2` and `test-satellite-network-blueprint.ts:163` explicitly.
5. Classify every in-scope file into its lane in the same artifact.

**Workstream B — prose and description polish, ascending risk.**
1. Strays and guides to Part II register; `browser-override.schema.yaml:3` one-word fix included and flagged in the parity note; polish `preview-server.ts`'s docs, leave `test-preview-server.ts` untouched pending its deletion escalation.
2. Blueprint narratives: first confirm by reading `test-satellite-network-blueprint.ts`'s parse entry that the walker keys on frontmatter (plus the body needle assertions) only; then polish bodies with phase tables byte-untouched, normalize the shared `## Architecture` and `## Verification Strategy` blocks byte-identical across the three blueprints, record the rejected cross-reference dedup. Run `bun run test:satellite-network-blueprint` immediately after the satellite blueprint edit.
3. Schema descriptions: only hash-cleared schemas, only high-traffic fields that surface in validation errors agents actually see, meaning-preserving. After each schema: re-run its consuming test(s) from the path-freeze list, then diff its structural skeleton against the Workstream A map to prove only `description` strings changed.
4. `.claude/shared/`: folder-level READMEs/version notes only; record the section-catalog `version.json` gap as a finding, do not fix.
5. Root files, minimal: root `CLAUDE.md` (expect near-zero diff), `README.md`, `.claude/README.md` clarity pass with facts frozen. `package.json` and tsconfigs: no edits.

**Workstream C — gated code polish.**
1. **Gate C1 — data-led draft-script dedup.** Capture reference CLI outputs first: usage text and one fixture run per draft script, stored/referenced from `freeze-artifacts.md`. Extract byte-identical helpers from the three draft scripts into one package-local module, `scripts/draft-script-shared.mjs` (a `scripts/` sibling; no new folder — the package has no shared-module primitive today, so the new file follows the package's own flat `scripts/` layout). Proceed only if: all helpers stay package-local; `node --test .claude/workspaces/seo/data-led-pr-campaign/tests/` passes with zero test-file edits; post-change CLI outputs byte-match the captures. Measure the three `*-deliverables.mjs` siblings' duplication diagnostically and record it as a deferred finding — they are out of extraction scope because the package tests do not cover them. Gate fails → revert the extraction wholesale, record the deferred finding, continue.
2. **Gate C2 — orchestrator-wrapper read caching.** Hoist `loadPhaseInputMap()` (`orchestrator-wrapper.ts:52`) behind a lazy module cache. Contract recorded: `phase-input-map.json` is static within a process run (one reader, no writer in the tree — verified during planning synthesis). Proceed only if `bun run test:satellite-network-blueprint` and `bun .claude/hooks/tests/test-satellite-network-orchestrator-wrapper.ts` pass unmodified. Gate fails → revert, record the deferred finding, continue.
3. `pbn-ledger.ts`/`origin.ts`: format-only, narrowest diffs, write semantics untouched; re-run the satellite verifier after any edit. Exported shapes byte-frozen across all workspace code files.

**Workstream D — verification and closeout.**
1. Targeted tests as bound during work: satellite verifier after satellite surfaces; `bun .claude/hooks/tests/test-workspace-pathing-migration.ts` and `bun .claude/hooks/tests/test-blueprint-extension-points.ts` after workspace manifests or blueprint extension prose; typecheck after TypeScript edits.
2. Closeout: `bun run framework:verify` green, or the exact failing command and blocker documented.
3. All frozen-map diffs empty: schema structural skeletons, blueprint phase tables, package script names, tsconfig values, path-freeze list (no renames performed).
4. Parity notes per changed file family; deferred findings and escalations filed per Deliverables; index rows updated only where purposes changed.
5. Final diff review of the whole leaf against the lane classification: every hunk must belong to its file's assigned lane.

## Review Addendum

QA review 2026-07-04: all six checklist items verified clean. Tests: satellite blueprint 23/23 PASS, data-led PR campaign 55 pass 0 fail, orchestrator wrapper ok, hooks:typecheck clean, framework:verify exit 0. Runbook Phase Reference 18 rows match blueprint frontmatter order exactly. Verifier needles present verbatim. 11 helpers in draft-script-shared.mjs, assertTokenAlignment absent from shared (stays in each draft). Only reference-index.md changed under .claude/docs/. No pbn-init/network-init in satellite blueprint. No findings.

### Review - Claude

- Last review date: 2026-07-04
- Checked by agent: Claude
- Checker LLM: Claude Fable 5 (claude-fable-5)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Independent contract review of branch `worktree-polish-workspaces-config` (commit 75df1a1c, 15 files, 234+/404-). Every hunk sits in its plan-assigned lane; all instruments re-run clean by the reviewer (framework:verify exit 0, satellite verifier all PASS, wrapper test ok, data-led tests 55/0 with test files unmodified); runbook 18 rows match blueprint frontmatter order; forbidden strings absent, needles present; schema diff is description-strings-only; grounding anchors, tensions, and the reference-index row for `draft-script-shared.mjs` are all in place. No findings.

#### Fix Checklist

(none)

## Regression Checklist

- [x] Workstream A: both baselines green and recorded; frozen maps, path-freeze list (grep-built, consumers named), per-schema hash verdicts, and lane classification all present in `implementation/freeze-artifacts.md`.
- [x] Workstream B: strays/guides polished (browser-override fix flagged); walker keying confirmed before blueprint edits; blueprint phase tables byte-untouched; shared blocks byte-identical across the three blueprints; satellite verifier green immediately after the satellite blueprint edit; descriptions only in hash-cleared schemas on high-traffic fields; per-schema consuming tests green and structural-skeleton diffs empty; shared-folder edits limited to READMEs/version notes; root files minimal; `package.json`/tsconfigs zero diff.
- [x] Gate C1: reference CLI outputs captured before any extraction edit; extraction limited to byte-identical helper bodies from the three draft scripts into `scripts/draft-script-shared.mjs`; `node --test .claude/workspaces/seo/data-led-pr-campaign/tests/` green with test files unmodified; CLI byte-comparison clean; deliverables-sibling duplication recorded as deferred finding; on failure, wholesale revert plus deferred finding.
- [x] Gate C2: lazy cache in `loadPhaseInputMap()` with the static-within-process contract noted; `bun run test:satellite-network-blueprint` and `bun .claude/hooks/tests/test-satellite-network-orchestrator-wrapper.ts` green unmodified; on failure, revert plus deferred finding.
- [x] Workstream D: closeout `framework:verify` green; every frozen-map diff empty; parity notes per family; escalations filed (tsconfig tension, selftest runner sketch, `test-preview-server.ts` deletion proposal); deferred findings recorded; index rows updated only where purposes changed; final diff review against lane classification clean.
- [x] No edits anywhere under `.claude/docs/**`; no `pbn-init`/`network-init` strings introduced anywhere in the satellite blueprint body.

## Rollout Notes

All changes are repo-local with no runtime deployment. The two behavior-adjacent edits (Gates C1 and C2) carry built-in revert paths; exercising an abort path is a recorded outcome, not a failure of the leaf. If `framework:verify` is red at closeout for a cause unrelated to this leaf, document the failing command and blocker rather than widening scope to fix it.

## Cleanup Notes

`implementation/freeze-artifacts.md` stays under the issue root as durable evidence; nothing is written under `.claude/` except the polish itself. Any fixture outputs captured for Gate C1's byte comparison live in the session scratchpad or under the issue root, never in `.claude/`.

## Done Means

Every editable surface is polished or carries a justification, both baselines and the closeout gate are green, every frozen map diffs empty, both decision gates are resolved (executed clean or aborted to recorded deferred findings), and the escalations are filed for operator action.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/quality-standards.md`
- `package.json`
- `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts`
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts`
- `.claude/workspaces/seo/data-led-pr-campaign/scripts/press-release-draft.mjs`
- `.claude/workspaces/seo/data-led-pr-campaign/scripts/journalist-pitch-draft.mjs`
- `.claude/workspaces/seo/data-led-pr-campaign/scripts/research-article-draft.mjs`
- `.claude/workspaces/seo/data-led-pr-campaign/tests/press-release-scripts.test.mjs`

## Doc/Code Tensions

- Inherited from planning, unresolved by design: `quality-standards.md` Part I mandates `noUncheckedIndexedAccess`/`verbatimModuleSyntax`; live tsconfigs omit both and `tsconfig.tests.json:4` sets `strict: false`. Escalation only; no edit in this leaf.
- The data-led package tests are indexed but not wired into `package.json` or `framework:verify`; the direct command `node --test .claude/workspaces/seo/data-led-pr-campaign/tests/` is therefore load-bearing in this plan and named wherever the tests gate an edit. Implementation note: on the live Node (24.18.0) the bare-directory form fails; the working invocation is `node --test .claude/workspaces/seo/data-led-pr-campaign/tests/*.test.mjs`.
- Discovered at implementation: the leaf's `.claude/docs/**` exclusion and its "index rows updated where purposes changed" deliverable conflict for new files — the implement-issue anchor rule requires a `reference-index.md` row for any new indexed-scope file. Resolved as a single-row insert for `draft-script-shared.mjs` (the only docs edit); flagged to leaf 14 in case of merge overlap.
- `.claude/docs/browser-project-overlays.md:58` repeats the "This issue supports ..." wording fixed in `browser-override.schema.yaml:3`; that file is leaf 14's surface — recorded as a deferred finding, not edited here.

## Addendum Log

- Scaffold created at series materialization.
- Implementation synthesis: both independent positions and both rebuttal addendums merged. Adopted from Claude: baseline `framework:verify` before any edit, pre-change CLI reference capture for Gate C1, byte-identical-helper-body bound on extraction, `package.json`/tsconfigs reclassified as freeze-only surfaces. Adopted from Codex: deliverables siblings diagnostic-only, commit cadence left to the operator (per-lane verification mandatory instead), the freeze note named as a durable artifact (`implementation/freeze-artifacts.md`), planning's lane order retained (root files close Workstream B). No fork required an operator call (2026-07-04).
- Implementation executed end to end in the managed worktree: Workstream A baselines green and freeze evidence captured (`freeze-artifacts.md`); Workstream B prose/description polish with frozen maps byte-stable; Gate C1 executed clean (11 byte-identical helpers to `scripts/draft-script-shared.mjs`; `assertTokenAlignment` excluded — depends on per-draft `meaningfulWords`/`normalizeWords`; 55/0 tests, CLI byte-parity vs pre-change captures); Gate C2 executed clean (lazy map cache; 23/23 verifier, wrapper test ok); closeout `framework:verify` exit 0; QA reviewer pass clean, checklists updated (2026-07-04).
- Contract review by Claude (Claude Fable 5): commit 75df1a1c inspected hunk-by-hunk against the plan lanes; all verification instruments independently re-run clean in the worktree; no findings; verdict merge-ready, awaiting operator approval; phase held at C-ready with no transition (2026-07-04).
