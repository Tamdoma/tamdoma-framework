# Final-shape check 4, slot B

Checked against framework `main` `bc8ea67550`.

## Status by Correction 4 bullet and prior finding

- Correction 4 bullets: 1 resolved; 2 resolved; 3 resolved; 4 **not resolved** (D1); 5 **not resolved** (D2); 6 resolved; 7 resolved (but driver mapping in `design.md` `Open for the plan` is **not resolved**, D5); 8 resolved.
- Slot B findings: `CLB-1` resolved; `CLB-2` **not resolved** (D1); `CLB-3` resolved; `CLB-4` resolved; `CCP-1` resolved; `CCP-2` **not resolved** on `validateGeoSurface` (D4); `CCP-3` resolved except Criterion 3 `client-voice-spine` path exception (D3); `CCP-4` resolved; `CCP-5` resolved.
- Slot C findings: `F1` resolved; `F2` resolved; `F3` **not resolved** (D1); `F4` resolved; `F5` resolved; `F6` **not resolved** (D3); `F7` resolved; `F8` **not resolved** on driver mapping (D5); `F9` resolved.
- New defects from the rewrite: D1, D3, D4, D6.

## Disagreements and new defects

### D1: `canonical-list-binding` Criterion 3 contradicts `--check` mode without a page plan, and `Open for the plan` misnames the `build-entry.ts` callers (Correction 4 bullet 4; B `CLB-2`; C `F3`)
- **Evidence:**
  1. `canonical-list-binding/brief.md` Criterion 3 requires unconditionally: "Derivation fails naming the page, section and prop for each of: ... a projection-bound page with no page plan input". That contradicts Correction 4 bullet 4 ("`check-review-edit.ts check website` stays without it because check mode judges writer copy fit") and `canonical-list-binding/design.md` `Consumers` ("`check-review-edit.ts deriveWebsiteFindings` spawns the extractor in check mode without the plan, which must stay valid"). On `main bc8ea67550`, `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` runs `derivePage` -> `deriveBoundEntry` + `shownErrors` in `--check` mode too: if `--check` fails on missing plan, `check-review-edit.ts` breaks on any projection-bound template; if `--check` skips resolving the projection without a plan, `derive.ts` `shownErrors` will emit `SECTION_FIELD_EMPTY shown:items` unless `shownErrors` also exempts projection-bound props when `--check` runs without a page plan.
  2. `canonical-list-binding/design.md` `Open for the plan` asks "how the website blueprints pass `page_plan_path` to the data-extraction-prep step that runs `build-entry.ts`." On `main bc8ea67550`, `data-extraction-prep` invokes `prep/derive-page-data.md` (`derive-page-data.ts`), not `build-entry.ts`. `rg -n "build-entry\.ts" .claude/skills/dev-build-astro/` shows `build-entry.ts` is invoked by `subroutines/phases/whole-skill-default.md`, `phases/build-verify.md`, `phases/post-build-gate.md`, `targeted/apply-change.md`, and `targeted/apply-site-annotations.md`.
- **Smallest fix:** Narrow Criterion 3's missing-plan refusal to write mode (exempting `--check` mode when no page plan is passed), and note in `design.md` `Consumers` that `shownErrors` treats projection-bound props as covered in `--check` mode without a plan. Update `Open for the plan` to separate `data-extraction-prep` (`derive-page-data.ts`) from the five build/targeted subroutines invoking `build-entry.ts`.

### D2: Correction 4 bullet 5 falsely states `content-authority.js` has `propsSource` text to remove
- **Evidence:** Correction 4 bullet 5 says "`normalizeContentAuthority` already accepts a writer section whose `binding.props` holds a projection ..., so its code changes only where composition-contract-by-prop removes `propsSource` text". On `main bc8ea67550`, `rg -n "propsSource" .claude/skills/dev-build-astro/scripts/lib/composition/content-authority.js` returns zero matches, and `composition-contract-by-prop/design.md` `Consumers` says "(no code change)".
- **Smallest fix:** Replace "so its code changes only where composition-contract-by-prop removes `propsSource` text" with "so `content-authority.js` needs no code change (it has no `propsSource` references)".

