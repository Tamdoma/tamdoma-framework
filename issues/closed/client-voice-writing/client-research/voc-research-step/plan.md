# Plan: voc-research-step

Worktree `issues/worktrees/voc-research-step`, base `d112fde3a` (= origin/main). Debate: no. Built from brief.md, design.md, readiness.yaml and live surfaces.

## Decisions

- **D1 Skill.** New skill `write-research-voc` (the chart name). Frontmatter copies `arch-discover-providers`:
  - `model: claude-opus-5-5`, `effort: medium`, `context: fork`, `argument-kind: handoff`, tools `Read, Write, Bash, WebSearch, WebFetch`, ten `inject-context` page lines.
  - Required input `business_data_path`. Optional `refresh: boolean` (operator-asked refresh).
  - `produces`: key `voc_research_path`, `output_path_pattern: /.spec/shared/business/voc/research.md`, format markdown.
  - `routes:` holds only `default`. Route `local`, `facts/local.md` and LBW `route: local` belong to local-area-facts.
  - `libraries` points at `_shared/libraries/r0-intel-method/voc-mining.md`.
  - The body names source types (client reviews, competitor reviews, forums, Q&A, market listings). It names no tool (no blepsis, DataForSEO or Maps selectors). Outside reads follow orchestrator.md Browser Access tiers (:65-73) through `connectors/browser-automation`.
  - A `write-` prefix gets no principles file (context-build.ts:242-247 finds no `principles-write.md`). Accepted, nothing added.
- **D2 File format.** `voc/research.md` is YAML frontmatter plus a short readable body. voc-mining.md is the one method file that defines it:
  - `scope: {offer, audience, market, sources[]}`, `built: <ISO date>`, `route: default`
  - `sources_tried[]: {source, url, result: found|none|blocked, reason}`
  - `entries[]: {quote, source_url, context, retrieved, source_tag: client|competitor|market, bucket: pains|desired_outcomes|tried_before|triggers|objections}`
  - Only verbatim quotes. No inferred entry. voc-mining.md:76 (inferred phrasing is a hypothesis, never a quote) stays word for word.
- **D3 Check script.** `.claude/skills/write-research-voc/scripts/check-voc-research.ts <path>`. It parses with js-yaml into typed records.
  - Exit 0 and prints `usable` when entries are present and valid.
  - Exit 0 and prints `empty` when `entries` is empty and `sources_tried` is non-empty, each with a reason.
  - Non-zero with a named error for a missing file, a bad field, an unknown tag or bucket, a non-https URL, or an empty entry list with no `sources_tried`.
  - The skill exit check, website prep and the landing writer all call this one script. Its tests live in `.claude/hooks/tests/voc-research-check.test.ts` so selftest runs them.
- **D4 Run steps.**
  1. Read `research.md` if it exists. Compare its `scope` with the folder's current offer, audience and market (model judgment). Decide `build`, `reuse` or `refresh`. `refresh: true` forces refresh.
  2. On reuse, write nothing to the business folder.
  3. On build or refresh, write the draft to the run's log folder and run the check on it.
  4. Write `research.md` with one Write only after the check passes, so the old file stays until the new one is complete.
  5. Log `research_decision: build|reuse|refresh` and the reason.
  - The dispatch handoff declares `outputs.business_paths: ["/.spec/shared/business/voc/research.md"]`. Admission validates it against `produces` (business-output-authority). hook-state-tracking.ts:69 confirms the window takes it from the handoff.
- **D5 Website prep.** New Step 0b "Resolve Customer Words" in `write-content/subroutines/prep/extract-unit-specs.md`, after Step 0:
  - Run the check on `<business_data_path>/voc/research.md`.
  - `usable`: every spec gets `inputs.voc.research_path`.
  - Missing or `empty`: `HALT: NO_CUSTOMER_WORDS`, no spec written, unless the handoff carries `inputs.no_customer_words_approval`. With approval, the log records it and research stays out of `source_paths`.
  - Step 2.6b allowed fields gain `voc.research_path` and `voc.no_customer_words_approval`.
  - `init-manifest.md` sets `source_paths` = `voice.sources` plus `voc.research_path` when present. The write-batch read lane (`batch.reads`, `read_business_paths`) needs no change because it already reads `source_paths`.
  - `write-content/SKILL.md` gains optional input `no_customer_words_approval`.
