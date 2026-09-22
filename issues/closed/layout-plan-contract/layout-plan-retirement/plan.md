# Plan: layout-plan-retirement (synthesis, debate off)

Direct synthesis from brief + locked design + live inspection. No positions or rebuttals exist (`debate: no`).

## Decisions

- D1: Delete exactly `.claude/skills/design-pick-from-pool/` and `.claude/shared/section-catalogs/` via `git rm -r`. Nothing else is deleted.
- D2: Writer manifest edits are removals of the 3-line `layout_plan_path` block (key/type/description) in SKILL.md plus 6 subroutine files. Never rewrite the required list; sibling leaves add keys to the same lists.
- D3: `page-frontmatter.schema.json` drops `layout_plan_path` from `required` and `properties` only. The `kind` enum is untouched (owned by frontmatter-kind-enum leaf).
- D4: `per-site-dispatch.ts` drops the `layout_plan_path` type field (:30) and the serialize argument (:72). `content-weaver-contract.ts` is untouched (open `Frontmatter` index type, no layout refs). The :41-44 substring check is untouched and is never claimed as execution evidence.
- D5: Preflight procedure step 2 drops `, layout` (:61: "Parse persona, sitemap, link-plan, dilutors, config, and ledger snapshot"). Writer SKILL.md description (:7) drops `layout, `. No other prose mentions layout in the writer (verified by grep).
- D6: Audit SKILL.md row (:45) `layout-plan.json, dist` becomes `dist`. `check-lighthouse.md` (:26) drops the `05-design-system/layout-plan.json` input line. `check-lighthouse.ts` is untouched (no layout refs).
- D7: `validate-handoff-schema.test.ts`: remove the 8 `design-pick-from-pool` lines in `KNOWN_OBJECT_INPUT_DEFECTS` (:1535-1542), the 2 lines in `EXPECTED_WORKSPACE_ARTIFACT_ROOT_BINDINGS` (:1788-1789), the picker row in `LEAF_DECLARED_INPUTS` (:4397) plus the `168 rows` comment becomes `167 rows`, and `layout_plan_path` from rows :4509 and :4513. All three lists fail on stale entries (stale-defect check, exact-match assertion at :2359, key-presence check).
- D8: `canonical-json-parity.test.ts` replaces the peer import (`../../design-pick-from-pool/scripts/canonical-json.mjs`, dies with D1) with inline golden literals for the same 11 cases, captured by running the peer once before deletion. The halt test is unchanged.
- D9: `context-loading-coverage.md` drops the picker row (:46). `cross-leaf-enum-inventory.json` drops the `page-kind-layout-rules.json` surface entry (~:191); the consumer (`run-fixtures.ts:162`) exact-matches inventory paths against live discovery, so file deletion and entry removal go together.
- D10: `docs/reference-index.md:5` count is recounted live after deletion with the loop below (expect 81, not 78: base is 82 live vs 79 written, stale by 3; minus picker is 81). `.claude/skills/AREA.md` carries no count and no picker row (verified), so no edit there.
- D11: Criterion-2 test is a new bun:test file `write-satellite-content/test/layout-plan-retirement.test.ts`: mode `direct`, 7 real fixture files plus transient fixture workspace state (plain fs + `resetWorkspaceCache`, try/finally restore) for `output_dir`. Asserts valid-without-key, ignored-with-key (schema is open: `validateInputsAgainstManifest` iterates manifest entries only), and the 8-key required list. No import from hooks test harness.
- D12: Preflight evidence is a worker-executed walkthrough of the 7 preflight steps on the new fixtures during implementation, pasted per step into the implementation report.
- D13: `kit/quickref.md`, `docs/`, `package.json` are verified clean of all five grep terms; verify-only, no edits. `write-draft-landing-copy` hits (unrelated `section_sequence` meaning) stay.
- D14: Exclusions stay: `satellite-network-config.schema.json` picker fields (`picker_seed`, `pool_exhaustion_strategy`, `layout_variance_*`), `design-create-components/libraries/canonical-sections/`, the `kind` enum.
- D15: `checksums.json` covers `tests/validate-handoff-schema.test.ts`, so `bun .claude/hooks/scripts/generate-checksums.ts` runs after the last hooks-tree write. Touched-file hash must change; ignore walk-order reorder noise in untouched entries.
- D16: Rebase protocol: this leaf merges remove-only diffs. Whichever of content-weave-ban-inputs (edits `banned-word-system-prompt.md`, adds test), review-page-contracts (`providers_path` in SKILL inputs, preflight, per-site, dispatch, post-weave), provider-dossier (AREA.md row), frontmatter-kind-enum (same schema file) merges second rebases onto the other. Post-merge required-input list is persona, sitemap, link_plan, dilutors, output_dir, network_config, banned_token, universal_voice_bans, providers_path.

