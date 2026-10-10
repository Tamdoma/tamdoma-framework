# Plan: pitch-writing-brief

Synthesis by slot A with `debate: no`, so this plan comes straight from brief.md, design.md and the live checkout at base `b2a54c474`.

## Notes for review

- N1 Brief and design conflict. The brief says the pitch review takes `business_data_path`. The design excludes the pitch-copy-review phase (owned by copy-review-step), so the design wins and this leaf leaves the review alone. The live blueprint has no review phase anyway.
- N2 The design names `pitch-outline.schema.json` and `client-pitch-presentation-config.json` as owned surfaces. Neither changes. PCC-PITCH-002 is enforced by the `handoff-schema` hook, which rejects a handoff that is missing a required input (`validate-handoff-schema.ts:906`). Making `business_data_path` required is the whole mechanism (D2). The outline JSON never carries the path.
- N3 Open limitation, Q3-3a. The neutral-draft exception ("unless the operator approves a neutral draft") gets no handoff key in the pitch lane. The design says "No new key", and the brief only asks for the halt. The halt message tells the operator the two ways to unblock: add `brand/voice.md` or `brand/approved-copy.md`. A neutral pitch draft stays unsupported.
- N4 `brand/approved-copy.md` is not yet in `_shared/business-data-discovery.md`. That shared table belongs to the website and research leaves. The pitch prompts name the path directly, matching the chart fixtures.
- N5 Parallel leaves. All nine client-voice leaves are in `plan.synthesis` right now, and `client-voice-spine.test.ts` does not exist. D7 covers both cases: this leaf creates the file, or extends it if another leaf merged first.

## Read first

