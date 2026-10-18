# Plan: landing-copy-sequence

Slot A synthesis (`debate: no` — direct synthesis from brief + design; no positions/rebuttals exist).

## Decisions

- **D1 — Route-selected receiving contracts; SKILL.md stays the whole-skill catalog.** The resolver/admission manifest is selected per route by `resolveReceivingManifest` (dependency leaf): the route's first subroutine's `inputs:` frontmatter, else SKILL.md. Three first entries get manifests:
  - `prep` first entry `subroutines/prep/voc-research-synthesis.md` gains `inputs:` = **required** `campaign_brief_path`, `audience_path`, `conversion_path`, `voc_research_path` (all `type: path`); **optional** `approved_copy_path`, `voice_path`, `testimonials_path`. No `wireframe_path`, no free-text offer fields (the campaign brief carries them).
  - `execution` first entry `subroutines/sections/hero.md` gains `inputs:` = **required** `campaign_brief_path`, `audience_path`, `conversion_path`, `voc_research_path`, `section_sequence_path` (the single section authority); **optional** `approved_copy_path`, `voice_path`, `testimonials_path`.
  - `targeted` route renamed to `apply-change` (the name the mockups-refine writer sync already dispatches, `blueprint:706`, `refine-writer-sync-gate.test.ts:48`). First entry `targeted/apply-change.md` already declares `landing_copy_path`; unchanged.
- **D2 — Explicit wireframe mode is a route (answers "Open for the plan").** New route `wireframe` = `[prep/wireframe-spec, sections/hero, sections/benefits]`. New first-entry subroutine `subroutines/prep/wireframe-spec.md` declares the legacy contract (`required`: `wireframe_path`, `offer_description`, `target_audience`, `primary_pain`, `cta_goal`, `output_path`, `voc_research_path`; `optional`: `brand_voice`, `neutral_draft_approval`, `no_customer_words_approval`), reads `wireframe_path`, and writes `prep/wireframe-spec.md` (ordered sections + per-section specs) in the deliverable prep dir. An entry (route), not a mode input: the live caller shape is orchestrator dispatch choosing a route, exactly like `apply-change`. `default` stays `[4×prep, sections/hero, sections/benefits]`: its contract is the prep contract, and a default run writes its own `prep/section-sequence.md` before sections — self-contained sequence mode.
- **D3 — Producer declaration for the sequence.** `write-draft-landing-copy/SKILL.md` gains `produces: - key: section_sequence_path, output_path_pattern: /.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/prep/section-sequence.md, format: markdown`; `skill-dependencies.yaml` regenerated via `bun run generate:deps`. Draft-side, `section_sequence_path` resolves as a canonical candidate of that dependency entry: present file → RESOLVED, absent file → MISSING naming `section_sequence_path`. This is the criterion-3 mechanism: an execution draft with no prep packet stops at the draft, no session (system rule: producer chain, one authority per shape).
- **D4 — Blueprint binds business paths only.** `advertising-landing-page.md` frontmatter `copy-prep` and `copy-execution` each gain `inputs: { campaign_brief_path, audience_path, conversion_path }` (literal `/.spec/shared/business/...` paths; `interpolatePattern` leaves them). `voc_research_path` and `section_sequence_path` are deliberately NOT bound there: they resolve through producer declarations (shared_business / canonical candidate), the system-rule-4 authority. The prose Phase 2a/2b blocks' **Input** lists are updated to the contract keys; Phase 2b's stale `landing-page-variants.md` output line and action 3's "produce variants" sentence are removed (landing-source correction: the writer ships no variants bundle — sibling consumers' own references stay theirs).
- **D5 — SKILL.md procedure rewrite (minimal).**
  - `inputs:` manifest: unchanged (SKILL.md is the documented fallback catalog; `voc_research_path`/`approvals` stay; `wireframe_path` stays for the wireframe/default context doc).
  - `routes:` gains `wireframe`; `targeted:` renamed `apply-change:`.
  - Step 1: `wireframe_path` check becomes route-conditional — `wireframe`/`default`-legacy callers check `inputs.wireframe_path`; `execution` checks `inputs.section_sequence_path` exists else `HALT: MISSING_INPUT: [section_sequence_path]`; `prep` checks neither.
  - Step 4: "For each wireframe section" → draft each section the authority lists: `inputs.section_sequence_path` (execution/default) or `prep/wireframe-spec.md` (wireframe). Same body.
  - Subroutine catalog table: key columns updated to contract names; `prep/wireframe-spec` row added.
  - `extraction/voc-phrases.md` key column: offer/audience/pain strings → campaign file paths.
  - `sections/hero.md`, `sections/benefits.md` doc tables: `wireframe_spec` row → "the wireframe's matching section spec (route wireframe) or the `section_sequence_path` row (route execution)"; string inputs → file paths; gains `inputs:` frontmatter (hero only, per D1).
  - `prep/*` doc tables: `campaign_brief` → `campaign_brief_path` etc.; `voc-research-synthesis` gains `inputs:` frontmatter per D1; `trust-signal-planner` keeps intra-prep `section_sequence` naming (prep-written file, not a dispatch input).
  - Proper-noun (Step 1.5) and VOC (Step 2) prose updated to file-path inputs; behavior identical.
