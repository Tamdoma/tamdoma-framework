# Leaf review, slot C

2026-10-05, framework HEAD 89714d0ae. Disagreements only.

## paged-injection

- E1 The deny rules are owned by no leaf. `.claude/settings.json` denies `Bash(*secrets/*)` and `Bash(*credentials.json*)`. A page line carries the handoff path in `"$ARGUMENTS"`, so a handoff path holding either string would be refused. Not tested in any proof (`proof-34b-2-C.md` L2). Fix: add one explicit exclusion line to this brief ("a handoff path that matches a settings deny rule is refused by the host and reported by delivery-live-check criterion 4"), or one fixture case in context-acceptance. I prefer the exclusion line.

Otherwise no change.

## host-version-floor

- P1 Keep criterion 3.
  - Evidence 1: a real parent transcript has version-stamped lines on disk before the Skill call. `~/.claude/projects/-home-ivan-Work-infra-tamdoma-framework--temp-proof-34b-consumer/53b5c1e7-812e-4424-9ffd-00f8795e59fd.jsonl`: line 2 (`user`) carries `2.1.289`, the Skill call is line 19. So the refusal will not hit normal runs.
  - Evidence 2: the effort guard already treats a missing stamp as below floor (`.claude/hooks/infrastructure/effort-evidence.ts:205-208`). Dropping criterion 3 would make the two checks disagree.
  - Evidence 3: without it, an unreadable transcript passes the floor, which is the case 19a exists to stop.
- E2 One change. Lines of type `queue-operation`, `last-prompt` and `atis-latch` carry no version (same transcript, lines 0, 1, 9, 16, 17). Fix: add to the design "lines without a stamp are skipped, the refusal applies only when no line has one", and build the fixture from that real transcript cut at the Skill call. The readiness proof (p9, p10) does not cover this read.

## extension-routes

No change.

## substrate-verify-route

No change.

## component-build-split

- P2 Fair reading, with two fixes.
  - E3 The log is not named. The brief says "one real component-build run log" and the design says "the existing D&R run log". No path. I found no such log inside the framework repo. If it sits in a consumer project, the criterion cannot be met from the owned surfaces. Fix: before handoff, A writes the exact path, project and date of that log into the brief, and confirms the implementer can read it.
  - E4 An existing log is from the old whole-default run, so it is evidence for the fresh-run column only. Resumed and offer-scoped assignments come from reading the text (`font-setup.md:61,63`). Fix: criterion 6 says the record marks which rows are backed by the log and which by text.

## delivery-live-check

- E5 Wrong path. The design names `.claude/hooks/infrastructure/skill-completion.ts`. The file is `.claude/hooks/posttool/skill-completion.ts` (`completeDispatch` at `:89`). Fix the path.
- E6 Owned surfaces miss `.claude/hooks/posttool/subagentstop-skill.ts`. Its catch at `:93-96` logs a warning and exits allow. If the live check throws (unreadable transcript), the run passes, which breaks criterion 3 "never a pass". The design says "not through the warning-only catch" but does not own that file. Fix: add the file to owned surfaces.
- E7 Criterion 2 mapping. The fork record gives the four words without a mapping (`forks/checks-acceptance.md:14`). The brief puts swapped pages and body mismatch under `pages-differ`. Equal fingerprints with a wrong body or wrong order mean the host cut or changed the text. Only different fingerprints between pages mean the source changed mid-build, which is the one case safe to rerun. Fix: `pages-differ` only when fingerprints differ between pages. Missing page, wrong order and body mismatch give `incomplete`.
- E8 The real prompt shapes for the two host failures are not recorded. Criterion 2 assumes a disabled shell leaves "a literal unexpanded page line" and a low `bashOutputMaxChars` leaves a persisted-output marker in a started fork. No proof run did either. The host may put a placeholder text in place of the line, or start no fork at all (a failing `!` line gives PostToolUseFailure and no fork, proof p10). The leaf would write detection against guessed shapes, and the only real runs are downstream in context-acceptance. Fix: record one real child transcript (or failure record) for each of the two settings before handoff as a readiness proof, about $1 on the trusted consumer. If that is not wanted, reword criterion 2 to "the marker shape recorded in context-acceptance" and add context-acceptance's finding as a planned repair scope here.

## batch-size-fit

No change.

## route-required

No change. The `development-component-build` line has two writers (criterion 5 here, criterion 4 in component-build-split), but both briefs state the hand-over, so it works in either order.

## analytics-early-install

- P3 Agree, no operation proof needed. `api/resolve-target` already runs in execute today through a pointer (`.claude/skills/arch-create-analytics-config/SKILL.md:350`), the route just does not deliver it. The Google calls are not new.
- E9 Criterion 3 is not observable in this leaf. "So execute writes `outputs.json` with the public IDs" needs a real execute run, and the leaf has none (empty grants). Fix: reword to "the `execute` route lists both entries, and gate `analytics-apply-output` passes on the existing fixture `scripts/fixtures/analytics-apply/configured-pass/outputs.json`". State in the brief that the first real write is the next real project.

## context-acceptance

- E10 "A fresh local-business project through the new data-extraction-prep route" has no stated start. That phase is about 30 phases into the blueprint (`local-business-website.md:125-129`) and needs upstream deliverables. Walking a new project there does not fit the $40 bound, and the grant lists no fixtures. Fix: say "a new empty site folder in the consumer, with upstream deliverables copied from one named existing project, started at `development-data-extraction-prep`", name the source project, and add the copy to the grant's fixtures. Check that the copy holds no secrets (design line 93).
- E11 Rebuilding the consumer. The framework Bash hook (`[tamdoma][BLOCK][user-phase-write]`) and the deny rule `Bash(*rm -rf .spec*)` block removing the consumer's `.spec` (`proof-34b-2-C.md` Cleanup). Removing the whole consumer folder was not blocked, and trust survives because it is keyed by path. Fix: the design says "rebuild by deleting the whole consumer folder, never its `.spec` alone".
- E12 Criterion 2 on 2.1.280. That version printed `unrecognized_model` for `claude-sonnet-5-5` (run R4). The run finished, but the effort guard may record a model mismatch for real skills pinned to that model. Fix: criterion 2 says the 2.1.280 cases pass on delivery and slot release, and a model mismatch from that version's model list is recorded, not a failure.
- E13 Criterion 4 cannot be met by the implementer alone. Fix: "evidence is saved in a form a second agent can check without rerunning", and the review itself goes to the issue's normal review step.

## Most important

E8. The live check's two host-failure cases (`shell-disabled`, `persisted`) are specified from shapes nobody has seen. One cheap real run of each before handoff removes the guess. Second is E3: name the run log, or criterion 6 cannot be met.
