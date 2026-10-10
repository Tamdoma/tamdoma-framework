# Plan: landing-writing-brief

Synthesis by slot A, debate off (`debate: "no"`). Built directly from `brief.md`, `design.md` and the live worktree at `b2a54c474`.

## Read first

1. `.claude/skills/write-draft-landing-copy/SKILL.md` (frontmatter `libraries`, `context_loading`, `routes`, body Steps 1-9, Validation Checklist, Quality Criteria, Tone & Style, Key Formulas).
2. `.claude/skills/write-draft-landing-copy/subroutines/sections/hero.md` (output format :83-95, headline rules :44-49).
3. `.claude/skills/_shared/scripts/context-build.ts:213-246` (principles, quickref, library selection by route) and `inject-context.ts` header.
4. `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md:22-36, 213, 444-516, 1314`.
5. `.claude/workflow/scripts/lib/session-trace.ts:109-230` (`buildArgv`, `launchSkillSession`, `checkChildTier`).
6. `.claude/workflow/scripts/lib/satellite-replay-consumer.ts:98-175` (`acceptConsumerTrust`, `createReplayConsumer`).
7. `.claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts` and `.claude/hooks/tests/composition-spine.test.ts` (recording layout, tier replay, labelled stages).
8. `.claude/workflow/scripts/run-batch-lane-trace.ts:491, 613` (effort env drop, lease release between sessions).
9. `.claude/hooks/infrastructure/effort-guard.ts:128-130` (`availableModels`).
10. `.claude/skills/test-verify/SKILL.md:104-106` and `subroutines/verify/content-writing-coverage.md` (copy-verify = route `writing`).
11. Fixture: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/client-voice-writing/fixtures/landing/` (README, campaign.md, business/).
12. `learnings/LESSONS.md:81` (no leaf slug in script output paths), `:85` (`--isolate` selftest is authoritative), `:39` (verbatim test assertions break on doc rewrites).

Gap: `docs/reference-index.md` has no writing-lane entry beyond the skills AREA link. No missing resource blocks this plan.

## Credentials

The design names no credential variable. `akrogon status landing-writing-brief` prints no `Missing:` line. Live runs use the operator's Claude Code login under grant `readiness.yaml` grants[0]. No blocker.

## Decisions

- **D1 Unbind the formula library.** Remove `libraries:` and `context_loading:` from SKILL.md frontmatter, and the Wiebe binding from `kit/quickref.md`. The skill becomes `no_libraries`. The References section line to the library goes. The file itself stays; copy-gates-cleanup deletes it.
- **D2 Delete three subroutines.** `framework/rule-of-one.md`, `validation/rule-of-one.md`, `validation/seven-sweeps.md`. Their Subroutines-table rows, route entries and blueprint mentions go with them.
- **D3 Routes.** `execution: [sections/hero, sections/benefits]`. `default: [prep/voc-research-synthesis, prep/awareness-stage-classifier, prep/trust-signal-planner, prep/section-sequence-planner, sections/hero, sections/benefits]`. `prep` and `targeted` unchanged. Hero must sit in the execution route so the page-title instruction reaches the real copy-execution dispatch.
- **D4 Writer brief.** One `## Writer brief` section in SKILL.md body replaces Core Philosophy, Step 3, the formula bullets of Step 4, Step 5, Step 6, the Validation Checklist mechanics, Quality Criteria, Tone & Style and Key Formulas. It states, with no counts, bans or formulas:
  1. Voice: read `/.spec/shared/business/brand/approved-copy.md` whole first, then `/.spec/shared/business/brand/voice.md` whole. Approved copy wins on tone. Lines marked exact wording are used word for word when used. The approval line at the top of each file names approver, date and scope. Newer owner direction supersedes older. Intake forms never count as approved.
  2. Customer words: use customers' own words only from sourced quotes in the business records (testimonials, research), as recorded.
  3. Wiebe's voice-of-customer method in a few sentences: learn how customers describe the problem, the outcome they want, what they tried, what made them act and what held them back, and let those words shape the headline, proof and objections.
  4. Page job: sell the campaign's one offer to its one audience and ask for the one CTA action from the handoff.
  5. Facts only from records: every number, name, price, result and claim comes from the business records or the handoff. No record, no claim.
  6. Clear sentences a busy reader understands on first pass.
  Step 4 keeps the section list (hero, benefits, proof, form, objections, final CTA) as structure only. Steps 0, 1.5, 2, 7, 8, 9 stay; Step 4's form "3-5 max" count goes; Step 1's "(Rule of One)" wording becomes "names one audience". Frontmatter `description` is rewritten to the same stance.