### D3: `composition-contract-by-prop` Criterion 3's `recordings/` exception misses all 18 `client-voice-spine` transcripts (C `F6`; B `CCP-3`; new defect)
- **Evidence:** Criterion 3 states: "No live skill, script, fixture or doc text names `propsSource`, `canonical_section_props` or `service-area-framing`; files under `recordings/` directories are records and excepted." On `main bc8ea67550`, `rg -l "propsSource|canonical_section_props|service-area-framing" .claude/hooks/tests/fixtures/ | grep -v '/recordings/'` returns 18 `client-voice-spine` transcript files whose paths contain no `recordings/` segment:
  - `client-voice-spine/ecommerce/{contradict-fact,equivalent-fact,good,missing-fact,missing-record,omit-fact}/01-prep/transcript-child.jsonl` (6)
  - `client-voice-spine/local/{recording/04-s4-prep,recording/07-s7-prep-rewrite,sab-recording/02-s2-prep}/transcript-child.jsonl` (3)
  - `client-voice-spine/website/{happy,neutral,no-voc,no-voc-approved,rewrite,spec-sections,stop,unique-pages}/01-prep/transcript-child.jsonl` and `website/rewrite/04-rewrite-prep/transcript-child.jsonl` (9)
  If the implementing seat judges under Criterion 4 that any of these 18 recordings does not require recapture, Criterion 3 fails as written.
- **Smallest fix:** Change the exception in Criterion 3 to "files under `recordings/` directories and recorded transcript files (`transcript-child.jsonl`) are records and excepted".

### D4: `composition-contract-by-prop` Rule 18 names `GEO_PROJECTIONS` without `validateGeoSurface` (B `CCP-2`; new defect)
- **Evidence:** `composition-contract-by-prop/brief.md` (`What`, Criterion 2) and `design.md` (`Owned`) name `verify-composition-rules-fixtures.js` `GEO_PROJECTIONS` ("its executable copy `GEO_PROJECTIONS`"). On `main bc8ea67550`, `.claude/skills/design-create-compositions/scripts/verify-composition-rules-fixtures.js` `validateGeoSurface` checks only `declaredRoles(section).includes('service-area-grid') || (section.dataSource && GEO_PROJECTIONS.has(section.dataSource.projection))`. A town projection sits in `section.binding.props.<prop>: { "projection": "<name>" }`, not `section.dataSource`, so adding its name to `GEO_PROJECTIONS` alone never refuses a projection-bound section.
- **Smallest fix:** Name `validateGeoSurface` alongside `GEO_PROJECTIONS` in `brief.md` (`What`, Criterion 2) and `design.md` (`Owned`), noting it inspects `section.binding.props` via `propBinding` in addition to `section.dataSource.projection`.

### D5: `composition-contract-by-prop` `design.md` `Open for the plan` gives a broken fallback for fixture folders without a local driver (C `F8`)
- **Evidence:** `design.md` `Open for the plan` says `(a set whose fixture folder holds no driver re-records by its meta.json capture_command)`. On `main bc8ea67550`:
  - `.claude/hooks/tests/fixtures/apply-change-routes/recordings/compositions/meta.json` has no `capture_command` key at all — only `argv` pointing at an unstaged `.temp/apply-change-proof/handoff-compositions.json`; its driver is `.claude/workflow/scripts/run-apply-change-proof.ts`.
  - `.claude/hooks/tests/fixtures/context-delivery/recordings/new-site/meta.json` `capture_command` points at an unstaged `.temp/context-acceptance/handoffs/new-site.json`; its driver is `.claude/workflow/scripts/run-context-acceptance.ts`.
  - `composition-spine/recordings/{write-content,page-planner,design-compose-batch}` have their driver at `.claude/workflow/scripts/record-composition-spine.ts`.
- **Smallest fix:** Replace the parenthetical with those three `.claude/workflow/scripts/` driver paths in `design.md` `Open for the plan` (or under the recording set list).

### D6: Non-verbatim `## Binding decisions, verbatim` copy of Correction 3 (new defect)
- **Evidence:** `issues/chart/thin-and-geo-templates/forks/framing-plus-items.md` `## Taken` has Correction 3 header ending `, both agree; page-data-spine-rerecord merged 2026-11-24, not 2026-11-25):` and bullet 3 reading `` `page-data-spine-rerecord` landed 2026-11-25 ``, whereas both `canonical-list-binding/design.md` and `composition-contract-by-prop/design.md` under `## Binding decisions, verbatim` omit that header suffix and rewrite bullet 3 to `merged 2026-11-24`.
- **Smallest fix:** Make `forks/framing-plus-items.md` `## Taken` and both `design.md` `## Binding decisions, verbatim` copies byte-identical.
