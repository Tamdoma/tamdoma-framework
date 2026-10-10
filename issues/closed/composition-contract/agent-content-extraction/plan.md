# Plan: agent-content-extraction

Debate off (`debate: no`); synthesized directly from brief and locked design. All four
`blocked-by` leaves are merged and live in this worktree: `section-content-authority`
(normalizer + consumer IDs), `candidate-binding-check` (`buildInventory`/`checkBinding`/
`loadComponentProps` + Gate 12 CLI), `log-facts-reader` (shared frontmatter reader),
`dist-root-binding` (`inputs.dist_root`, `assertDistRoot`, `.build-published.json`).

## Read-first

- `issues/open/composition-contract/agent-content-extraction/brief.md` and `design.md` — scope, binding decisions, spine table.
- `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md` Steps 3–4.6 — script/agent lanes, `review_only` markers, manifest shape.
- `.claude/skills/dev-extract-batch/SKILL.md` — frontmatter `reads`, Turn 1/2 worker path, review branch to delete.
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` Step 3 Mode A + Step 4 — composition-driven extraction, shape halts, census.
- `.claude/skills/dev-build-astro/subroutines/finalize/coverage.md` Step 4/4.1 — 90%/50% census to retire, consumer-ID hero lookup (landed).
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` — `splitUnits`, role projection, `SECTION_SHAPE_MISMATCH` halt (~line 677).
- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` — `buildInventory` (comments/METADATA already excluded), `checkBinding` rules, finding shape.
- `.claude/hooks/infrastructure/log-facts.ts` + `.claude/skills/_shared/log-facts-contract.md` — `units[]` reader for criterion 4.
- `.claude/skills/_shared/libraries/render-paragraph-coverage/` (`INDEX.md`, `scripts/lib/data-extractor.ts`, `handoff.ts`, `coverage-core.ts`) — prose-only collection, `inputs.dist_root` already wired.
- `.claude/skills/dev-build-astro/scripts/lib/dist-dir.js` — `.build-published.json` publish contract for stage 11.
- `.claude/skills/write-content/kit/contracts.md` (§ Section Pattern Emission) + `kit/templates.md` (pattern table) — writer-pattern selector gate.
- `.claude/hooks/tests/composition-spine.test.ts`, `composition-authority-spine.test.ts`, `fixtures/composition-spine/` (`stages.json`, `scripts/capture.ts`, `family/`, `recordings/`) — spine home of stages 6, 7, 11, 12; both tests assert the stage-6 script parity this leaf replaces.
- `.claude/workflow/scripts/lib/session-trace.ts` — `launchSkillSession`, `checkChildTier`.
- `learnings/LESSONS.md` — 2026-09-29 last-leaf-integration (build fixtures from real upstream output: stage-10 inputs come from stage-6 output, not hand edits); 2026-09-13 leaf-artifacts (artifacts live in the registered checkout's issues tree).

## Decisions

- **D1 — All-agent dispatch.** `compute-content-batch-assignments.md`: Step 3 partitions every resolved member unit (custom + every family member + secondary) into agent `page` units. The `script_families` work list, `review_for`/`review_only` markers, representative-review units, and the run-script-before-agents ordering rule are deleted. Step 4 candidate/published assignments drop `script_families`; Step 4.5 manifest `units:` covers every member; validation checklist updated. `batch-lane.ts` unchanged (it has no review/script special-casing). `content-extraction.md` Steps 2–4 dispatch wording updated to match.
- **D2 — Worker reads and steps.** `dev-extract-batch/SKILL.md`: frontmatter `reads` drops the `review` lane (create/repair only). Turn 1 reads every `spec_path`/`path`/`context_paths` entry. Turn 2 deletes the `review_only` branch (every unit is extracted; repair units unchanged). Each unit's `context_paths` carries the composition map (with Props overrides, `images`, and the candidate `binding`), the meta lookup when present, and the unit's component `.astro` files resolved through `component_map` (new; the Props source — only existing files are listed, per `check-batch-reads`). Worker steps: parse each listed source separately keeping heading/unit boundaries, project the ordered groups into one entry per consumer ID, write structured entries (items/rows/cells/captions as arrays/objects, never prose-flattened), record per-unit results in log frontmatter per the log-facts contract.
- **D3 — Post-extraction function check.** New CLI `dev-build-astro/scripts/check-extracted-entries.js` (dev side owns invocation; `candidate-binding.js` stays the library). For each extracted page-data file it rebuilds the inventory with `buildInventory` over the unit's writer sources and calls `checkBinding` per consumer entry with producer `dev-extract-batch`, siblings derived from shared sources (same rule as Gate 12), component Props via `loadComponentProps`. Finding mapped to the leaf shape `{ unit_id, consumer_id, kind, source_ref, producer }` = `{ page, consumerId, rule, target, producer }`. Criterion 3's eight kinds map onto existing rules: dropped block → `unbound-unit`; detached price, crossed caption, reordered steps, lost link target → `broken-relation`; N:1 missing/overlap/ambiguous → `n1-unresolved`; Props mismatch → `props-misfit`; blank shown → `blank-shown`. Comments, `METADATA` tail, and authoring markers produce no units (already true in `buildInventory`). Nonzero exit lists named findings.
- **D4 — Missing units.** The same CLI takes `--manifest` + `--log`: dispatched unit IDs come from `manifest.yaml`, worker `units[]` from the log via the shared log-facts reader (frontmatter only; body ignored). A dispatched unit absent from log facts yields finding kind `missing-unit` naming the unit ID, routed to repair or an operator disposition — never self-certified complete.
- **D5 — Shape gates retired.** The `SECTION_SHAPE_MISMATCH` halt is deleted from `extract-template-family.ts` (detection stays only as block `shape` labels; mismatch no longer halts) and from `content-extraction.md` Mode A step 3 + step 8 (the block-gap WARN stays as agent-finding text, never HALT). The writer-pattern selector gate is deleted in D8. A form question (structure choice, mapping, position) is recorded as an agent finding in log-frontmatter `findings[]`, fixed by the owning agent or asked about. The extractor script file itself stays for legacy Mode B and existing consumers (`reader-consistency`, `runner-reporting`, `run-extract-worker-reads-proof`); production dispatch and the spine no longer invoke it. The `fail-shape-mismatch` extractor fixture is deleted with its reason recorded. The inert `writer_pattern` hint strings in `section-shape-contract.ts` are left untouched.
- **D6 — #165 repairs as worker rules + check proof.** Worker instructions (`content-extraction.md` Mode A + `SKILL.md` Turn 2): keep a section H2 as entry heading/block even when an H3 follows directly; HTML anchor comments never enter entries; the hero entry is the section whose composition declares the hero role (consumer `hero`), never positional or first-H1 guessing; the page H1 feeds hero `heading` only, never `subheadline`. Proof is check-level before/after pairs in U2 fixtures: each repair has one writer input plus a "before" entry that fails (`unbound-unit`/`blank-shown`/`broken-relation`) and an "after" entry that passes.
- **D7 — Approved saved revision.** New module `dev-build-astro/scripts/approved-page-data.js` with `save` (copy check-passed page-data files to a `_approved/` mirror beside them) and `diff` (unified diff of a re-extraction against the mirror; drift is reported, never auto-overwritten; the check reruns). `content-extraction.md` Step 4 (census) becomes "approve saved revision"; `finalize/coverage.md` Step 4 census is replaced by a pointer to the post-extraction check plus the approved mirror; `page-assembly.md` import steps read from `_approved/`. No identical-regeneration promise: byte-equality is never gated. Offer runs mirror under the offer data root.
- **D8 — Writer chooses structure.** `write-content/kit/contracts.md` "Section Pattern Emission" (one-pattern-per-section mandate + wireframe-role selector) is replaced by free structure choice over a few canonical examples; `kit/templates.md` pattern table is replaced by the same examples (price list, feature rows, table, gallery framing, lists); the wireframe role becomes a hint. New rule: a real component-library gap routes to the design owner, never flattened into prose. No composer edit (block choice around written structure already holds post-candidate-binding).
- **D9 — Typed rendered coverage.** `render-paragraph-coverage` `data-extractor.ts` collects typed payloads alongside `blocks[].content`: price-list items, feature-row fields, table cells, gallery captions, and scalar props (strings/numbers rendered as text). Typed strings normalize like prose but are exempt from the `BELOW_MIN_PROSE_CHARS` skip (short values are the common case); numbers match as rendered. `INDEX.md` algorithm section updated; new fixtures under `kit/fixtures/` (typed pass, typed-drop fail, scalar-drop fail). `inputs.dist_root` handoff already landed — no handoff change.
- **D10 — Spine stages 6, 7, 11, 12.** Both spine tests: stage-table owned lists gain 6 (recording) and 7/11/12 (real); both stage-6 script-parity describes are replaced by recording replay. `capture.ts` gains `--stage 6` (one real `dev-extract-batch` run over the fixture family; same `LAUNCH` pin: sonnet-5-5/medium/`skipPermissions: false`; consumer-u4 lane precedent recorded in meta, never hand-patched) and stage-10 capture consumes `recordings/stage-6/output` instead of the script. Stage 7 runs `check-extracted-entries.js` real over the recorded output. Stage 11 builds a fixture Astro site from the recorded stage-10 pages real and publishes `.build-published.json`. Stage 12 runs typed render coverage real through `inputs.dist_root`. Family writer sources grow the four criterion-2 structures inside the existing sources (no new sources, so the stage-2 recording stays valid; the stage-5 suite guards it); stage 10 is re-recorded for coherence (inputs = stage-6 output). Criterion 11: a stage-12 mutated-build negative (one scalar dropped from a template copy → red).
- **D11 — No whole-suite additions.** Proof uses `checks` commands only: `hooks:selftest` covers the spine; focused reruns cover the retargeted suites (see proof map). No `merge_checks` beyond what the command already runs.

## Open limitation (preserved)

The post-extraction check validates bound resolution (nothing dropped, relations intact, Props fit, nothing blank, refs resolve); a prop whose value resolves but renders wrong is caught at stage 12, not stage 7. Agent extraction carries no identical-regeneration promise: the criterion-7 diff is informational plus a check rerun, never a byte gate.

## Waves

### Wave 1 — dispatch docs, post-extraction check, rendered coverage (disjoint paths)

**U1 — dispatch + worker docs + halt removal**
Owns: `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md`, `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` (Steps 2–4 dispatch/Mode A wording, D6 rules), `.claude/skills/dev-build-astro/subroutines/finalize/coverage.md` (Step 4 census → check pointer), `.claude/skills/dev-extract-batch/SKILL.md` (reads lanes, Turn 2, D6 rules), `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` (halt removal only), `.claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-shape-mismatch/` (delete with reason).
Shared test resource: none.
Depends on: nothing.
Work: D1, D2, D5, D6 wording.

**U2 — post-extraction check CLI + fixtures**
Owns: `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` (new), `.claude/skills/dev-build-astro/test/check-extracted-entries/` (new fixture root: eight criterion-3 kinds, `missing-unit`, #165 before/after pairs, criterion-5 form-finding case), `package.json` (`test:check-extracted-entries` script + `framework:verify:rest` entry).
Shared test resource: none (own fixture root).
Depends on: nothing (imports merged `candidate-binding.js` and `log-facts.ts`).
Work: D3, D4, D6 proof pairs.

**U3 — typed rendered coverage**
Owns: `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts`, `.claude/skills/_shared/libraries/render-paragraph-coverage/INDEX.md`, `.claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/` (new typed cases only; existing fixtures untouched).
Shared test resource: none (own fixture dir).
Depends on: nothing.
Work: D9.

### Wave 2 — writer guidance + saved revision

**U4 — writer guidance**
Owns: `.claude/skills/write-content/kit/contracts.md` (§ Section Pattern Emission), `.claude/skills/write-content/kit/templates.md` (pattern table → canonical examples).
Shared test resource: none.
Depends on: nothing.
Work: D8.

**U5 — approved saved revision**
Owns: `.claude/skills/dev-build-astro/scripts/approved-page-data.js` (new), `.claude/skills/dev-build-astro/test/approved-page-data/` (new fixtures: save round-trip, drift diff, offer-root paths), `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` (Step 4 → approve-saved-revision section), `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` (input retarget to `_approved/`), `package.json` (`test:approved-page-data` script + `framework:verify:rest` entry).
Shared test resource: none (own fixture root).
Depends on: U1 (same-file Step 4 region of `content-extraction.md`).
Work: D7.

### Wave 3 — spine (needs U1/U2/U3 landed)

**U6 — spine stages 6, 7, 11, 12 + recordings**
Owns: `.claude/hooks/tests/composition-spine.test.ts`, `.claude/hooks/tests/composition-authority-spine.test.ts`, `.claude/hooks/tests/fixtures/composition-spine/stages.json`, `.claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts`, `.claude/hooks/tests/fixtures/composition-spine/family/content/` (writer sources grow the four structures; nothing else), `.claude/hooks/tests/fixtures/composition-spine/recordings/stage-6/` (new), `.claude/hooks/tests/fixtures/composition-spine/recordings/stage-10/` (re-recorded).
Shared test resource: the fixture family + stage recordings (only U6 touches them).
Depends on: U1 (worker instructions the recording runs), U2 (stage-7 CLI), U3 (stage-12 lib).
Work: D10. Re-record order: `--stage 6`, then `--stage 10`. Record the consumer path in meta. Keep stage-2/3/5/10 assertions green; stage-5 zero-findings test guards the grown family against the unchanged stage-2 bindings.

## Done-criteria → proof map

| # | Criterion | Proof command | Failure it catches | Size | Rerun trigger |
|---|-----------|---------------|--------------------|------|---------------|
| 1 | every page unit dispatched; script/review rule gone | `grep -rn "review_only\|script_families" .claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md .claude/skills/dev-extract-batch/SKILL.md` (empty) + `bun run contracts:verify` | dispatch lane remnants | seconds | dispatch doc change |
| 2 | price list, feature rows, table, gallery reach page data structured | `bun test --isolate ./.claude/hooks/tests/composition-spine.test.ts` (stage-6 replay asserts structured items/rows/cells/captions in recorded entries) | flattening by the worker | minutes | worker docs, family, or recording change |
| 3 | eight failure kinds fail named; comments/metadata uncounted | `bun run test:check-extracted-entries` | check gaps, comment-counting | seconds–minutes | check CLI or fixture change |
| 4 | missing unit → finding, never self-certified | same command (`missing-unit` fixture) | silent skip | seconds | check CLI change |
| 5 | former shape/selector halt now completes; form question is a finding | same command (criterion-5 fixture: mismatched form completes extraction, finding recorded) + `bun run test:extract-template-family` (halt gone) | gate remnants | seconds–minutes | check CLI or extractor change |
| 6 | four #165 repairs, failing before / passing after | same command (four before/after pairs) | repair regression | seconds | check CLI or worker-doc change |
| 7 | downstream reads approved revision; re-extract diffs + reruns checks | `bun run test:approved-page-data` | assembly reading unapproved data; silent drift | seconds | revision script change |
| 8 | writer chooses structure; canonical examples; gap → design owner | `grep -rn "MUST emit one canonical markdown pattern\|wireframe role is the selector" .claude/skills/write-content/kit/` (empty) + read examples | mandate remnants | seconds | writer-kit change |
| 9 | one real extraction run recorded (`launchSkillSession`, `skipPermissions: false`, trusted consumer, Sonnet 5.5), replayed as stage 6; stage 7 real; script stand-in deleted | `bun .claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts --stage 6` then `bun run hooks:selftest` | hand-patched/stale recording; tier mismatch; stand-in remnants | hours (two live model runs: stages 6 + 10) | worker instructions or family change |
| 10 | typed payload coverage from built HTML through `inputs.dist_root` (stages 11+12) | `bun run hooks:selftest` (stage-11 build + stage-12 typed coverage) + render-coverage fixture verifier | prose-only collection; dist_root bypass | minutes | render lib or fixture change |
| 11 | dropped scalar turns stage 12 red | same suite (stage-12 mutated-build negative) | render-drop blindness | minutes | render lib change |

Restart boundary: the live recordings (criterion 9: `--stage 6`, then `--stage 10` for coherence) are the only non-hermetic steps. Run once after Waves 1–2 land and before the final `hooks:selftest` gate; re-run if worker instructions (`SKILL.md`, Mode A) or family content change again. The stage-11 fixture Astro build is hermetic but slow (minutes); rerun only on render-lib, recording, or stage-10 output change.

## Affected docs (one line each)

Agent-facing: `dev-build-astro/subroutines/prep/compute-content-batch-assignments.md` (all-agent dispatch), `dev-build-astro/subroutines/phases/content-extraction.md` (Mode A worker rules, Step 4 approval), `dev-build-astro/subroutines/finalize/coverage.md` (Step 4 census retired), `dev-build-astro/subroutines/phases/page-assembly.md` (approved-mirror inputs), `dev-extract-batch/SKILL.md` (reads lanes, extraction steps, finding rules), `write-content/kit/contracts.md` (pattern mandate → free choice), `write-content/kit/templates.md` (pattern table → canonical examples), `render-paragraph-coverage/INDEX.md` (typed collection algorithm).
Human-facing: none — no README/operator guide describes the retired lanes, census, or pattern mandate.

## Blockers / credentials

None. The design names no credential variables; `akrogon status agent-content-extraction` shows no `Missing:` lines. The stage-6/10 re-records run `claude -p` locally through `launchSkillSession` with launcher env stripped by `capture.ts` — no new grants needed. Note: brief criterion 9 names `.temp/proof-34b/consumer`; this plan follows the candidate-binding D11 lane precedent (`consumer-u4` when the shared consumer is raced) and records the used path in recording meta.

## Implementation notes

2026-10-08 — refines D3 (no locked decision changed): `check-extracted-entries.js` arg shape is `--data <page-data.json|dir> --writer <dir> --writer-manifest <yaml> --composition <composition.json> --component-map <json> --manifest <yaml> --log <md> [--asset-root <dir>] [--ia <md>]`. Extracted entries hold values, not refs, so the CLI synthesizes per-prop refs by matching each entry value against inventory unit texts (normalized exact match, numbers as rendered, greedy in document order; ambiguous twins resolve by order, leftovers stay unmatched) and calls `checkBinding` with synthesized refs plus `{literal}` props for scalar Props validation; `shown`/`component`/`sources` come from the composition binding and authority. Unmatched units surface as `unbound-unit`, crossed pairings as `broken-relation` through the existing rules.

2026-10-08 — refines D7: the approved mirror preserves relative paths under `<data-root>/_approved/` (e.g. `src/data/services/x.json` → `src/data/_approved/services/x.json`; offer runs under the offer data root). `diff` prints a unified drift report naming files, exits 1 on drift, and prints the `check-extracted-entries.js` rerun line; the rerun itself stays doc-level (fixture asserts exit code, drift names, and the rerun line).

2026-10-08 — refines D2: component `.astro` paths resolve through `component_map` `astroComponent` entries joined at the component-library dir (same join as the spine `COMPONENT_PROPS` loader); only files existing on disk are listed in `context_paths`.

2026-10-08 — refines D10: the stage-11 fixture Astro build is hermetic (no network; repo-pinned Astro via bun; tmpdir only). The stage-12 mutated negative drops one scalar from a template copy, never from the committed recording.