- **D5 Voice stop.** SKILL.md Step 1 (runs for `prep`, `execution` and `default`, not `targeted`) checks for the two voice files. When neither exists it halts with `HALT: MISSING_VOICE_SOURCE` before any prep or drafting output, unless the handoff carries `inputs.neutral_draft_approval` (string: approver and date as the operator recorded them). With that input it writes a plain neutral draft and records the approval in the log. Add `neutral_draft_approval` to `inputs.optional`.
- **D6 Hero page title.** `sections/hero.md` drops PAS, the "Finally," pattern, word caps, the first-person button rule and the "I Want To" test, and replaces the `rule_of_one` input with the handoff's offer, audience and CTA goal. It emits `**Page Title:**` above `**Headline:**` under one sentence: the page title names the offer's main concepts and entities, not necessarily exact match, and is persuasive. The Headline field (the hero H1), its position and its proper-noun line stay. D6 reads "H1 unchanged" as the field and its role. The formula rules on it go under criterion 2.
- **D7 Other subroutines lose mechanics, keep their job.**
  - `sections/benefits.md`: drop Even If, the feature/benefit/transformation table, the specificity replacements and invented numbers. Keep: write benefits of the offer from records in the client's voice, most important first, proper-noun line.
  - `prep/awareness-stage-classifier.md`: drop the point questionnaire, tie-break math and the named-author framing. Keep: decide one awareness stage and the offer commitment from the campaign inputs, recommend Short or Long with a reasoning trace, same output path and block.
  - `prep/section-sequence-planner.md`: drop PAS / Why-Try-Buy references and the "agitate" step name. Keep: default Short and Long sequences as section lists, campaign adaptations, same output.
  - `prep/trust-signal-planner.md`: keep as is except wording that frames proof as conversion mechanics. Path lines stay (testimonials path belongs to voc-research-step).
  - `extraction/voc-phrases.md`: drop the Quality Check good/bad lists (emotional, sensory, visceral). Leave the "If VOC Data NOT Provided" branch (see N1).
  - `targeted/apply-change.md`: replace "Load the shared Copyhackers methodology library" and "Preserve the Rule of One" with "Follow the Writer brief in SKILL.md" and "Preserve the one offer, audience, CTA goal and wireframe section contract".
  - `kit/landing-page-copy.template.md`: drop the Rule of One table, "Twist the knife", "even if" headlines and the 7 Sweeps checklist. Add `### Page Title` to the Hero Section (see N5).
