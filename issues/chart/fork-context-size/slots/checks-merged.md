# Merged: checks and acceptance

Sources: checks-A.md, checks-B.md, checks-C.md. 2026-10-04, HEAD 89714d0ae.

## Agreed
- M1 (A,B,C) The child's first prompt is readable at completion: first transcript line, `type: user`, `message.content` holds the expanded skill text with every `!` output (C p9 and 2.1.289 probe transcripts).
- M2 (A,B,C) The live check lives inside `completeDispatch` (`skill-completion.ts:108-146`), fed by `agent_transcript_path` from SubagentStop (`subagentstop-skill.ts:54,84-92`). One completion path (L3), no new hook. (C) Held stops keep the path (`holdPendingStop`).
- M3 (A,B,C) On failure: the run is recorded failed with a reason word, gates and progression skipped, orchestrator reports, no retry. (B) Not through the warning-only catch (`subagentstop-skill.ts:93-96`), and bounded within the hook timeout (`.claude/settings.json:174-180`), timeout never success.
- M4 (A,C) Reason words: shell disabled (names `disableSkillShellExecution`), persisted (names `bashOutputMaxChars` below 28,000 or a host change), pages differ (a source changed between pages, safe to rerun), incomplete (missing, reordered, wrong hash).
- M5 (A,B,C) Each page prints one short line with page number, full-build length and full-build hash. All ten must agree, joined bodies must hash to it. Catches a source changing between pages. Not a snapshot. Its size counts inside the page. (A,C) Changes delivery 4a's sentence "compares the delivered prompt to one fresh build", so it needs the operator.
- M6 (B,C, A verified) `contracts:verify` is not in `hooks:verify:core` (`package.json:164`). Routeless 5a requires it there.
- M7 (B,C, A verified) Nothing runs any check automatically. The only workflow, `release-branch.yml`, publishes main without `issues/` and runs no tests. `core.hooksPath` points to a Windows path. "Commit test" in the carries means `hooks:verify` run by hand.
- M8 (B,C) Batch briefs are written at run time, so the static gate covers fixtures only. The run-time size helper and `emitHandoffs` refusal (13a) cover the rest. The test says so.
- M9 (B, A agrees) Pages cut at line boundaries, so ten pages can fill before 280,000. 12a already defines fit as "the real pager returns at most 10 pages". Tests check page count, not only total length.
- M10 (A,B,C) Static additions, as done-criteria: one test drives every route, blueprint phase binding and fixture batch case through the real pager inside `hooks:selftest`. (C) Walk blueprint × phase × attached extension. (C) Every handoff skill has exactly ten page lines in order. (A,B,C) Live-check unit tests: good, persisted, literal `!`, missing page, swapped pages, mixed hashes. (B,C) Hook tests for both PostToolUseFailure branches with occupancy (`subagent-stop-completion.test.ts:578` does not assert occupancy), the 2.1.280 floor refusal and the 20a refusal. Per-fork tests for 9a-16a, 20a-25a, 27a, 29c.
- M11 (A,B,C) Acceptance on an installed Claude Code host with the framework installed, run by the leaf, with token, cache and time recorded from transcripts (M17). Cases agreed: heaviest real route with late-section work proven by output; near-limit ~275K with a question answered only from the last page; over-limit refused before launch; heavy batch slot after regroup; page failure releasing the slot; oversize handoff spanning pages; fresh local-business project through the new `data-extraction-prep` route; near-limit and slot cases also on 2.1.280.
- M12 (C) A page failure after validation needs a source that grows between validation and the page. Scratch project only: a second PreToolUse hook appends to a fixture library. No framework code for it.
- M13 (C) Inline skills are out of scope. The destination names forked runs.

## Split
- S1 Live check compare (A,C): page lines only, no rebuild. (B): page lines plus a fresh rebuild that must match, else "delivery unverified: sources changed", rerun.
- S2 Proofs owed: (A) door proves near-280K arrival and page-command permissions before handoff, slot release stays a leaf done-criterion. (B) all three before handoff, on a disposable prototype. (C) all three fold into acceptance, run first.
- S3 Permission proof launch: (A) existing launchers all pass `--dangerously-skip-permissions` (`lib/session-trace.ts:114`, `run-effort-guard-live.ts:165`), so the permission case needs a run without it. (C) A1 in print mode, pass = no prompt or denial for a page line, launch flag unstated.
- S4 Extra acceptance cases (B): shell disabled and `bashOutputMaxChars` below 28,000, each must fail with its reason. (A,C) not listed.
- S5 Runner: (A) a scripted `run-`/`check-context-delivery-trace.ts` pair in the existing pattern, rerunnable after a Claude Code release. (B,C) runs by the leaf, (B) an independent reviewer checks saved transcripts. Script not stated.
- S6 Near-limit rule. delivery 3a says the commit test "fails over the limit or near it" with no number. (C) 252,000 (90%). (B) do not invent a number here.
- S7 Automatic run (C, missing fork M4): should `hooks:verify` run in a GitHub workflow? (A) The destination needs "a check that catches a regression". A check nobody runs catches nothing, but adding CI is framework-wide and the suite's current state is unknown.

## After rebuttals
- S1 (A,C) page lines only. (B) accepts if the operator changes 4a, else rebuild stays binding. Operator question.
- S2 (A,C) door proves near-280K arrival and page-command permissions before handoff; slot release stays a leaf done-criterion (hook test plus M12 live run, per 12a). C moved. (B) all three before handoff on a disposable prototype. Operator question.
- S3 (A,B,C) the permission run launches without `--dangerously-skip-permissions`, in the permission mode framework settings give a consumer. (C) Test launchers also pass the flag (`check-batch-lane-trace.test.ts:121`, `check-slot-scratch-run.test.ts:38`).
- S4 (A,B,C) add one installed run each for shell disabled and `bashOutputMaxChars` below 28,000. Each must fail with its reason and no progression.
- S5 (A,B,C) a run/check script pair for the fixture cases (near limit, over limit, page failure, oversize handoff, the two S4 cases), rerunnable after a Claude Code release. (C, A agrees) Real-project runs (heavy route, heavy slot, fresh project) need no script; the live check runs on them. (B) Saved evidence is reviewed independently.
- S6 (C) near = needs the tenth page (9 × 28,000 = 252,000), a warning with route and page count; a failure there makes the real limit nine pages. (B) needs an operator answer, 3a says "fails". Operator question.
- S7 (A,B,C) No new CI in this chart. Off route as its own issue. The live check is the automatic regression check; the static gate is run by hand and the chart says so.
- (B) M1 refined: find the initial user prompt by the proven transcript shape and dispatch identity, reject missing or ambiguous prompt evidence, do not hard-code line one. M10 refined: require the coverage, not "one test".