- **D6 Landing writer.** In `write-draft-landing-copy`:
  - Optional `voc_data` is replaced by required `voc_research_path` and optional `no_customer_words_approval`.
  - `business-data-discovery.md` gains a row `VOC research | voc/research.md | voc_research_path`.
  - `skill-dependencies.yaml` gets `voc_research_path` with `producer_skill: write-research-voc` (generated), plus manual `canonical_paths` and `shared_business_mode: exact`. `business_data_path` keeps `producer_skill: null`.
  - Step 2 runs the D3 check. `usable` means read the file whole. Missing or `empty` means `HALT: NO_CUSTOMER_WORDS` unless approval is present.
  - All inference wording is removed: SKILL.md Step 2 "If voc_data NOT provided", the Subroutines row "or infer from context", voc-research-synthesis.md:16-17,25 and its "inferred VOC data" warning, and voc-phrases.md :5, :73, :78, :82, :86.
  - Testimonials come only from `customers/testimonials.md`.
- **D7 Blueprints.** In LBW, NBW, ECOM and landing:
  - Insert phase `info-gathering-research` right after `info-gathering`: skill `write-research-voc`, `route: default`, actor agent. `checkpoint: false` on the 3 websites, `true` on landing.
  - Move the website `extension_points` `after_phase` for `journey-strategy-buildout` to `info-gathering-research`.
  - Update Phase Index rows, Metadata complexity count, extension prose, and add a Phase section for the new phase.
  - Phase 1 text: the operator supplies inputs, or the agent fills them when the operator asks.
  - Trees: LBW `media/testimonials.md` becomes `customers/testimonials.md`. Landing drops owner-written `voc/testimonials.md`. `voc/research.md` is listed as produced by the research phase. Landing Recommended Files and Phase 2a inputs follow.
  - PCC: keep id `PCC-<X>-002`, move its from-phase to `info-gathering-research` and rename it `*-research-ia-handoff` (landing `landing-research-copy-prep-handoff`). Add `PCC-<X>-002A` for info-gathering→info-gathering-research. No renumbering.
- **D8 Gate text.** The `user-phase-gate.ts` header (1-15) and message say the operator supplies inputs, or asks the agent in the main session to fill them. Skills still do not run in a user phase. No test greps the old message.
- **D9 Other consumers.**
  - domain-routing.md:54 drops "VOC research" from landing copy.
  - R0 `harvest-surfaces.md`: when `voc/research.md` exists, read it whole, carry its entries with their tags, and harvest only what it lacks.
- **D10 Index-free tests (criterion 8).**
  - Add `blueprintPhaseIndex(blueprint, phase): number` and `blueprintPhaseAfter(blueprint, phase): string` to `.claude/hooks/tests/harness/state-fixtures.ts`. Both read the repo blueprint through `parseBlueprintPhases` and throw when the phase is absent.
  - Every literal phase index, phase count or next-phase name for the 4 blueprints in tests is replaced by these helpers.
  - skill-effort-pins.test.ts drops `pins.length` (92) and the `{high, low, medium}` count literal and keeps the per-skill sets.
  - reference-index.md:5 drops "93 skills".
  - `AssignmentBasis` gains `{ kind: 'operator-2026-10-07'; decision: 'voc-research' }` with an `EFFORT_ORACLE` row for `write-research-voc` (opus-5-5/medium).