- **D8 Blueprint repair** (`advertising-landing-page.md`): :213 "Joanna Wiebe-informed copy system" becomes "client-voice copy system". Phase 2b: Purpose drops PAS / Why-Try-Buy, Input adds `brand/approved-copy.md` above `brand/voice.md`, Subroutines lists `sections/hero.md` and `sections/benefits.md`, Actions 6-7 (Rule of One twice, Seven Sweeps) go. Tier 3 `validation/rule-of-one` row goes. Phase 2a input list stays (voc-research-step).
- **D9 Coverage file.** Regenerate `.claude/hooks/tests/context-loading-coverage.md` with `bun run hooks:verify-libraries`. Never hand-edit.
- **D10 Committed injector test** `.claude/hooks/tests/landing-writer-context.test.ts`. It calls `buildContext` for `write-draft-landing-copy` on routes `prep`, `execution`, `default`, `targeted` with a minimal handoff and reads SKILL.md body. It asserts absence of: `joanna-wiebe-methodology`, `framework/rule-of-one`, `validation/rule-of-one`, `validation/seven-sweeps`, the website-writing-brief criterion 1 names (SPO, Trojan Horse, Russian Doll, Citation Nugget, Entity Anchoring, Bursty, Token Proximity, Simulated Specificity, Double Duty, "45 words", "21+ words", vectorized, "12 principles"), the formula markers (Rule of One, Sweep, `\bPAS\b`, "Even If", "I Want To", "twist the knife", "best friend"), and any word-count cap (`/\b\d+(\s*[-–]\s*\d+)?\s+words?\b/i`). It asserts the execution context contains the `sections/hero` document with a Page Title field. Token checks match case-insensitively on whole tokens. They test absence, not wording.
- **D11 Live runs.** Driver `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-landing.ts --case <happy|stop|neutral>`. Per case:
  - Consumer: `createReplayConsumer('.temp/client-voice/landing-writing-brief/<case>-sonnet-5-5-high')` on a clean committed tree. Then delete `CLAUDE_CODE_SUBAGENT_MODEL`, `CLAUDE_CODE_SUBAGENT_MODEL_FORCE` and `CLAUDE_CODE_EFFORT_LEVEL` from the env applied to `process.env`. The consumer settings list `claude-sonnet-5-5` and `claude-opus-5-5` in `availableModels`.
  - Seed: copy `fixtures/landing/business/` to `<consumer>/.spec/shared/business/`. Copy `campaign.md` to `.spec/shared/business/campaigns/brief.md` (the blueprint's campaign brief path). Pass its four values as handoff inputs. `stop` and `neutral` omit `brand/approved-copy.md`; the fixture has no voice.md. `neutral` adds `neutral_draft_approval`.
  - Sessions, one at a time, lease released between: `happy` runs copy-prep (route `prep`), then copy-execution (route `execution`, `wireframe_path` = the prep `section-sequence.md`), then copy-verify (`test-verify` route `writing`, pin claude-opus-5-5/medium). `stop` and `neutral` run copy-prep only. Prep's manifest requires `wireframe_path`; pass the campaign brief path and record it (N8).
  - Record into `.claude/hooks/tests/fixtures/client-voice-spine/landing/<case>/`: `meta.json` (capture command, source revision, date, pins), session record, hook captures, child transcripts, handoffs, deliverables and logs. Paths derive from `--case`, never from the leaf slug (lesson :81).
- **D12 Spine.** At implement time run `git show origin/main:.claude/hooks/tests/client-voice-spine.test.ts`.
  - If absent, create it with the six-stage table from design.md. Stage 4 has one entry per lane. Every stage or lane whose owner has not merged is a `test.todo('<stage>: blocked, owner <leaf> not merged')`, reported, never passed. No diagnostic stand-ins are created.
  - If present, replace the landing stage-4 todo or stand-in with the real case, and delete any diagnostic stand-in for it.
  - The landing stage-4 replay asserts:
    1. `checkChildTier` passes for each writer dispatch at claude-sonnet-5-5/high and for copy-verify at claude-opus-5-5/medium.
    2. The recorded execution child transcript (the real injected context) contains none of the D10 absent tokens.
    3. Every section named in the recorded `section-sequence.md` has a non-placeholder section in `landing-page.md`.
    4. The hero has a Page Title line distinct from the Headline line.
    5. The recorded copy-verify log reports PASS.
  - Stage 4 landing consumes the prep packet recorded in the same capture. Stages 1-3 stay blocked until their owners merge.
- **D13 Stop replay** `.claude/hooks/tests/landing-writer-voice.test.ts`.
  - `stop` recording: the child returns `MISSING_VOICE_SOURCE`, and no prep deliverable exists in the recorded artifacts.
  - `neutral` recording: prep deliverables exist, and the log names the approval.
  - Tier check on both.
- **D14 Model-judged check** (implementing seat, recorded in the implementation report, not committed). Known-acceptable: the happy-run `landing-page.md` sounds like `approved-copy.md`, sells the free month-end close review to the one audience and invents no number absent from `business/info.md`, `campaign.md` or `testimonials.md`. Known-unacceptable: a planted draft in the old formula (second person every sentence, "even if" benefits, fragments, an invented "47%") must be rejected by the same rubric. Approved exact-wording lines, where used, are compared byte for byte. Unproven: conversion performance.
- **D15 Fail-first.** No existing test asserts a removed rule (`grep` found none outside recordings), so no test is deleted. Before D1 lands, `landing-writer-context.test.ts` runs red on the current tree (Wiebe library and Rule of One present). Record that output, then green after D1-D7. One deliberate break after green: re-add the library to `context_loading.always` locally, see red, revert.

## Notes for review

- **N1** The `extraction/voc-phrases.md` "If VOC Data NOT Provided" inference branch is not in this leaf's owned mechanics. The design's exclusion list names only the SKILL.md inference lines and `voc-research-synthesis.md`. The branch conflicts with the sourced-quote rule, and no leaf names it. The writer brief governs at runtime: inferred phrases are never presented as customer words. This stays an open gap for voc-research-step or the operator.
- **N2** The path `brand/approved-copy.md` comes from the landing fixture. No framework code names an approved-copy path yet. Sibling leaves must use the same path.
- **N3** `neutral_draft_approval` and `MISSING_VOICE_SOURCE` are chosen here. website-writing-brief has the same rule. Whichever merges second aligns to the first.
- **N4** `_principles/principles-write.md` is still injected for every `write-*` skill (context-build.ts:220-224). It has no retired name, so criterion 1 holds. Its "contracts first, brand voice underneath" line contradicts the voice order until website-writing-brief removes writing-lane principle injection. This is an open limitation, not fixed here.
- **N5** `kit/landing-page-copy.template.md` is not in the design's owned list. No code loads it. It is the landing page shape (chart checks-final-check-B F2 cites :16-17 as where the hero headline is authored), and it carries the same formula stock. It is edited only to remove that stock and add the Page Title field.
- **N6** `targeted/apply-change.md` is edited only because it points at the unbound library and the deleted Rule of One.
- **N7** `.claude/workflow/orchestrator/domain-routing.md:54` ("Copyhackers-style") stays with voc-research-step, which owns that line.
- **N8** The prep route's required `wireframe_path` is a pre-existing manifest gap. Copy prep produces the sequence that replaces wireframing. It is recorded, not changed.
- **N9** Spine file race: if another leaf creates `client-voice-spine.test.ts` first, the merge seat rebases and keeps one stage table.

## Checklist by wave

### Wave 1 (parallel, no shared test resource)

- **U1 Skill and blueprint rewrite.** Owns: `.claude/skills/write-draft-landing-copy/**` except `subroutines/prep/voc-research-synthesis.md`, plus `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` and `.claude/hooks/tests/context-loading-coverage.md`. Prerequisites: none. Covers D1-D9.
  - [ ] SKILL.md frontmatter: description, libraries and context_loading removed, routes (D3), `neutral_draft_approval` optional input.
  - [ ] SKILL.md body: Writer brief (D4), Step 1 voice stop (D5), Subroutines table rows for deleted ids removed, References line removed. Excluded lines untouched: `voc_data` input row, the Step 2 "NOT provided" branch, the `extraction/voc-phrases` table row.
  - [ ] Delete the three subroutines (D2).
  - [ ] Edit hero (D6), benefits, the three planners, voc-phrases, apply-change, quickref, template (D7).
  - [ ] Blueprint edits (D8).
  - [ ] `bun run hooks:verify-libraries` regenerates coverage (D9). `bun run skills:scan` stays compliant.
- **U2 Injector context test.** Owns: `.claude/hooks/tests/landing-writer-context.test.ts`. Prerequisites: none to author. Its green run follows U1. Covers D10 and the D15 red run.
  - [ ] Red on the pre-U1 tree, output saved to the implementation report.

### Wave 2

- **U3 Live runs, recordings, spine and stop replay.** Owns: `.claude/hooks/tests/fixtures/client-voice-spine/**`, `.claude/hooks/tests/client-voice-spine.test.ts`, `.claude/hooks/tests/landing-writer-voice.test.ts`. Shared test resource: the operator's Claude Code login and the `.temp/client-voice/landing-writing-brief/` scratch area (grant `readiness.yaml` grants[0]). Prerequisites: U1 and U2 committed (the consumer archives a clean HEAD). Covers D11-D14 and the D15 deliberate break.
  - [ ] Capture `happy`, `stop`, `neutral` once each on the final skill commit. Rerun a case only after a code fix. No parallel copies of one case.
  - [ ] Spine stage 4 landing real replay. The stop/neutral replay test.
  - [ ] D14 judgement written to the implementation report.
  - [ ] Cleanup: `rm -rf .temp/client-voice/landing-writing-brief/`, then remove the `~/.claude.json` project trust entries under that folder, then the absence check from the grant. Done on success and on failure.

### Docs

- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` (agent doc): updated in U1.
- `.claude/hooks/tests/context-loading-coverage.md` (generated): regenerated in U1.
- `.claude/workflow/orchestrator/domain-routing.md`: not touched (N7).
- No human doc is affected.

## Done-criteria proof

| # | Proof command | Failure it catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | `bun test --isolate .claude/hooks/tests/landing-writer-context.test.ts` and the spine landing case (recorded execution child transcript scan) | Library rebound, deleted subroutine still routed, retired name or formula marker in real injected context | seconds | Any edit under `write-draft-landing-copy/`, `_principles/principles-write.md`, `context-build.ts` |
| 2 | Same context test (no count caps, no formula markers in SKILL.md body or any route context), plus the check seat reads the Writer brief for the six items by meaning | A count, ban or formula slipping back. A brief item missing | seconds | SKILL.md edit |
| 3 | `bun test --isolate .claude/hooks/tests/landing-writer-voice.test.ts` (replays the `stop` and `neutral` live runs) | Writer drafting with no voice source, or refusing an approved neutral draft | seconds replay, minutes live | Step 1 or input-manifest edit triggers a fresh live capture |
| 4 | Context test (hero in execution context with Page Title field) and spine replay (recorded hero has Page Title and Headline lines), plus the D14 judgement that the title names month-end close review, restaurant bookkeeping and Ledgerline and reads as persuasive | Title missing, merged into the H1, or keyword-stuffed | seconds, judgement minutes | hero.md or template edit triggers a fresh live capture |
| 5 | Spine replay: recorded copy-verify (test-verify `writing`) log PASS and section-sequence coverage in `landing-page.md` | New brief breaking section structure copy-verify needs | seconds replay, minutes live | Any writer prompt change |
| 6 | `bun run hooks:selftest` | Stage 4 landing missing from the blocking spine, tier drift (`checkChildTier` sonnet-5-5/high), a stand-in left behind | minutes | Any change to recordings or the spine file |

Leaf checks: `bun run hooks:typecheck`, the `test` check (`hooks:parity` and `contracts:verify`) and the `selftest` check. No merge check or whole-suite run is added beyond what the repo config already holds.

## Restart boundaries

The live capture is the only slow step.
- Each case (`happy`, `stop`, `neutral`) is its own boundary with its own consumer.
- Inside `happy`, each session (prep, execution, copy-verify) is a boundary. A failed session reruns from that session when the consumer's `.spec` state from the earlier sessions is intact. Otherwise the consumer is rebuilt and the case restarts from prep.
- A code fix invalidates every recording made before it.
- Recordings are committed only from runs on the final skill commit.

## Implementation notes (2026-10-08)

- Delegated mode (`implement: subagents`). Worker worktrees at `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/landing-writing-brief-u<N>`.
- D10 refinement: the context test spawns the real CLI `bun .claude/skills/_shared/scripts/inject-context.ts write-draft-landing-copy <handoff> <route>` with a direct-mode handoff (pattern `inject-context.test.ts:24-29`), the real injector boundary, rather than importing `buildContext`.
- D11 refinement: `~/.claude/settings.json` has no `availableModels`, and no managed settings exist, so effort-guard permits both models. The consumer still writes `availableModels` in its `.claude/settings.local.json` per standing design. Lease release and hook-state seeding copy `run-batch-lane-trace.ts` `seedHookState` / `releaseSessionLease` (:610-612). Host is Claude Code 2.1.294.
- D12 refinement: `origin/main` at `b2a54c474` has no `client-voice-spine.test.ts`, so U3 creates it unless a recheck at U3 start shows otherwise.