## Read-first

- `issues/open/layout-plan-contract/layout-plan-retirement/brief.md`, `design.md` (this leaf).
- `docs/reference-index.md`, `.claude/skills/AREA.md`, `.claude/hooks/AREA.md`, `.claude/workflow/AREA.md`.
- `learnings/LESSONS.md`: bun-test-`./`-prefix (2026-09-13), checksums-after-post-generation-edits (2026-09-13), checksums-walk-order-noise (2026-09-14), leaf-artifacts-authoritative-checkout (2026-09-13), handoff-log-path-date-prefix (2026-09-19), input-removal-stale-kit-docs (2026-09-13).
- Live: `.claude/hooks/validation/validate-handoff-schema.ts` (:768-791 path validation, :1214-1252 envelope, :1282-1291 outputs, :1575 `validateHandoffSchema`, :1627 export), `.claude/hooks/infrastructure/paths.ts:159` (`activeWorkspace`), `.claude/hooks/tests/harness/state-fixtures.ts:32` (fixture state bytes to mirror), `.claude/hooks/infrastructure/path-security.ts:46-112` (input prefixes allow `.claude/`, outputs require `.spec/`/`.temp/`).

## Needed interfaces

- `validateHandoffSchema(handoff, invokedSkill?)` from `.claude/hooks/validation/validate-handoff-schema.ts`, imported by the new skill test as `../../../hooks/validation/validate-handoff-schema`.
- `resolveEffectiveInputManifest({skill, inputs}, [])` (same module) for the 8-key required-list assertion.
- `resetWorkspaceCache()` from `.claude/hooks/infrastructure/paths` for fixture workspace setup/teardown.
- Minimal valid direct-mode handoff shape: `$schema: handoff-v1`, `mode: direct`, `skill`, `inputs` (8 existing paths), `verified_inputs` (8 keys), `outputs: {log_path, deliverable_dir}` (both required, :1283-1288). Objective optional in direct mode; `business_data_path` absence is warning-only.

## Checklist

Criterion 1 (grep-clean):
- [ ] C1.1 Capture canonical-json goldens: run peer `canonicalJson` on the 11 parity cases, save outputs (needed before D1).
- [ ] C1.2 `git rm -r .claude/skills/design-pick-from-pool .claude/shared/section-catalogs` (D1).
- [ ] C1.3 Writer SKILL.md: remove `layout_plan_path` block (:31-33), drop `layout, ` from :7 description (D2, D5).
- [ ] C1.4 Six subroutine manifests (`finalize/dilutor-injection`, `phases/dry-run-feasibility`, `phases/per-site`, `prep/banned-word-system-prompt`, `validation/post-weave`, `validation/preflight`): remove the `layout_plan_path` block (:18-20 each); preflight :61 drops `, layout` (D2, D5).
- [ ] C1.5 `data/page-frontmatter.schema.json`: drop `layout_plan_path` from `required` (:13) and `properties` (:54-57) (D3).
- [ ] C1.6 `scripts/per-site-dispatch.ts`: drop type field (:30) and serialize arg (:72) (D4).
- [ ] C1.7 `test/content-weaver-contract.test.ts`: remove the 5 `layout_plan_path` fixture lines (:117, :395, :500, :615, :682) (schema is `additionalProperties: false`, fixtures would fail Ajv otherwise).
- [ ] C1.8 Audit SKILL.md:45 row `layout-plan.json, dist` to `dist`; `check-lighthouse.md`:26 drop layout-plan line (D6).
- [ ] C1.9 `validate-handoff-schema.test.ts` D7 removals (8 + 2 + 1 row + comment 168 to 167 + 2 key drops).
- [ ] C1.10 `canonical-json-parity.test.ts` peer import to inline goldens (D8).
- [ ] C1.11 `context-loading-coverage.md:46` row removal; `cross-leaf-enum-inventory.json` picker entry removal (D9).
- [ ] C1.12 Verify-only grep on `kit/quickref.md`, `docs/`, `package.json`: expect zero hits, no edits (D13).