- **D11 Live runs.** New driver `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-research.ts`. Its `--case build+reuse+refresh|empty` follows the capture-website pattern: `launchSkillSession`, `checkChildTier`, `createReplayConsumer`, and the standing rules listed under Restart boundaries. Recordings go to `fixtures/client-voice-spine/research/<case>/`.
  - C1 `build+reuse+refresh` on the website fixture (Hollow Brook PT). Refresh edits the offer in the consumer's business folder between sessions.
  - C2 `empty` on a new invented-niche FIXTURE business under `fixtures/client-voice-spine/research/empty-business/`.
  - C3 `capture-website.ts --case happy+stop+neutral+no-voc+no-voc-approved`, seeded with C1's `research.md`.
  - C4 `capture-landing.ts --case happy+stop+neutral+no-voc+no-voc-approved`. happy runs real research on the landing fixture first.
  - Two spare consumers for reruns after a code fix. Total 6, the grant count.
- **D12 Spine.** Stage 2 becomes a real replay of C1/C2:
  - child tier opus-5-5/medium proven from the child transcript
  - the real check script returns `usable` (C1) and `empty` (C2)
  - handoff `business_paths` admitted by real validation against the real SKILL `produces`
  - no `client`-tagged entry for the invented business
  - reuse has no Write/Edit to research.md and identical bytes
  - refresh has exactly one Write, after the check Bash call, and a changed `scope`
  - empty has `sources_tried` with reasons
  
  Stage 3 gains a research entry from C3:
  - `source_paths = [brand/voice.md, voc/research.md]`
  - the batch create lane carries it and pretool-read allows it
  - no-voc halts with no spec
  - no-voc-approved has research absent and the approval logged
  
  The stage-2 `test.todo` (:353-355) is removed and the stage-3 todo text drops this leaf. No diagnostic stand-in exists to delete.

## Read first

1. `docs/reference-index.md`, `.claude/skills/AREA.md`, `learnings/LESSONS.md` (lessons 75, 85/176, 105, 165, 168, 172, 178, 179)
2. Leaf `brief.md`, `design.md`, `readiness.yaml`
3. `.claude/skills/arch-discover-providers/SKILL.md` (template)
4. `.claude/skills/_shared/libraries/r0-intel-method/voc-mining.md`, `.claude/skills/test-audit-journey-strategy/subroutines/r0/harvest-surfaces.md`
5. `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` (Step 0 :97-115, 2.6b :213, voice blocks :328/:413/:513), `prep/init-manifest.md`
6. `.claude/skills/write-draft-landing-copy/SKILL.md` and `subroutines/prep/voc-research-synthesis.md`, `subroutines/extraction/voc-phrases.md`
7. `.claude/skills/_shared/business-data-discovery.md`, `.claude/workflow/skill-dependencies.yaml`
8. The 4 blueprints (`workspaces/website/blueprints/{local-business,national-brand,ecommerce}-website.md`, `workspaces/landing-pages/blueprints/advertising-landing-page.md`)
9. `.claude/workflow/scripts/contracts-verify.ts:417-454`, `.claude/hooks/infrastructure/enforcement/rules/user-phase-gate.ts`
10. `.claude/hooks/tests/client-voice-spine.test.ts`, `fixtures/client-voice-spine/scripts/capture-website.ts` (seedConsumer :254, prepHandoff :319), `capture-landing.ts`
11. `.claude/workflow/scripts/lib/session-trace.ts:197-213`, `lib/satellite-replay-consumer.ts`
12. `.claude/workflow/orchestrator.md:65-73`, `.claude/skills/_shared/subroutines/connectors/browser-automation.md`

## Interfaces

- `check-voc-research.ts <path>` → stdout `usable` | `empty`, exit 0. Otherwise a named error on stderr and exit 1.
- Handoff for the research phase: `inputs.business_data_path`, optional `inputs.refresh`, `outputs.business_paths: ["/.spec/shared/business/voc/research.md"]`.
- Website spec: `inputs.voc.research_path` (when usable). Prep handoff: optional `inputs.no_customer_words_approval: {by, date, reason}`.
- Landing handoff: `inputs.voc_research_path`, optional `inputs.no_customer_words_approval`.
- Halt code `NO_CUSTOMER_WORDS` (website prep and landing writer).
- Log field `research_decision: build|reuse|refresh` plus `reason`.
- Test helpers `blueprintPhaseIndex(blueprint, phase): number`, `blueprintPhaseAfter(blueprint, phase): string`.

## Units

