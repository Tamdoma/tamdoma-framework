# Leaf review: Slot B

2026-10-23. Disagreements only. Drafts and live code were read without modification. Draft paths below are relative to the brief's scratchpad `handoff/satellite-topic-facts/` directory.

## ISSUE.md

none

## topic-facts-research/brief.md

**F1. Done-criteria name a test file and prescribe a session count.** Criterion 6 names `prepare-briefs-live-plan.test.ts`. Criterion 7 requires “one real research session.” The leaf-review brief explicitly requires flagging both kinds of criterion. Evidence: this draft's Done-criteria 6–7 and `slots/leaf-review-brief-B.md`, Check for.

Exact change: make criterion 6 describe the fixture-network output reaching real prep through the real facts build/check. Make criterion 7 describe the recorded research judgment accepting a known answering passage and excluding a known off-topic passage, with provenance and limits. Keep test locations, recorder commands and session scheduling in design/proof instructions, outside done-criteria.

## topic-facts-research/design.md

**F2. The fixture integration does not specify how the direct consumer reaches the new stage.** The design promises a facts stage in the sequence used by `prepare-briefs-live-plan.test.ts`, but that test directly calls `execNetworkInit`, `execProviderBuild`, `execPoolBuild` and `execNetworkPlan`. It does not execute the runner's step table. In `run-fixture-network.ts`, `execNetworkPlan` itself calls `execDilutorFit`; there is no separate dilutor-fit execution in that test to insert a sibling stage after. Adding a step-table entry alone will not fulfill the promised consumer path. Evidence: `.claude/skills/write-satellite-content/test/prepare-briefs-live-plan.test.ts`, setup in `describe('prepare-briefs against live plan output')`; `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`, `execNetworkPlan`, `execDilutorFit` and `steps`.

Exact change: specify the integration point that runs the real facts build/check on both execution paths. Assign this research leaf any required change to the direct consumer call site, or explicitly put the facts invocation in the existing executor path that consumer already calls. Add ownership of the committed fixture capture/judgment inputs that the new stage reads. Do not leave production of the writing leaf's required fixture artifact dependent on an unowned call-site change.

## topic-facts-research/readiness.yaml

none

## topic-facts-research/state.yaml

none

## topic-facts-writing/brief.md

**F3. Criterion 3 promises broader publisher rejection than the selected change provides.** “An unsupplied publisher name fails it” is not generally true of the existing proper-noun checks. `unknownProperNoun` detects runs of two or more capitalized tokens, so a standalone name such as `NHS` is not rejected solely for being unsupplied. Existing author, subject and dossier names can also be allowed independently of topic facts. The settled decision adds supplied publishers to the allowlist, without replacing that detector or removing existing allowed names. Evidence: `.claude/skills/write-satellite-content/scripts/assemble-page.ts`, `unknownProperNoun`; `scripts/content-weaver-contract.ts`, `buildReviewProperNounAllowlist`, `buildPageProperNounAllowlist` and `assertKnownProperNouns`; `forks/fact-use.md`, Taken Q1.

Exact change: replace the negative sentence with “Adding supplied publishers does not admit otherwise-disallowed proper nouns under the existing checks.” Preserve the current noun-detection behavior and independently allowed names.

**F4. Criterion 6 names a test file.** It begins “In `client-voice-spine.test.ts`,” contrary to the review brief's criterion check. Evidence: this draft's Done-criteria 6 and `slots/leaf-review-brief-B.md`, Check for.

Exact change: state the behavior: real prep supplies the Summit article's built excerpt records, recorded writer output states a supported fact with publisher credit and a topic binding, and real assembly/verify accept it. Keep the suite filename in design/proof instructions.

## topic-facts-writing/design.md

**F5. The writer/repair instruction surface has no owner, and the post-review judgment owner remains undecided.** The design owns the quickref and review lane, but does not name `.claude/skills/write-satellite-batch/SKILL.md`. Its Work section explicitly instructs writers which evidence fields to emit and currently describes only provider `claim_bindings`. That is also the worker that receives verify repair units. Meanwhile States and preconditions leaves criterion 8's semantic judgment to a later choice between rerunning review and using repair-worker instructions. The shared mechanical check cannot perform that judgment. Evidence: `.claude/skills/write-satellite-batch/SKILL.md`, Work; `.claude/skills/write-satellite-content/scripts/verify-network.ts`, `repairBrief`; this draft's States and preconditions, Repairs after content review; `forks/fact-use.md`, Taken Q2.

Exact change: assign the writing leaf ownership of the batch worker's Work instructions for emitting/updating `topic_bindings`. Settle the post-review route explicitly: the repair worker judges changed factual passages against supplied excerpts under the shared Writing brief rule and updates bindings before assembly. Keep the fact rule in the quickref and reference it from worker instructions rather than duplicating it. If a separate review rerun is intended instead, name its existing entry point, owning surface and covered grant before handoff.

**F6. The Summit seed artifact path is ambiguous and can place the required file outside the copied tree.** The owned-surface entry says `satellite-write/seed` gets `00-network/topic-facts.json` and its capture. The recorder's `placeSeed` copies only `seed/control`, `seed/artifact` and `seed/business`; a file at `seed/00-network/topic-facts.json` never reaches the consumer. Evidence: `.claude/workflow/scripts/record-satellite-write-stage.ts`, `placeSeed`.

Exact change: name `.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/seed/artifact/00-network/topic-facts.json` and the corresponding `seed/artifact/00-network/captures/` inputs. Keep the recorded config/page/citation bindings consistent with the copied seed.

## topic-facts-writing/readiness.yaml

none

## topic-facts-writing/state.yaml

none
