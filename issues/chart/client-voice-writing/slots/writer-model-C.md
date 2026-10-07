---
slot: C
fork: writer-model
round: blind-notes
date: 2026-10-07
---

# Writer model notes (slot C)

Frame: the pin is a cost lever on S4, not a quality lever on S3. The chart removes the rule stock that made writing hard for any model. What is left for the writer is one well-specified generation per page from owner copy, VOC and assigned facts. What is left for the reviewer is judgment over a whole site. Those are different tasks and want different pins.

## 1. Pins

- **F1 Writers: keep Sonnet 5.5 high in all six skills.** The 2026-09-29 call stands and the rules change makes it safer, not weaker: a writer that no longer satisfies a 144-line rule pack has less to reason about, and Anthropic's Sonnet 5.5 guidance is "Start with `high` unless your workload is agentic or latency-sensitive" (source F13). A page write is neither. I drop my K10 position (Opus medium for prep): pins are per skill frontmatter and the guard compares the skill pin to the slot pin (`effort-guard.ts:98-104`), so a prep/batch split means splitting write-content into two skills for a one-run prep step. Not worth a skill.
- **F2 Reviewer: Opus 5.5 medium.** The operator's two options were Opus high or Sonnet medium. Medium is Opus 5.5's default (source F13: "Claude Opus 5.5 defaults to medium") and the pin of the nine Opus batch workers and `test-verify` (`test-verify/SKILL.md` model/effort, `batch-slot-pool.json` group `opus`). The reviewer's cost is input-bound (every page plus brief, voice, research, facts in one read), and effort mostly moves output tokens, so Opus medium versus Opus high changes little in cost while Opus versus Sonnet changes what the step is for: a different model family than the writer finds what the writer's family missed. Sonnet medium reviewing Sonnet high re-reads with the same blind spots at lower effort.
- **F3 Does removing rules change the fit.** It removes the reason to spend high effort on compliance. It does not change the model family. If anything moves later, it is writer effort down to medium, measured (F8), never writer model up.

## 2. What changes per option

- **F4 Reviewer (any pin), one new direct skill, no slot group.** It is not a batch worker, so `batch-slot-pool.json` is untouched. Changes: frontmatter pin; `skill-effort-pins.test.ts:141` count 93 to 94 and `:146` effort counts (medium 61 to 62 for Opus medium, high 19 to 20 for Opus high); an oracle row in `contracts-verify.ts:348-365` and a new basis kind, since `AssignmentBasis` (`:341-343`) only knows `operator-2026-09-23`, `operator-2026-09-29` and `paired_check`. Add `operator-2026-10-07` with the checks Q3 decision id. With the research skill (voice-voc) the count is 95; land both in one edit.
- **F5 Writers unchanged: nothing.** Sonnet group slots 6-10 and the three batch workers stay as the closed issue left them.
- **F6 Writers to Opus medium (foreclosed by F1, cost of the option):** six frontmatters, `SONNET_HIGH` set (`skill-effort-pins.test.ts:9`), oracle rows `:356-364`, and the writing batch workers go back to slots 1-5. Slots 6-10 would hold only `test-meta-tag-batch`. No new group.
- **F7 Writers to Sonnet medium: the only option needing a slot group.** No group has Sonnet/medium and the guard refuses a worker whose pin differs from the slot (`effort-guard.ts:101-104`, closed brief criterion 4). Either a third group of five in the pool or re-pinning group `sonnet` to medium, which drags `test-meta-tag-batch` with it. Six frontmatters, the set, the oracle, the slot tests (`:216-232`).

## 3. Measure before committing

- **F8 Yes, at zero extra cost, using the review step as the sensor.** The consumer rewrite (scope 3a) runs anyway with writers at Sonnet high and the reviewer at Opus medium. The review skill logs every edit with passage, source and reason (checks Q3-3a). Count edits per page by lens (sense, record, voice, brief miss) in its Handoff Notes. Near zero means the writer pin is right and a second site may try Sonnet medium; many "sense" edits means raise writer effort, not model. The 2026-09-29 decision was made under the old rules with no such count, and Anthropic says Sonnet 5.5 effort levels are recalibrated and to "run a fresh effort sweep" (F13). One site, one pass, no 2x2 matrix.
- **F9 What it does not prove.** Reviewer quality has no ground truth inside the framework; the client at `lens-client-review` is its only sensor. `run-batch-lane-trace.ts` proves which model and effort ran per child message (closed brief criterion 9) but records no token counts (grep of both trace scripts), so cost comes from the orchestrator log, as INTAKE recorded by hand (133k tokens for one audited page, `INTAKE.md:216`).

## 4. Pitfalls

- **F10 Hardcoded counts.** `:141` and `:146` fail on every option and every later skill. Derive from the oracle table (map P3) in the same change.
- **F11 Reviewer grows to site size.** One read of all pages fits a nine-page site; a 40-page NBW site may not. Bound by page batches in one skill run (the operator accepts batches), never by subagents, and keep each batch's edit log in one file.
- **F12 Same-family review.** If cost pressure later moves the reviewer to Sonnet, the step turns into a second draft pass. Pin the rule "reviewer family differs from writer family" in the oracle row's decision note, not in prose.

## 5. Source

- **F13** Anthropic, "Effort", https://platform.claude.com/docs/en/build-with-claude/effort, read 2026-10-07. Sonnet 5.5: "Its levels are recalibrated ... Run a fresh effort sweep on your evals rather than carrying over the setting"; "Start with `high` unless your workload is agentic or latency-sensitive." Opus 5.5: "`medium` is the default"; "Run an effort sweep on your own evals rather than carrying settings over from an earlier model." General: "Effort is a behavioral signal, not a strict token budget."
