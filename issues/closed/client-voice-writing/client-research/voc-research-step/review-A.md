# Review A: voc-research-step (check.review)

- Base: `d112fde3ade107402c0655d4e1670fa62ac36ae1`
- Reviewed head: `297fe1c28acd1896bda291cbc64874d7aea59ba1` (worktree clean)
- Inputs: plan.md (D1-D12, IN1-IN5), design.md, brief.md criteria 1-9, implementation/report.md, live skills, blueprints, hooks and recordings.

## Verification evidence

Checks were run by A at implement end on this same head. The diff has not changed since, so this review reuses that output and reran nothing.

| Check | Result | Source |
|---|---|---|
| hooks:parity | 23 pass | implementation/logs/final-*.log |
| contracts:verify | `contracts: ok` | same |
| hooks:typecheck | exit 0 | same |
| hooks:selftest | 3142 pass, 3 todo, 0 fail | same |
| hooks:verify:core | exit 0 | same |
| verify-libraries | `PASS: 96 skills classified` | same |
| criteria tests | 178 pass, 3 todo, 0 fail. Stage 2: 14 pass | same |

Per-criterion checks done in this review:

1. Criterion 1, R0 reuse: harvest-surfaces.md Step 3 reads `/.spec/shared/business/voc/research.md` whole and carries its entries into `harvest.md`. Phase order is correct in all four blueprints. No doc lists the old order. The remaining `info-gathering` mentions (extension.md:48, user-phase-gate.ts:7) are correct.
2. Criterion 2: the reuse recording logs `research_decision: reuse` with a reason. The refresh recording has one Write, made after the check-script Bash call. c1.log shows `usable` on build and refresh.
3. Criterion 3: the empty recording saves `sources_tried` with reasons. Website and landing no-voc cases halt with `NO_CUSTOMER_WORDS`, and the approved cases continue and log the approval.
4. Criterion 4: in website happy 02-write-1, the batch worker Read both `brand/voice.md` and `voc/research.md`.
5. Criterion 5: domain-routing.md:54 no longer gives VOC research to landing. A grep for `voc_data|media/testimonials|voc/testimonials|infer from context|inferred VOC` (excluding fixtures and issues/) matches only the banned-string list in landing-writer-context.test.ts.
6. Criteria 7-9: research-voc-context.test.ts covers the no-tool rule and voc-mining :76. Pins and coverage are regenerated. Stage 2 replays the four research recordings with tier proof, and the stage-2 todo is gone.
7. AREA.md: the only touched one is `.claude/skills/AREA.md`, with one added line naming `.claude/skills/write-research-voc/` and `scripts/check-voc-research.ts`. Both exist (the second path is relative to the skill). Every path in the listing that does not resolve is either relative or a placeholder, and all predate this diff. No dead pointer.
8. Doc page for the changed behavior: the blueprint Phase 1r sections and write-research-voc SKILL.md match the recordings. Landing SKILL.md Step 2 has one unreachable branch (N1). Every other documented behavior matches the code.

## Findings

No Fix.

### Nits

- **N1. Landing `FILE_MISSING` plus approval branch is unreachable.**
  - Concern: write-draft-landing-copy/SKILL.md:187 says `exit 1 with FILE_MISSING` halts unless `no_customer_words_approval` is present. But `voc_research_path` is a required path input (SKILL.md:39-41, plan D6), so validate-handoff refuses a handoff whose file is missing before the writer runs. The approval can never bypass that.
  - Why deferred: IN5 records this mismatch on purpose. Criterion 3 names the empty-file case, which works and is recorded. No real run has reached a missing file at copy-prep.
  - What would promote it: a real orchestrator run where the operator skips `info-gathering-research` through `skipped_phases` (a sanctioned skip per handoff-schema.md:142 and blueprint-call.md:39) and copy-prep is then refused with no approval route. The fix would drop `or exit 1 with FILE_MISSING` from :187, or make the input optional.
- **N2. Refresh with `refresh: true` is not live-proven.** Concern: L2. The refresh recording comes from an offer change, not the explicit flag. Why deferred: plan L2 accepts this, and the scope-diff path is proven. What would promote it: a real run where `refresh: true` with unchanged scope still reuses the file.
- **N3. No client-tagged entry is live-proven.** Concern: the fixture business has no client reviews online, so `source_tag: client` handling is tested only on the empty and competitor paths. Why deferred: an invented business cannot have real client reviews, and the stop line forbids real client folders. What would promote it: a real run on an approved test business that has client reviews and produces a mis-tagged entry.
- **N4. The capture drivers depend on things outside the repo.** Concern: capture-landing `FIXTURE_SOURCE` points outside the repo (this predates the diff), and the research meta.json does not record `--evidence-root`. Re-recording needs the operator's local layout. Why deferred: replay tests do not read either one, so selftest is unaffected. What would promote it: a re-record attempt on another machine that fails for this reason.
- **N5. NBW and ECOM `info-gathering` have no actor.** This predates the diff, and the new 1r phase follows the existing pattern. Why deferred: out of scope, and no criterion names it. What would promote it: a real run where the missing actor stops dispatch of the phase.

## Verdict

nits