- **D6 — Capture driver updates (`capture-landing.ts`).**
  - `resetCase` restores the `--case stop|neutral` `fs.rmSync(APPROVED_COPY_REL)` line dropped in the phase-capture migration (old driver `:280`; fixture's `brand/approved-copy.md` now exists, so stop/neutral would no longer refuse — required to keep criterion-5 outcomes).
  - `resetCase` writes `business/goals/conversion.md` from a driver constant (fixture has only `audience.md`; campaign.md already carries the four offer facts).
  - CASES: `prep-missing`, `prep-omitted-value` removed (their MISSING conditions no longer exist: contract drops `wireframe_path`, and free-text keys are gone); `execution-missing` (stages research only → execution draft stops MISSING on `section_sequence_path`) and `wireframe` (direct-mode draft + session) added; `CASE_PIN` updated.
  - `stageSpecs`: `execution-missing` → `[stageSpec('copy-execution')]` with `stageArtifacts: [{from: RESEARCH_SOURCE, to: RESEARCH_REL}]`; `wireframe` handled by a `runDirectStage` helper (below); `happy` unchanged shape.
  - `runDirectStage(consumer, spec)`: writes minimal `.spec` roots itself (root `config.md` + `orchestrator/state.md` + `.spec/workspaces/landing-pages/orchestrator/state.md` with NO blueprint/phase — direct mode must not pick up blueprint context; `resolveDraftBlueprintContext` skips context for `mode: direct` anyway), stages artifacts, writes overlay JSON, spawns the real resolver `draft <skill> --mode direct --workspace landing-pages --project <p> --overlay <file>` (no `--blueprint`/`--phase`), gates on RESOLVED, writes handoff + `validateHandoff` + `seedHookState` + `releaseSessionLease` + `launchSkillSession` — the same order `captureStage` uses. Reuses exported helpers (`writeJson`, `frontmatterFile`, `copyReplacing`, `draftReport`'s argv shape inline since `captureStage` hardcodes `--mode blueprint`).
  - Wireframe source file: committed `landing/wireframe/wireframe.md` staged to `/.spec/workspaces/landing-pages/user/month-end-close-review/wireframe.md` — the recording doubles as the wireframe fixture.
  - `capture_command` in meta already records the real command; usage line updated.
- **D7 — Operator values (recorded overlays) rewritten.** Under `scripts/operator-values/`:
  - `*/copy-prep.json` (happy, stop, neutral, no-voc, no-voc-approved, prep-missing→removed): `inputs` reduced to `{}` + case approvals (`neutral_draft_approval` / `no_customer_words_approval` where already present); no `wireframe_path`, no strings, no `output_path` — everything required resolves from blueprint inputs/producers. "No overlay" in criterion 1 = no overlay-carried input keys.
  - `happy/copy-execution.json`: `inputs: {}`; `happy/copy-verify.json`, `happy/research.json`, `research/research.json`: unchanged.
  - New `execution-missing/copy-execution.json` and `wireframe/wireframe.json` (route `wireframe`, the legacy inputs, staged `wireframe_path`).
- **D8 — Re-record six cases; delete two stale recordings.** Re-run `--case happy+stop+neutral+no-voc+no-voc-approved+execution-missing` then `--case wireframe` (separate consumers are fine; each case reseeds). `landing/prep-missing/` and `landing/prep-omitted-value/` dirs are deleted — they record a stop contract that no longer exists. `landing/research/` (dependency leaf's own fresh capture) untouched. Live run basis: prep 102 s + execution 122 s + research ~325 s + verify ~58 s + five single-stage cases (~20-150 s each).
- **D9 — Limitations kept honest.** (a) `landing_copy_path` producer entry in `skill-dependencies.yaml` stays manual (its `note`/`prerequisite: wireframes_path` is stale; moving it into `produces:` would flip it generated — left for the producer-walk leaf to decide; noted, not fixed). (b) Blueprint references to `landing-page-variants.md` outside the copy-execution block (design-system input `:589`, `:722`, `:747`, `:812`) stay — sibling leaves own those phases' inputs. (c) `sections/hero`'s `inputs:` manifest binds only `execution` — `wireframe`'s first entry is `prep/wireframe-spec`. Hero's doc table documents both modes' section-spec source.
- **D10 — Serial-solo.** Units below: U1 (tests) already landed red and committed (`9157414d9`). U2 skill/blueprint/contract edits, U3 driver + recordings. U2 must land before U3 (recordings exercise the new contract); one unit per wave → A implements serial-solo per implement-issue.

## Read-first paths

- `.claude/skills/write-draft-landing-copy/SKILL.md` — inputs manifest `:22-50`, routes `:51-67`, Step 1 `:160-175`, Step 1.5/2, Step 4 `:200-210`, catalog `:264-273`.
- `.claude/skills/write-draft-landing-copy/subroutines/prep/voc-research-synthesis.md`, `prep/awareness-stage-classifier.md`, `prep/section-sequence-planner.md:48`, `prep/trust-signal-planner.md:11-17`, `sections/hero.md`, `sections/benefits.md`, `extraction/voc-phrases.md`, `targeted/apply-change.md`.
- `.claude/hooks/infrastructure/subroutine-registry.ts:291-310` — `resolveReceivingManifest` (route-first-entry manifest selection).
- `.claude/hooks/infrastructure/handoff-resolver.ts` — `createDraftHandoff` phase-input interpolation `:744-767`, `resolveDependencyEntry` canonical/MISSING `:975-1015`, `draft()` receiving selection `:1094-1101`, CLI `parseCliArgs` `:1172-1221`.
- `.claude/workflow/skill-dependencies.yaml` + `.claude/workflow/scripts/generate-skill-deps.ts` — dependency entries + generator (regenerate after SKILL.md `produces:` lands).
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` — phase YAML `:26-32`, prose Phase 2a `:498-522`, Phase 2b `:532-570`, writer sync `:706`.
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-landing.ts` — CASES `:91`, `copyPrepSpec`/`stageSpecs` `:183-215`, `resetCase` `:232-244`, `recordStage`/`writeMeta` `:279-372`; old `resetCase` stop/neutral removal at git `50babe68` `:280`.
- `.claude/workflow/scripts/lib/phase-capture.ts` — `captureStage`, `writeSpecRoots`, `writeWorkspaceState`, `validateHandoff`, `draftReport` argv `:280-295`.
- `issues/chart/client-voice-writing/fixtures/landing/` (outside-repo fixture source: business + campaign.md).
- `docs/reference-index.md`, `learnings/LESSONS.md` — grounding; applied lessons: routed-subroutine-manifest replacement (the contract fix itself), catalog-row staleness (update catalog + tables with manifest keys), bun-test `./` prefix, checkpoint admission route names.
- Sibling plans for shape precedent: `issues/open/blueprint-walk/receiving-contract-draft/receiving-contract-draft/plan.md`, `.../phase-capture/phase-capture/plan.md`.

## Interfaces

- `resolveReceivingManifest(skill, route)` — consumed unchanged; this leaf's three first-entry `inputs:` frontmatter blocks are the new contract data.
- Route keys: `prep`, `execution`, `wireframe` (new), `apply-change` (renamed from `targeted`), `default` (unchanged list).
- Input keys (new contracts): `campaign_brief_path`, `audience_path`, `conversion_path`, `voc_research_path`, `section_sequence_path` (required per D1); `approved_copy_path`, `voice_path`, `testimonials_path` (optional); `wireframe_path`, `offer_description`, `target_audience`, `primary_pain`, `cta_goal`, `output_path`, `brand_voice`, `neutral_draft_approval`, `no_customer_words_approval`, `landing_copy_path` (route-specific as declared).
- `produces: section_sequence_path` → `skill-dependencies.yaml` entry (pattern `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/prep/section-sequence.md`).
- `captureStage`, `launchSkillSession`, `createReplayConsumer`, `checkChildTier`, `writeJson`, `frontmatterFile`, `copyReplacing`, `seedHookState`, `releaseSessionLease`, `validateHandoff` — consumed unchanged; `runDirectStage` is driver-local.
- Recording shapes: `NN-<label>/{draft-report.json,operator-values.json,session.json,handoff.json,transcript-child.jsonl,captures/}`; stopped stages write `stop.json` + `draft-report.json` + `operator-values.json` only; `meta.json` `stopped:{phase,status,unresolved_fields}`.

## Checklist (waves)

### Wave 1 — U2: writer contract + blueprint (owns skill docs, blueprint phases, skill-deps)

| # | Path | Change |
|---|------|--------|
| 1 | `.claude/skills/write-draft-landing-copy/SKILL.md` | routes `+wireframe`, `targeted→apply-change`; `produces: section_sequence_path`; Step 1 conditional input check; Step 4 sequence/wireframe-spec authority; Step 1.5/2 file-path inputs; catalog keys + wireframe-spec row; handoff table updated. |
| 2 | `.claude/skills/write-draft-landing-copy/subroutines/prep/voc-research-synthesis.md` | `inputs:` frontmatter (prep contract); doc table keys → paths. |
| 3 | `.claude/skills/write-draft-landing-copy/subroutines/sections/hero.md` | `inputs:` frontmatter (execution contract); doc table sequence/wireframe-spec split. |
| 4 | `.claude/skills/write-draft-landing-copy/subroutines/prep/wireframe-spec.md` | NEW: frontmatter (wireframe contract) + procedure writing `prep/wireframe-spec.md`. |
| 5 | `.claude/skills/write-draft-landing-copy/subroutines/{sections/benefits,extraction/voc-phrases,prep/awareness-stage-classifier,prep/section-sequence-planner,prep/trust-signal-planner}.md` | doc tables → new keys only. |
| 6 | `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` | `inputs:` on copy-prep/copy-execution; prose 2a/2b input lists; drop `landing-page-variants.md` from 2b output + variant action. |
| 7 | `.claude/workflow/skill-dependencies.yaml` | `bun run generate:deps` after SKILL.md `produces:` lands. |

### Wave 2 — U3: capture driver + six re-recordings (owns driver, operator-values, landing/* recordings)

Depends on U2 (the new contract must exist for the runs to exercise).

| # | Path | Change |
|---|------|--------|
| 8 | `capture-landing.ts` | resetCase brand removal + conversion.md constant; CASES/CASE_PIN/stageSpecs; `runDirectStage`; usage text. |
| 9 | `scripts/operator-values/{happy,stop,neutral,no-voc,no-voc-approved,execution-missing,wireframe}/*.json` | contract-minimal overlays. |
| 10 | `landing/wireframe/wireframe.md` | committed wireframe source for the direct-mode case. |
| 11 | `landing/{happy,stop,neutral,no-voc,no-voc-approved,execution-missing,wireframe}/` | re-recorded via `capture-landing.ts` (`akrogon run-check`); `landing/{prep-missing,prep-omitted-value}/` deleted. |

## Docs

Affected docs (one line each):
- `write-draft-landing-copy/SKILL.md`, its subroutines, kit `quickref.md` — contract text itself.
- `advertising-landing-page.md` — phase input/output declarations (the blueprint).
- `.claude/docs/llm-context.md` `:68` — skill one-liner; unchanged (still accurate).
- `domain-routing.md` `:54` — routing row; unchanged (still accurate).
- No other doc affected: orchestrator.md names the skill generically; the mockups-refine writer-sync prose already says `route: apply-change`.

## Acceptance criteria → tests/evidence

| # | Criterion (brief) | Proof observation | Command / test | Size | Rerun trigger |
|---|-------------------|-------------------|----------------|------|---------------|
| 1 | Resolver drafts for copy-prep and copy-execution pass admission with no wireframe and no overlay | `landing/happy/02-copy-prep/draft-report.json` + `03-copy-execution/draft-report.json` show `status: RESOLVED` with zero `user_overlay`-sourced input keys and no `wireframe_path`; `phase-capture`'s `validateHandoff` ran (session exists ⇒ admission passed). Contract level: `landing-writer-contract.test.ts` asserts receiving manifests and `validateHandoffSchema` passes/fails by route. | `bun test ./.claude/hooks/tests/client-voice-spine.test.ts -t 'landing copy sequence contract'` + `bun test ./.claude/hooks/tests/landing-writer-contract.test.ts` | seconds (replay); recorded live: minutes | contract, blueprint inputs, or skill-deps change |
| 2 | Fresh real prep+execution captured from drafts writes the sequence and landing deliverables, every sequence section drafted, VOC/voice refusal+approval behavior kept | `landing/happy/02-copy-prep` + `03-copy-execution` session/captures/artifacts: `prep/section-sequence.md` exists, `landing-page.md`+legal+field-mapping exist, every `## ` section non-blank and non-placeholder in sequence order (existing test); stop/neutral/no-voc/no-voc-approved re-recording outcomes (`landing-writer-voice.test.ts`). | `bun test ./.claude/hooks/tests/client-voice-spine.test.ts` (existing 'every section in section-sequence.md' + tier tests) + `bun test ./.claude/hooks/tests/landing-writer-voice.test.ts`; live: `akrogon run-check --name capture-happy -- bun scripts/capture-landing.ts --case happy` | replay seconds; capture hours-scale (~10 min) | writer skill or capture machinery change |
| 3 | Execution without the section sequence halts naming the missing input | `landing/execution-missing/01-copy-execution/draft-report.json` `status: MISSING`, `missing_fields` contains `section_sequence_path`; `meta.json stopped.unresolved_fields` same; no `session.json` written. | `bun test ./.claude/hooks/tests/client-voice-spine.test.ts -t 'execution-missing'` | seconds (replay); recorded live | producer declaration or contract change |
| 4 | A direct call in explicit wireframe mode still drafts from the wireframe | `landing/wireframe/01-wireframe/draft-report.json` RESOLVED; `draft_handoff.mode: 'direct'`, `route: 'wireframe'`; recorded session + `landing-page.md` + `prep/wireframe-spec.md` artifacts. | `bun test ./.claude/hooks/tests/client-voice-spine.test.ts -t 'wireframe'` | seconds (replay); recorded live ~2 min | route map or wireframe-spec subroutine change |
| 5 | Recorded stop, neutral and no-voc cases keep their outcomes | Re-recorded `landing/{stop,neutral,no-voc,no-voc-approved}` show `MISSING_VOICE_SOURCE`, neutral prep deliverables + approval log, `NO_CUSTOMER_WORDS`, no-voc-approved deliverables + approval log — same as committed tests expect. | `bun test ./.claude/hooks/tests/landing-writer-voice.test.ts` | seconds (replay); recorded live ~5 min total | voice/VOC gates change |

## Planned tests — red evidence (recorded before product code)

- `landing-writer-contract.test.ts` (new, 8 tests) — `check landing-writer-contract-red: 1` (`implementation/check-landing-writer-contract-red-1792282465706-2674118.log`): prep/execution admission fails `Missing required input: wireframe_path …`; `phase-route-unknown: route wireframe … (declared: default, prep, execution, targeted)`.
- `apply-change-routes.test.ts` (+1 case) — `check apply-change-routes-red: 1` (`implementation/check-apply-change-routes-red-1792282467409-2674907.log`): `apply-change` resolves `[]` for write-draft-landing-copy; `targeted` still validates (pre-rename).
- `client-voice-spine.test.ts` (+4 tests, 1 updated) — `check spine-landing-drafts-red: 1` (`implementation/check-spine-landing-drafts-red-1792282472369-2676609.log`): `ENOENT draft-report.json` for `execution-missing`/`wireframe` (recordings don't exist yet).
- `landing-writer-context.test.ts` (+wireframe spec check, route list swap) — `check landing-writer-context-red: 1` (`implementation/check-landing-writer-context-red-1792282474334-2677398.log`): `route wireframe`/`apply-change` injector exits nonzero, `prep/wireframe-spec` section absent.

Committed: `9157414d9` (tests only, with `Test-Change` trailers).

## Verification commands (merge)

`checks.cheap` (`bun run framework:verify:cheap` chain: bun install + `akrogon guard own-modules` + verify:cheap) — named by `merge_covers`. No leaf-added merge_checks; the brief names none.