### Wave 1

- **U1 Skill, format, check, effort pin** (criteria 2, 3, 7, 8 partial)
  - Owns:
    - `.claude/skills/write-research-voc/**` (SKILL.md, kit/quickref.md, subroutines for default route, scripts/check-voc-research.ts)
    - `_shared/libraries/r0-intel-method/voc-mining.md`
    - `.claude/hooks/tests/voc-research-check.test.ts`
    - `contracts-verify.ts` (basis + oracle row)
    - `.claude/hooks/tests/skill-effort-pins.test.ts`
    - `docs/reference-index.md`
    - `.claude/skills/AREA.md`
  - Shared resource: none. Prereqs: none.
  - Fail-first: the check test fails before the script exists, then covers usable, empty-with-reasons, empty-without-reasons, bad tag, bad bucket, missing field and non-https URL.
- **U2 Index-free tests** (criterion 8)
  - Owns:
    - `.claude/hooks/tests/harness/state-fixtures.ts`
    - phase-actor, user-phase-gate, business-write-process, hook-state, handoff-resolver and validate-photo-intake (C4 uses `blueprintPhaseAfter`)
    - every other test that holds a literal index, count or next-phase name for the 4 blueprints (the grep found 17 files, including parallel-with-phase-flow, refine-writer-sync-gate, validate-parallel-execution, validate-phase-sequence and verification-gates)
  - Shared resource: none. Prereqs: none.
  - Proof: in a scratch worktree, insert a dummy non-checkpoint phase into all 4 blueprints and the touched files stay green. `grep` shows no literal index for these blueprints remains.

### Wave 2

- **U3 Landing writer** (criteria 4, 5)
  - Owns:
    - `.claude/skills/write-draft-landing-copy/**`
    - `.claude/skills/_shared/business-data-discovery.md`
    - `.claude/hooks/tests/landing-writer-context.test.ts`
  - Shared resource: none. Prereqs: U1 (check script path and halt contract).
  - Test: no inference strings, the discovery row, required `voc_research_path`, testimonials path.
- **U4 Blueprints and phase wiring** (criteria 1, 5, 6, 8)
  - Owns:
    - the 4 blueprints
    - `user-phase-gate.ts`
    - `orchestrator/domain-routing.md`
    - `harvest-surfaces.md`
    - `.claude/workflow/skill-dependencies.yaml` (`bun run generate:deps`, then manual `canonical_paths` and `shared_business_mode: exact` on `voc_research_path`)
    - `blueprint-checkpoint-cadence.test.ts` (landing set gains the phase)
  - Shared resource: none. Prereqs: U1 (skill and oracle), U2 (index-free tests).
- **U5 Website prep** (criteria 3, 4)
  - Owns:
    - `write-content/subroutines/prep/extract-unit-specs.md`
    - `prep/init-manifest.md`
    - `write-content/SKILL.md`
    - `.claude/hooks/tests/website-writer-context.test.ts`
  - Shared resource: none. Prereqs: U1.

### Wave 3

- **U6 Live recording and spine** (criteria 2, 3, 4, 9)
  - Owns:
    - `scripts/capture-research.ts`
    - edits to `capture-website.ts` and `capture-landing.ts` (cases `no-voc`, `no-voc-approved`, research seeding)
    - `fixtures/client-voice-spine/research/**`, the empty-business fixture, re-recorded `website/{happy,stop,neutral,no-voc,no-voc-approved}` and `landing/{happy,stop,neutral,no-voc,no-voc-approved}`
    - `client-voice-spine.test.ts`, `website-writer-voice.test.ts`, `landing-writer-voice.test.ts`
    - a context test for the skill (`.claude/hooks/tests/research-voc-context.test.ts`: voc-mining in context, no tool names in the body)
    - regenerated `context-loading-coverage.md` (`bun run hooks:verify-libraries`) and `checksums.json` (`bun .claude/hooks/scripts/generate-checksums.ts`)
  - Shared resources: grant scratch consumers `.temp/client-voice/voc-research-step/<case>-<pin>` (count 6) and the blepsis Chrome profile (10 tabs).
  - Prereqs: U1-U5 committed. Runs go on the final commit.
  - Model-judged self-test, not committed: run the design's planted entries through a fresh judge. One entry has a quote absent at its URL and one tags a competitor review as `client`. Both must be rejected, and the C1 entries accepted. The result goes in the implement pass artifact.