1. `docs/reference-index.md`, `.claude/skills/AREA.md`, `.claude/hooks/AREA.md`
2. `learnings/LESSONS.md` lines 89 (a negative test self-matches its literals), 170 and `learnings/history/2026-10-07-recording-helper-checksum-refresh.md` (re-recording changes `checksums.json`), 172 (complete fixtures cannot prove a refusal, so a halt needs its own seeded case)
3. `.claude/skills/write-draft-pitch-copy/SKILL.md`, `kit/quickref.md`
4. `.claude/skills/dev-create-pitch/SKILL.md` (startup :135-141), `subroutines/composition/draft-pitch-outline.md`, `subroutines/prep/discover-pitch-sources.md`
5. `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md` (:59-70 contract rows)
6. `.claude/workflow/skill-dependencies.yaml:43-49` (`business_data_path`, exact contract, producer null)
7. `.claude/hooks/infrastructure/handoff-resolver.ts:880-910` (canonical fill), `.claude/hooks/validation/validate-handoff-schema.ts:1643-1656` (business path check), `:906` (missing required input)
8. `.claude/hooks/tests/handoff-resolver.test.ts:1466-1520` (the existing pitch blueprint resolver tests)
9. `.claude/workflow/scripts/lib/session-trace.ts` (`launchSkillSession`, `checkChildTier`), `lib/satellite-replay-consumer.ts` (`createReplayConsumer`, `acceptConsumerTrust`), `run-batch-lane-trace.ts:470-491,606-613` (env drops, lease release)
10. Pattern to copy: `.claude/hooks/tests/csp-spine.test.ts`, `fixtures/csp-spine/scripts/capture.ts`, `fixtures/csp-spine/recordings/README.md`
11. Fixtures: `issues/chart/client-voice-writing/fixtures/pitch/` (agency Northgate Studio) and `fixtures/website/business/` (prospect Hollow Brook's own records, including its own `brand/voice.md`)
12. Sibling brief for the retired-name list: `issues/open/client-voice-writing/writing-briefs/website-writing-brief/brief.md` criterion 1

## Decisions

- D1 Voice source and halt. In a pitch consumer, `.spec/shared/business` is the agency's folder. Voice resolves in this order: `<business_data_path>/brand/approved-copy.md`, then `<business_data_path>/brand/voice.md`. Each declared file is read whole. Its approval declaration is honored: exact-wording passages are used verbatim, tone examples guide tone only. There are no caps and no neutral fallback. Approved page text counts as a voice example only when the owner declared it so (Q4-4a). `dev-create-pitch` Startup gets one step for the `setup` and `outline` routes: resolve `business_data_path` and halt with `MISSING_VOICE_SOURCE` before writing anything when neither file exists. Render, composition and publish routes skip the check. Halt text names the two unblock actions (N3).
- D2 `business_data_path` becomes an `inputs.required` entry (type path) on `write-draft-pitch-copy` and on `dev-create-pitch`. The resolver already fills it from the exact `skill-dependencies.yaml` contract, so the blueprint gets no phase input. A handoff without it fails `Missing required input: business_data_path`, which is PCC-PITCH-002 failing at dispatch.
- D3 Remove the optional `brand_voice` input. Unbind `joanna-wiebe-methodology.md` from `libraries.required`, `context_loading.always` and the quickref `bindings`. Remove the Wiebe, PAS, Rule of One and Seven Sweeps wording from the `description` and from Process step 4. The library file itself stays, because copy-gates-cleanup deletes it. Regenerate `context-loading-coverage.md` with `bun run hooks:verify-libraries`.
- D4 The short brief replaces Process steps 1, 1.5 and 4 in `write-draft-pitch-copy/SKILL.md`. It contains no counts, bans or formulas, in this order:
  1. The speaker is the agency in `business_data_path`, writing to the prospect.
  2. Voice per D1 wins on tone.
  3. The prospect's own words come only from sourced quotes in the manifest, such as discovery-call notes.
  4. The Wiebe voice-of-customer method in two or three sentences: find the prospect's own words for the problem, the outcome and the objection, then use them.
  5. Each section's job comes from its outline entry.
  6. Facts come only from records.
  7. Write clear sentences.
  8. Structural outputs: section copy, TTS-friendly narration, `markdownFields`, `proper_noun_allowlist`.
  The quickref becomes one line pointing at the brief, with no `bindings`.
- D5 Evidence ownership. Step 1.5 builds `proper_noun_allowlist[]` from two sources: agency names and credentials from `business_data_path` records, and prospect names from the source manifest. Every entry carries `{name, owner: agency|prospect, source}`. Agency entries cite a path under `business_data_path`, and prospect entries cite a manifest entry. A fact is never attributed to the other party. A proper noun absent from its owner's source halts with the existing `MISSING_PITCH_SOURCE_EVIDENCE`. The copy artifact records `proper_noun_allowlist` next to `markdownFields`. Assembly reads only `markdownFields` and section fields (`assemble-pitch-page.md:5`), so the added field is inert downstream.
- D6 Prospect sources. `discover-pitch-sources.md` states that prospect material (discovery notes, the prospect's own records, audit findings, screenshots) enters only through the source manifest, and that `business_data_path` is never read as the prospect. `draft-pitch-outline.md` states that headline and narration drafts speak as the agency in the D1 voice, and that the outline keeps its schema fields.
- D7 Spine test, `.claude/hooks/tests/client-voice-spine.test.ts`. If the file is absent on the rebased base, create it with a six-stage registry (stage, owner leaves, kind) taken from the design table. Each stage or lane case without a committed owner case is reported with `test.todo('<stage>: blocked, owner <leaf> not merged')`, never as a pass. This leaf writes no stand-ins for other owners. If the file exists, add the stage-4 pitch case and delete any diagnostic stand-in for stage-4 pitch. The stage-4 pitch case is blocking: a missing recording fails the test. It does not skip, which differs from csp-spine.
  - The retired-name list is built once in code: the website criterion 1 names plus `PAS` (word-bounded, case-sensitive), `Rule of One` and `Seven Sweeps`. The library filename is joined from parts, so copy-gates-cleanup's repo grep does not match the test (LESSONS:89).
  - If a sibling already defined the list, reuse it and append the pitch names.
- D8 Recording. A capture driver at `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-stage-4-pitch.ts` runs two cases. Each gets its own `createReplayConsumer` evidence dir under `.temp/client-voice/pitch-writing-brief/<case>-sonnet55-high/`.
  - The `accept` case uses the D9 outline. The `missing-prospect-noun` case uses an outline whose section names a referring surgeon absent from the manifest.
  - Consumer seeding: the agency fixture goes to `.spec/shared/business/`. The prospect (`prospect/notes.md` plus a copy of `fixtures/website/business/`) goes to `.spec/workspaces/pitch/hollow-brook/prospect/`. The outline and manifest come from the committed inputs, plus whatever minimal `.spec` state the hooks require. The handoff is validated with `validateHandoffSchema` inside the consumer before launch.
  - Settings `availableModels` lists `claude-sonnet-5-5` and `claude-opus-5-5`. The child env drops `CLAUDE_CODE_SUBAGENT_MODEL`, `CLAUDE_CODE_SUBAGENT_MODEL_FORCE` and `CLAUDE_CODE_EFFORT_LEVEL`. One session runs per consumer, and the lease is released between sessions.
  - Parent launch: `claude-sonnet-5-5`, `skipPermissions: false`, `--allowedTools Skill`. The child pin is the skill's own `claude-sonnet-5-5/high`.
  - Each recording directory holds `handoff.json`, `session.json`, `transcript-child.jsonl`, `output/`, `log.md`, an `inputs/` snapshot (agency folder, prospect folder, outline, manifest) and `meta.json` (capture command, source revision, date, pin).
  - The driver removes its scratch dirs and trust entries in a `finally` block.
- D9 Committed stage inputs live under `.claude/hooks/tests/fixtures/client-voice-spine/stage-4-pitch/inputs/`.
  - `pitch-outline.json` is schema-valid. One section names Northgate's founder Ellis Grant and the roughly 60 sites built, and one names Hollow Brook's referral share and the "same therapist" question.
  - `pitch-outline-missing-noun.json` follows the D8 case.
  - `source-manifest.json` lists the prospect files.
  - A README marks every invented fact as FIXTURE.
  - The replay reads only `recordings/`, never `issues/chart/`, so closing the chart cannot break selftest.
- D10 Replay assertions for stage 4 pitch check function, not wording.
  - `accept`:
    - Exactly one dispatch of `write-draft-pitch-copy`.
    - `checkChildTier` passes for `claude-sonnet-5-5/high`.
    - The child transcript contains neither the library filename nor any retired name.
    - The handoff has `business_data_path` equal to `.spec/shared/business/` and no `brand_voice`.
    - The output parses and has non-empty sections and `markdownFields`.
    - Every `proper_noun_allowlist` entry has `owner` in {agency, prospect}. Agency sources resolve under the recorded agency snapshot, prospect sources resolve to manifest entries, and at least one agency entry exists.
  - `missing-prospect-noun`: `log.md` names `MISSING_PITCH_SOURCE_EVIDENCE` and no copy artifact exists.
  - Fail-first, committed: the transcript checker fed a synthetic line containing `Seven Sweeps` returns a failure, and an allowlist entry with a prospect owner citing an agency path fails the ownership check.
- D11 Live proofs that are not committed and not part of the spine. Each runs once on the final commit, in its own consumer under the grant folder, and is written to `implement-report.md` in the leaf folder.
  - P1, outline voice: `dev-create-pitch` route `outline` at its pin `claude-opus-5-5/medium` on the accept seed.
  - P2, setup halt: route `setup` at `claude-opus-5-5/medium` on a seed with no `brand/voice.md` and no `brand/approved-copy.md`. It must halt `MISSING_VOICE_SOURCE` with no source manifest written.
  - Model-judged check: the acceptable case is the `accept` recording's copy (speaks as Northgate to Hollow Brook, Northgate's voice.md tone, only sourced facts about both). The unacceptable case is a planted draft in the clinic's voice ("At Hollow Brook we..."), which must be rejected by the same judgement. Not proven: how a real prospect reacts.
  - Approved text compared byte for byte: none, because the pitch fixture has no approved copy.
  - The grant allows 6 consumers. This plan uses 4 (accept, missing-noun, P1, P2). The other 2 cover one rerun after a code fix.
- D12 Docs. Add one sentence to the blueprint body and one to the `Pitch Workspace` section of `.claude/docs/framework-overview.md`: in a pitch consumer `.spec/shared/business` is the agency's folder, and prospect material arrives through the source manifest.
- D13 Checksums. After the `.ts` changes and recordings land, run `bun .claude/hooks/scripts/generate-checksums.ts` and keep the `checksums.json` diff to the touched files plus `_generated` (LESSONS:170).

## Interfaces

- `write-draft-pitch-copy` inputs: required `pitch_outline_path`, `source_manifest_path`, `business_data_path`, `output_path`. No optional inputs. Libraries: none.
- `dev-create-pitch` inputs: required adds `business_data_path`. Halt codes add `MISSING_VOICE_SOURCE`.
- Copy artifact: adds `proper_noun_allowlist: {name: string; owner: 'agency' | 'prospect'; source: string}[]`.
- Spine: `bun run hooks:selftest` runs the stage-4 pitch case as blocking. Recapture with `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-stage-4-pitch.ts`.

## Checklist by wave

### Wave 1 (parallel, disjoint paths, no shared test resource)

- U1 Pitch writer brief (D3, D4, D5).
  - Owns: `.claude/skills/write-draft-pitch-copy/SKILL.md`, `.claude/skills/write-draft-pitch-copy/kit/quickref.md`, `.claude/hooks/tests/context-loading-coverage.md` (regenerated).
  - Shared resource: none. Prerequisites: none.
  - Done when: the frontmatter has no `brand_voice` and no library, `business_data_path` is required, and `bun run hooks:verify-libraries` exits 0 with the row showing `no_libraries`.
- U2 Outline, setup and docs (D1, D2, D6, D12).
  - Owns: `.claude/skills/dev-create-pitch/SKILL.md`, `subroutines/composition/draft-pitch-outline.md`, `subroutines/prep/discover-pitch-sources.md`, `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md` (body sentence only), `.claude/docs/framework-overview.md`.
  - Shared resource: none. Prerequisites: none.

### Wave 2

- U3 PCC-PITCH-002 test (D2).
  - Owns: `.claude/hooks/tests/handoff-resolver.test.ts` (new tests next to :1466).
  - Shared resource: none. Prerequisites: U1, U2.
  - Tests: for blueprint state `pitch/client-pitch-presentation` at phases `pitch-copy` and `outline`, the draft handoff fills `business_data_path` from the shared-business contract. `validateHandoffSchema` on the same handoff with the key deleted returns `Missing required input: business_data_path`.
- U4 Spine stage 4 pitch (D7-D10).
  - Owns: `.claude/hooks/tests/client-voice-spine.test.ts`, `.claude/hooks/tests/fixtures/client-voice-spine/**` (scripts, stage-4-pitch inputs, recordings, README).
  - Shared resource: the operator's Claude login and the `.temp/client-voice/pitch-writing-brief/` grant folder. Prerequisites: U1 committed (the recording needs the final prompt and a clean tree).
  - Steps: write the test and driver, commit, capture both cases once, commit the recordings, then run the replay.

### Wave 3

- U5 Live proofs, checksums and cleanup (D11, D13).
  - Owns: `.claude/hooks/checksums.json`, and `implement-report.md` in the leaf folder.
  - Shared resource: Claude login and the grant folder. Prerequisites: U2 (P1, P2), U3 and U4 (checksums cover their `.ts`, and the judgement uses U4's recording).
  - Ends with the grant `absence_check` passing.

### Docs affected

- `.claude/skills/write-draft-pitch-copy/SKILL.md`: the new brief, inputs and evidence ownership (agent doc).
- `.claude/skills/write-draft-pitch-copy/kit/quickref.md`: binding removed (agent doc).
- `.claude/skills/dev-create-pitch/SKILL.md`: startup voice halt (agent doc).
- `.claude/skills/dev-create-pitch/subroutines/composition/draft-pitch-outline.md`: agency voice for drafts (agent doc).
- `.claude/skills/dev-create-pitch/subroutines/prep/discover-pitch-sources.md`: prospect material comes only through the manifest (agent doc).
- `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md`: the agency-folder sentence (agent doc).
- `.claude/docs/framework-overview.md`: the agency-folder sentence (human doc).
- `.claude/hooks/tests/fixtures/client-voice-spine/recordings/README.md`: recording layout and recapture command (agent and human doc).

## Done-criteria proofs

| Criterion | Proof command | Failure it catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1 No Wiebe file or retired names in a real dispatch context | `bun test .claude/hooks/tests/client-voice-spine.test.ts` (accept case, transcript scan plus fail-first) | the library is still bound or injected, or a retired name is left in the prompt | seconds (replay), minutes (capture) | recapture when write-draft-pitch-copy SKILL.md, quickref or `inject-context.ts` changes |
| 2a Pitch handoffs carry `business_data_path`, PCC-PITCH-002 | `bun test .claude/hooks/tests/handoff-resolver.test.ts -t "pitch"` | the input is not required, or the resolver does not fill it | seconds | skill frontmatter or resolver change |
| 2b Setup halts with no voice source | D11 P2 live run, result in implement-report.md | setup writes a manifest or continues without voice | minutes | dev-create-pitch Startup change |
| 3 Agency voice in outline and copy, `brand_voice` gone | `git grep -n "brand_voice\b" -- .claude/skills/write-draft-pitch-copy .claude/skills/dev-create-pitch .claude/workspaces/pitch` prints nothing. Spine accept case asserts no `brand_voice` in the handoff. D11 P1 and the model-judged check, recorded in implement-report.md | the key survives, the copy is in the clinic's voice, or the outline drafts ignore voice.md | seconds (grep, replay), minutes (P1 and judgement) | any pitch prompt change |
| 4 Agency names pass from business records, a missing prospect name halts | spine test: accept-case allowlist ownership, missing-noun case halt code, ownership fail-first | the agency team is refused, ownership is mixed, or the prospect halt is lost | seconds (replay), minutes (capture) | Step 1.5 change |
| 5 Stage 4 pitch recorded, proven and replayed in selftest | `bun run hooks:selftest` (checks `selftest`). `checkChildTier` passes for sonnet-5-5/high. The stage is blocking, with no stand-in | the stage is missing, skipped, a stand-in, or the tier is wrong | minutes | recording or spine test change |
| Repo gates | `bun run hooks:typecheck`, then checks `parity`, `contracts`, `test_changed` | type errors, broken parity, a broken skill pin oracle (the pin is unchanged at sonnet-5-5/high) | minutes | any `.ts` or frontmatter change |

## Restart boundaries

- Wave 1 and U3 are deterministic and safe to rerun at any point.
- U4 capture: a case directory under `recordings/` with `meta.json` is done. Run each case once on the committed head and recapture only after a code fix (grant bounds). An interrupted capture deletes its scratch dir and trust entry, then reruns only that case.
- U5: each of P1, P2 and the judgement is recorded in implement-report.md as soon as it finishes. A restart skips recorded proofs. Cleanup and the `absence_check` always run last, on success and on failure.

## Credentials and blockers

None. The design names no credential variables. `akrogon status pitch-writing-brief` prints no `Missing:` lines. Live runs use the operator's Claude Code login under the readiness grant (targets `claude -p` on claude-sonnet-5-5 and claude-opus-5-5, scratch folder `.temp/client-voice/pitch-writing-brief/`, at most 6 consumers).

## Implementation notes (2026-10-08)

- IN1 refines D8 and D11. Captures and live proofs run in the leaf worktree. The grant's scratch marker is `.temp/client-voice/pitch-writing-brief/` in the leaf worktree, and `createReplayConsumer` archives the committed HEAD of the tree it runs from. The U4 worker delivers the driver, test and inputs. A runs the capture on the lane after the pick and commits the recordings. A runs U5 itself, since every step in it is live and bound to the grant.
- IN2 refines D8. `effort-guard.ts:128` reads `availableModels` only from managed or user settings, so a project-level setting in the consumer has no effect and the driver writes none. The driver strips `STRIPPED_ENV_VARS` from `satellite-replay-consumer.ts:57` plus `CLAUDE_CODE_SUBAGENT_MODEL` and `CLAUDE_CODE_SUBAGENT_MODEL_FORCE` from `process.env` for the session.
- IN3 refines D8. The consumer root is `<evidence dir>/consumer`, where the evidence dir is `.temp/client-voice/pitch-writing-brief/<case>-sonnet55-high`.
- IN4. `.claude/hooks/tests/context-loading-coverage.md` and `.claude/hooks/tests/handoff-resolver.test.ts` count as test files under akrogon's path rule. Commits that change them carry `Test-Change:` trailers.
