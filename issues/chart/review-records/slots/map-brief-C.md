# Opening map, chart review-records, slot C

You are slot C, a consultant to the chart door (slot A, hc terminal t3k) in /home/ivan/Work/infra/tamdoma/framework. Think like a systems thinker: find the mechanism that lets one satellite review fact be derived or judged in more than one place, so the writer, the gate log, the parser, the approval step and STATUS.html disagree. Do not stop at the six reported lines.

## Inputs

- Intake (operator words and the six reports #611, #589, #610, #614, #615, #616, verbatim): /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-records/INTAKE.md
- The session's direction (signposts, A's picks and the needs rows): /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-records/forks/signposts.md, sections "## Taken" and "## Needs".
- Live surfaces to inspect at HEAD (the reports cite vendored consumer copies, so re-check each claim):
  - .claude/skills/_shared/libraries/satellite-review-records.ts and its .test.ts (parseFinding kinds, reviewEnvelopePath, parseReviewEnvelope); run `bun test ./.claude/skills/_shared/libraries/satellite-review-records.test.ts` and `git log` on both files to see which side changed last (#611)
  - .claude/skills/_shared/scripts/gate-repairs.ts (gateRunDir and every caller) (#589)
  - .claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts (envelope write, log stamp, photo verdict checks, runPerNetwork) and prepare-rendered-review.ts (round handling) (#589, #610, #616)
  - .claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md
  - .claude/skills/admin-satellite-approve/scripts/resolve-gate.ts (envelopeForApproval)
  - .claude/skills/cast-satellite-status-report/scripts/ (gather-network-state.ts gatherSite and nextAction, the renderers) (#614, #615)
  - .claude/skills/test-rendered-satellite-batch/SKILL.md (Turn 1, review-mode units) and the per-unit review subroutine that judges photos (#616)
  - .claude/workspaces/seo/blueprints/satellite-network-v2.md (review-prep, network-rendered-review, network-review-verify, network-human-gate rows)
  - where the assigned hosting account per site is first decided (cf_hosting_pool, per_site_overrides, the network plan or ledger) (#615)
  - the dispatch completion hook that closes the network-review-verify phase, and what it reads (stamp or envelope) (#610)
- The consumer repos that filed the reports are not cloned on this machine. You may read them read-only with `gh api` (MDConsultingNY/new-beauty-company-aesthetics, MDConsultingNY/ankle-and-foot-surgery-llc, MDConsultingNY/younger-you-aesthetics). Never write to them. Do not read .env files or Formspark tokens (operator instruction, whole session).
- Locks: none yet in this chart. The operator decides every change to what blocks (needs row N4, review-records item). Paid model proofs draw on needs row N1, which is pending.

Do not read other slots' map files.

## Return

A territory map, under 100 lines:
1. Verified at HEAD: each report claim still true or not, with file and function.
2. The underlying mechanism(s), in two or three sentences.
3. Material forks: each a question whose answer changes the outcome, with options, what each could break or invite later, and your pick with reason.
4. Practitioner questions and pitfalls over the work's lifetime (LLM-judge verdict stability and caching, single source of truth for derived records), with sources: tier, URL or path, date read.
5. Proposed split: leaves, each an independently checkable outcome, with real dependencies only.
6. Outside operations the leaves would name (paid model calls included), and the smallest real observation that proves each (free first).
7. Anything redundant that can go with the fix.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges. You choose your own evidence and may locate other needed sections under the same rule.

## Report

Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-records/slots/map-C.md, then run:

hc send t3k "done C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-records/slots/map-C.md"