## Docs

- `docs/reference-index.md`: drop the skill count (U1).
- `.claude/skills/AREA.md`: one line for `write-research-voc` (U1).
- `voc-mining.md`: entry format, the one method file (U1).
- `orchestrator/domain-routing.md:54`: drop VOC research from landing copy (U4).
- 4 blueprints: phase, Phase 1 text, trees, PCC (U4).
- `business-data-discovery.md`: VOC research row (U3).
- `.claude/hooks/tests/context-loading-coverage.md`: regenerated (U6).
- No other human doc changes.

## Proof table

| Criterion | Command | Failure caught | Size | Rerun when |
|---|---|---|---|---|
| 1 phase order, anchor, R0 reuse | `bun test --isolate .claude/hooks/tests/blueprint-checkpoint-cadence.test.ts .claude/hooks/tests/phase-actor.test.ts` plus `bun run contracts:verify` | phase missing or misplaced, checkpoint wrong, unclassified phase, anchor or PCC wrong | seconds | any blueprint or PCC edit |
| 2 real run, reuse, refresh | `bun test --isolate .claude/hooks/tests/client-voice-spine.test.ts -t "stage 2"` on C1 recordings | missing fields, reuse wrote, refresh wrote before the check or more than once | seconds (replay), minutes (capture) | skill or check script change → fresh C1 |
| 3 empty run, stop, approval | `bun test --isolate .claude/hooks/tests/voc-research-check.test.ts` plus spine stage 2 (C2) and stage 3/landing no-voc cases | empty file without reasons accepted, prep or landing writes without approval | seconds | check script, prep or landing writer change |
| 4 research reaches writers | spine stage 3 research entry, `website-writer-context.test.ts`, `landing-writer-context.test.ts`, `bun run contracts:verify` | research absent from source_paths or read lane, landing input unresolved, producer wrong | seconds | prep, init-manifest, discovery or deps change |
| 5 testimonials, no inference | `landing-writer-context.test.ts` plus `grep -rn "infer from context\|voc_data NOT provided\|inferred VOC" .claude/skills/write-draft-landing-copy` empty | inference text or owner-written voc/ input remains | seconds | landing writer or blueprint tree edit |
| 6 Phase 1 and gate text | `grep -n "requires user action\|from user" ` on the 4 blueprints and user-phase-gate.ts, reviewed by hand | stale "user populates" wording | seconds | blueprint or gate edit |
| 7 one method file, no tools | `research-voc-context.test.ts` | tool names in the skill body, voc-mining not loaded, :76 rule dropped | seconds | skill body or voc-mining edit |
| 8 no hand counts | `bun run hooks:selftest` plus the U2 dummy-phase scratch proof plus `bun run contracts:verify` | literal index or count breaks when a phase or pin is added | minutes (~2) | any test helper or pin change |
| 9 spine stage 2/3 recorded | `bun run hooks:selftest` (spine replays real recordings, child tier proven) | hand-patched or stale recordings, wrong tier, todo still present | minutes | any change to a prompt the runs read → fresh run for that case |
| checks | `bun run hooks:parity`, `bun run contracts:verify`, `bun run hooks:typecheck`, `bun run hooks:selftest` | repo checks configured for this leaf | minutes | every commit before handoff |

## Restart boundaries

