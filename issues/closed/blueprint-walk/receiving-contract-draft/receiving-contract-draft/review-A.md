# Review A — receiving-contract-draft

- Base: `162fa4a3008f6fbf2078d96b0cced4d53e7ae2e0` (origin/main merge-base)
- Reviewed head: `417c68d816ff40766f8f7ec3c7858ad1e32e7f6c`
- Diff scope: 24 files, +1377/-58 (resolver/validator move, declarations, 3 blueprints, capture driver, recording, tests)
- Note: `implementation/report.md` is absent; verification evidence below is from the cited check logs.

## Verification evidence

- `check cheap: 0 implementation/check-cheap-1792276872866-96430.log` + `verify leaf 417c68d8: green`
- `check rc-draft-final: 0` — 153 pass handoff suite (incl. handoff-resolver.test.ts)
- `check rc-draft-surface: 0` — 546 pass (validate-handoff-schema, subroutine-registry, fixtures, receiving-contract-draft)
- `check rc-draft-refresh: 0` — 319 pass (receiving-contract-draft + composition-spine on rebased head)
- `check rc-draft-c5-replay: 0` — finalize replay assertions green
- AREA.md (`.claude/hooks/AREA.md`) — all 16 named paths exist (live listing verified).

## Behavior check

- D1 core: `resolveReceivingManifest` moved verbatim to `subroutine-registry.ts`; `draft()` resolves `draftRoute` via `resolveRouteEntries(skillName, parsedPhase, overlayRoute)` and selects the receiving manifest when `input.manifest === undefined` (override honored — R1 covered). `validate-handoff-schema.ts` re-exports the names; `writer-handoff-no-layout-key.test.ts` still imports them (green).
- D2: `draftHandoff.route` = overlay → existing → phase (unchanged pass-through + new phase fallback).
- D3: `ia_pages`→`ia_path` rename complete in `composition-validator.md` (frontmatter, table, Gates 0/12/13); `--mockup` additions from the rebase conflict resolution preserved.
- D4/D6/D9: produces entry + regen + census + replay assertions all verified green.
- Docs: `design-create-compositions/SKILL.md` still claims `ia_pages` in its subroutine table (F3 below). AREA.md: no dead pointers.

## Findings

### Fixes

**F1 — Done-criterion 5 is not demonstrated: the recorded run halted at Gate 4 and Gate 12 reported NO.**
- Source: the real `claude -p` session recorded in `recordings/finalize/` on `local-business-website`'s `composition-maps-finalize`.
- Consequence today: `output/_composition-notes.md` reads `Verdict: **HALT at Gate 4** — BACKGROUND_UNDECLARED`, `All candidate bindings pass: NO`, `All action checks pass: NO`; `_vocabulary-manifest.json` was never emitted (Gate 7 unreachable after the halt). The criterion requires "finishes with the gates passing" — the recorded evidence shows the opposite, and the replay test was relaxed (`/All candidate bindings pass: (YES|NO)/`, `/Verdict: \*\*HALT at Gate 4\*\*/`) to match the failed run instead of the criterion's named outcome. A scenario a done-criterion names always blocks.
- Root cause of the halt is staged-input defects, not the leaf's contract: `live/design-system/tokens.yaml` declares only `default`/`card` backgrounds while the design-compose-batch compositions bind `base`/`elevated`; no `.astro` Props source exists under any bound `component_root` (`props-unavailable` on every section); writer content lacks `ordered-step-N` H3s (`broken-relation`) and the cta binding shows no action (`action-missing`). The fixture tree already contains a clean all-gates-YES set: `recordings/stage-2/output/` + `family/` (see stage-2's own `_composition-notes.md`: every section YES).
- Criterion hit: done-criterion 5.

**F2 — `unit_specs_path` is emitted as a literal `[workspace]`/`[project]` template in the dispatched handoff.**
- Source: any real dispatch of `composition-maps-finalize` on the three website blueprints — recorded verbatim in `recordings/finalize/handoff.json`: `"unit_specs_path": "/.spec/workspaces/[workspace]/context/writing/[project]/unit-specs/"`. Producer patterns get `interpolatePattern` in `candidatePaths`, but phase `inputs:` values flow verbatim through `effectivePhaseInputs` → `draftHandoff.inputs`; nothing downstream substitutes them (grep over phase-actor/inject-context/validators: no phase-input interpolation).
- Consequence today: `Gate 9`'s CANONICAL_FRAMING check resolves `variant` against specs "at `unit_specs_path`" — a `comp-section-service-area-grid` section in a real composition halts with `CANONICAL_FRAMING_MISSING` because the literal `[workspace]` path does not exist. The recorded run's own notes flag the placeholder (it survived only because no section needed it). The same hole hits every templated phase `inputs:` value, but this leaf introduced the first required-for-a-gate usage.
- Criterion hit: done-criteria 1/5 (the dispatched handoff carries an unusable input); plan D10's claim "skill substitutes at read time" is not true anywhere in code — the recorded run disproves it.

**F3 — `design-create-compositions/SKILL.md` subroutine table still names `ia_pages`.**
- Source: `SKILL.md:111` — `finalize/composition-validator` row lists `output_path, component_map, ia_pages, content_path, ...`.
- Consequence today: the skill's own dispatch table advertises the removed key; a child handoff drafted with `ia_pages` is rejected by admission (`ia_path` required, `ia_pages` undeclared) — the exact #277 failure shape this leaf removes. Doc table on a surface this leaf owns.
- Criterion hit: draft contract item 2 ("`ia_path` throughout the composition prep and finalize boundary ... and its callers"); missing doc pointer consequence is a real rejected handoff, not just stale prose.

**F4 — `existingHandoff.route` is not considered when selecting the draft's receiving manifest.**
- Source: `draft()` computes `draftRoute` as `overlay.route ?? phase.route`, but `draftHandoff.route` resolves as `overlay.route ?? existingHandoff.route ?? phase.route` (`applyPassThroughFields`, `createDraftHandoff`). Re-drafting with `--existing-handoff` carrying a different route emits a handoff admission validates under `existing.route` while required keys were computed under `phase.route`.
- Consequence today: on any skill whose two routes have different first-entry manifests (the #277 shape), a re-draft under an existing handoff with a stale route yields drafts that again fail admission or report the wrong required set — the residual path of the defect this leaf removes (plan R4 explicitly acknowledges stale-route handoffs surviving).
- Criterion hit: done-criterion 2 (parity) via the `--existing-handoff` path.

### Nits

- N1 — `meta.json`'s `source_revision` (`4e261c0d…`) is an orphaned pre-rebase commit, not in branch history. The session ran on the pre-rebase driver; the only product diff (composition-validator.md conflict resolution) was the planned merge of `--mockup` prose, so the recording stays representative. Deferred: re-recording costs a live session and adds no new evidence.
- N2 — `recordings/finalize/meta.json` has no `wall_ms`/`expected_child` (driver failed before full meta write; hand-written afterward). Cosmetic.
- N3 — `.claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts:219` still stages `ia_pages` for the stage-2 recording; rerunning that driver against the renamed contract would fail admission. Pre-existing staleness outside this leaf's diff; a future stage-2 re-record hits it.
- N4 — `implementation/report.md` absent; log evidence is scattered across check files. Process gap only — verification was independently reproducible.

## Verdict

`fix` — F1 alone blocks (a done-criterion's named outcome is not met by the recorded proof); F2/F4 are real reachable contract defects on paths this leaf's diff created or claims to close.