Criterion 2 (handoff test + preflight evidence):
- [ ] C2.1 Add 7 fixtures under `write-satellite-content/test/fixtures/layout-plan-retirement/` (persona, sitemap, link-plan, dilutors, network-config, banned-tokens, universal-voice-bans) with minimal parseable shapes (canonical kinds, empty `cross_links`).
- [ ] C2.2 Add `write-satellite-content/test/layout-plan-retirement.test.ts` per D11: valid without key; with-key result valid with errors deep-equal and no `layout_plan_path` mention; required keys equal the 8 named keys (D11).
- [ ] C2.3 Worker runs the 7 preflight steps on C2.1 fixtures, pastes per-step output into the implementation report (D12). Never cite `per-site-dispatch.ts:41-44` as evidence.

Criterion 3 (reference files + counts):
- [ ] C3.1 Covered by C1.9, C1.10, C1.11 (four files reference neither picker nor layout key).
- [ ] C3.2 Recount skills: `for d in .claude/skills/*/; do n=$(basename $d); case $n in _*) continue;; esac; [ -f $d/SKILL.md ] && echo $n; done | wc -l`; write exact result (expect 81) into `docs/reference-index.md:5` (D10). Confirm AREA.md has no count or picker row, no edit.

Criterion 4 (suites):
- [ ] C4.1 `bun .claude/hooks/scripts/generate-checksums.ts` after last hooks-tree write (D15).
- [ ] C4.2 `bun run hooks:parity && bun run contracts:verify`.
- [ ] C4.3 `bun test ./.claude/skills/write-satellite-content/test/` (with `./` prefix).
- [ ] C4.4 `bun run test:audit-satellite-network`.
- [ ] C4.5 Extra safety: `bun run skills:scan` and `bun run skills:typecheck` (manifest + dispatch edits).

## Docs affected

- Agent: `write-satellite-content/SKILL.md` drops one input key and one description word.
- Agent: six writer subroutine manifests drop one input key each; preflight procedure drops one parse word.
- Agent: `test-audit-satellite-network/SKILL.md` catalog row drops `layout-plan.json` from key inputs.
- Agent: `test-audit-satellite-network/subroutines/validation/check-lighthouse.md` drops one input line.
- Agent: `.claude/hooks/tests/context-loading-coverage.md` drops one table row.
- Human: `docs/reference-index.md` skill count updated to the live recount.
- Human: `.claude/skills/AREA.md` verified count-free and picker-free, no edit.

## Acceptance mapping

- Criterion 1 passes when the section grep returns only the 4 `write-draft-landing-copy` lines (C1.1-C1.12).
- Criterion 2 passes when the new test asserts valid-without, ignored-with, and the 8-key list, and the report holds one real preflight walkthrough (C2.1-C2.3).
- Criterion 3 passes when the four files are picker-free and both counts are correct (C3.1-C3.2).
- Criterion 4 passes when the four commands are green plus checksums regenerated (C4.1-C4.5).

## Open limitation

The picker's structural-variance gate is gone until something replaces it (accepted by design). The audit's byte-identical check stays as is.

## Dependencies and credentials

Dependencies: none. Credentials: none (no env names in design; no `.env` check needed).