- Each case (C1-C4) is one consumer and one restart unit. A failed case is rerun alone in a spare consumer after the code fix. Earlier passing cases keep their recordings unless the fix changes a file they read.
- Within a chained case, sessions run in order. A failure mid-chain reruns the whole case. Recordings are never hand-patched (lesson 172).
- C3 and C4 depend on C1's research.md. A fresh C1 means fresh C3 and C4 happy.
- Before each run:
  - `bun install` in the consumer (lesson 105)
  - remove replay tests and fixtures from the consumer (lessons 179 and 2026-10-08)
  - drop `CLAUDE_CODE_SUBAGENT_MODEL`, `CLAUDE_CODE_SUBAGENT_MODEL_FORCE`, `CLAUDE_CODE_EFFORT_LEVEL`, `CLAUDE_PROJECT_DIR`, `TAMDOMA_TEST_SPEC_ROOT`
  - one session per consumer, lease released between sessions
  - no Agent-tool subagents
- Log paths use the `YYYY-MM-DD-` prefix (lesson 75).
- A stall past the session timeout is killed and rerun once (lesson 178).
- Cleanup after the last run:
  - delete `.temp/client-voice/voc-research-step/`
  - remove the `~/.claude.json` trust entries under it
  - close the opened tabs via CDP `/json/close/<id>`, then `blepsis stop`
  - record the absence checks from readiness.yaml in the pass artifact

## Credentials

The design names no env variable. Live runs use the operator's Claude Code login and the blepsis profile, both covered by the 2026-10-07 grant. `akrogon status voc-research-step` shows no `Missing:` lines. No blocker.

## Notes for review

- **N1** The design says the pin count goes 93→94. Live is 92 pins (skill-effort-pins.test.ts:147) and reference-index says 93 skills. D10 removes both counts, so the drift has no effect.
- **N2** The brief's line numbers in landing files have drifted. The plan cites live lines.
- **N3** The brief lists landing `voc/testimonials.md` and owner-written `voc/` inputs for removal. `voc/research.md` stays in the landing tree as phase output, not owner input.
- **N4** Bash writes to the business folder stay ungated (business-output-authority N3). The skill uses Write only, and the spine checks that.
- **N5** Website `refine` and `repair` recordings are not re-recorded. They don't read research, so their chain is unaffected.

## Open limitations

- **L1** Representativeness of the quotes is not proven (design).
- **L2** An operator-asked `refresh: true` is not live-proven. Only the scope-change refresh is recorded.
- **L3** The invented empty-case business might still match real quotes. If C2 finds entries, the niche is changed and C2 rerun once. If entries still appear, it is reported as a blocker, not forced.
- **L4** Google and review-site selectors can change. A blocked read shows up as `sources_tried` with `result: blocked`, not as a failure.

## Implementation notes (2026-10-09)

- **IN1 (refines D3)** The check script is called as `bun "$(git rev-parse --show-toplevel)/.claude/skills/write-research-voc/scripts/check-voc-research.ts" <path>`. An invalid or missing file exits 1 with a named error on stderr.
- **IN2 (refines D11, U6)** The standing design forbids Agent-tool subagents for live runs, so A runs the live captures C1-C4 itself. U6 splits into two units. U6a (wave 3, worker) writes `capture-research.ts`, the empty-case fixture business and the new `no-voc`/`no-voc-approved` cases in capture-website and capture-landing. A then runs the captures. U6b (wave 4, worker) writes the replay tests against the committed recordings and regenerates coverage and checksums.
- **IN3 (refines D10)** The dummy-phase proof inserts one non-checkpoint phase right after `project-init` in all 4 blueprints, so every later index shifts, and adds one dummy opus/medium pinned skill. It runs in a scratch worktree and is never committed.
- **IN4 (refines D5, D6)** `no_customer_words_approval` is a string (who approved, when and why, as the operator recorded it), the same shape as the existing `neutral_draft_approval`, in both the website prep handoff and the landing handoff. This replaces the `{by, date, reason}` object in the Interfaces section.
- **IN5 (refines D6)** `voc_research_path` stays a required path input, so `validate-handoff.ts` refuses a landing handoff whose research file is missing before the writer runs. The writer's `NO_CUSTOMER_WORDS` halt and its approval apply to an `empty` research file, the state research leaves when it finds nothing (design Q2-2a). The landing no-voc capture cases seed the recorded `research/empty` file. A missing file is a validator stop that the approval cannot bypass. Mismatch recorded for review: D6's "Missing" branch is unreachable on the landing path.
