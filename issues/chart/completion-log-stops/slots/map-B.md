# Map B: completion-log-stops

Slot B, 2026-11-19. Read only. Paths are relative to the framework repo on main unless absolute.
Evidence tiers used: code on main (path:line), a render I ran on main, recorded fixtures, and the consumer's fork transcripts (read only, 6a).

## Summary

The three seeds share one symptom and have three different causes. None needs a new gate.

- #731: the shared apply-change skeleton, which holds the log step, is never injected into the fork. Fix in the context builder (deterministic), plus one re-record.
- #738: the completion hook demands a log from positional forked skills that have no way to know a log path. 14 skills are affected, not one. Fix in the hook (deterministic).
- #739: provision's pauses say "HALT in a wait state" but name no halt code, so the agent improvised a residue log. Fix in the declaring skill (model-facing text plus the halt-code list).

## 1. Leaves

| Leaf | Outcome | Files on main | Kind | Blocked by |
|---|---|---|---|---|
| L1 apply-change-skeleton-in-context | Every `targeted/apply-change` route render carries the shared skeleton (Steps 1-6) in the fork's context. | `.claude/skills/_shared/scripts/context-build.ts`, `.claude/hooks/tests/inject-context.test.ts` (or `apply-change-routes.test.ts`) | Deterministic code. It changes the rendered model input of 11 skills. | none |
| L2 apply-change-rerecord | One real write-content apply-change run on the new context writes its log and passes completion. Replaces the committed recording. | `.claude/hooks/tests/fixtures/apply-change-routes/recordings/write-content/*` via `.claude/workflow/scripts/run-apply-change-proof.ts` | Re-record (paid, N1 grant) | L1 |
| L3 positional-completion-no-log | A forked positional skill that returns with no failure signal and names no log passes completion. A positional run that names a log is still read. Handoff skills are unchanged. | `.claude/hooks/posttool/skill-completion.ts`, `.claude/hooks/tests/posttool-skill.test.ts` | Deterministic code | none |
| L4 provision-pause-halt-codes | Provision's three pauses each end with a typed halt code and a `coverage: complete` log that records the wait. | `.claude/skills/dev-lens-connector/scripts/libraries/connector-halt-codes.ts`, `.claude/skills/dev-lens-connector/SKILL.md` (Halt Codes), `.claude/skills/dev-lens-connector/subroutines/connectors/provision.md` (Steps 2, 4, 5, Final Step) | Model-facing text plus a code list | none |

L1 and L2 are split per 4a so a refused paid launch parks only L2. L3 and L4 share no file with L1 or each other.

No leaf edits the write-content wrapper, its SKILL.md, or the 10 other wrappers.

## 2. Forks

### Q1 (#731): where does the log step reach the fork?

- O1a (pick): `buildContext` appends `_shared/subroutines/targeted/apply-change.md` as a section whenever `selected` includes `targeted/apply-change`. Precedent: the forms/formspark shared file is injected the same way at `context-build.ts:336-343`.
  - Reason: removes the missing-text class for all 11 wrappers with one branch. No skill text changes.
  - Cost: about 10 lines plus a test. One re-record (L2).
  - Could break: context size for a skill already near the page limit (the builder refuses over-limit context before dispatch, `skill-shape-contract.md:78`). The skeleton is 61 lines. The write-content render is 40,220 bytes today, measured.
- O1b: copy Step 6 into the write-content wrapper. Fixes 1 of 11 skills and duplicates the text. Rejected.
- O1c: tell the wrapper to Read the shared file. Keeps the extra hop that failed. The recorded proof run only passed because the worker chose to Read it. Rejected.
- O1d: the orchestrator appends a log reminder to every objective. This is the seed's workaround made permanent, at the wrong layer. Rejected.

### Q2 (#731): is injecting the skeleton enough, given §4 was already in the prompt?

The failing forks did have `write-content/SKILL.md` "### 4. Write Execution Log" in their prompt (see F3). Two texts work against it: SKILL.md "Subroutine Execution Contract" says to "skip unrelated post-dispatch sequencing" (`write-content/SKILL.md:219`), mirrored at `_shared/common-boilerplate.md:68`, and "### 3. Dispatch Based on Subroutine" lists only prep and unit routes (`write-content/SKILL.md:261-269`).

- O2a (pick): land L1 only, then let L2's real run show whether the log is written. Do not edit the boilerplate line.
  - Reason: L1 puts the log step inside the selected subroutine, so it is no longer "post-dispatch". Smallest change. The boilerplate line is read by every skill.
  - Could invite: a residual skip rate that one re-record cannot see (see P1).
- O2b: also reword `common-boilerplate.md:68` to exempt the log. Wider blast radius: every skill's model input changes, which under 4a means more re-records. Hold as a follow-up seed if L2 or later runs still skip.

### Q3 (#738): what makes a positional forked run pass?

- O3a (pick): in `skill-completion.ts`, the final `logPath === null` NO_LOG branch (line 423) applies only to handoff skills. A positional skill with no log path, no skill failure and no HALT line returns `passed` with no log.
  - Reason: the hook never reads `output-type` (F6), no positional skill is given a log path (F5), and the fork cannot compute `skillLogPath` without a handoff id (`skill-registry.ts:385-392`). The demand has no producer.
  - Cost: small hook change plus tests. See P3 for the two code facts the plan must handle.
  - Could break: a positional run killed mid-way with no `skillFailure` would pass. Today it blocks only by accident, because every positional run blocks.
- O3b: each of the 14 skills writes a facts log at a path convention and returns `Log:`. 14 model-facing edits, needs a write lane for `/.spec/admin/logs/`, and the fork must build a date-and-id filename by itself. Rejected: most moving parts.
- O3c: the hook passes when the skill's `produces` output exists. `admin-activate-partner` lanes 2 and 3 write nothing by design (`admin-activate-partner/SKILL.md:74-75`), and the 13 other skills declare no checked output. This is a new gate with no one-right-answer source. Rejected under 3a.

### Q4 (#739): how does a planned operator wait end?

- O4a (pick): a pause is a typed HALT, the same contract doctor already uses. Add one code per wait to `connector-halt-codes.ts` and the SKILL.md table, name it in provision Steps 2, 4 and 5, and state in the Final Step that a pause log is `result: DONE`, `coverage: complete` with the wait recorded in the body and the reply starting `HALT: <CODE>`.
  - Reason: the route's guard ended the run on purpose, so nothing is residue. `common-boilerplate.md:88` already says an entry may end through its own written guard. `halt.md` already routes a HALT to operator input and re-dispatch.
  - Cost: three text edits and one list edit. No hook change.
  - What the operator still sees: `blocked: HALT` with the code, not `blocked: LOG_RESIDUE`. It no longer creates a residue triage problem (`skill-completion.ts:328`).
  - Could break: `LOG_FACTS` contradiction if the text says `PARTIAL` with complete coverage (`log-facts.ts:159-160`). The done-criterion must name DONE or FAILED.
- O4b: add a wait state to the log contract (for example `coverage: { waiting: [...] }`) and a third completion outcome. Touches `log-facts.ts`, `skill-completion.ts`, `residue-triage.ts`, notices, phase close and every reader of `outcome`. Rejected: a new state for one skill's two pauses.
- O4c: split the `default` route so provision ends before each pause. A created-project run and an existing-project run would need different routes, chosen before the run knows which it is. Rejected.

A's decision needed on wording only: whether "blocked: HALT" satisfies the seed's "should not read the same as a failed run". The seed gives no expected behavior ("Not provided"). My read: yes, because HALT is the framework's existing word for "needs the operator".

## 3. Practitioner questions and pitfalls

- P1: one passing re-record does not prove a skip rate of 3 in 6 is gone. Removed by: L2's done-criterion states this limit plainly, and the L1 test asserts on the render (one right answer), not on model behavior.
- P2: the two skip shapes were "all edits in one scripted pass" and "nothing left to change". The committed fixture is a one-sentence edit. Removed by: L2's case uses a no-change objective (a second run on an already-edited page), which costs nothing extra and exercises the early-end shape.
- P3: after the line 423 change, a positional pass falls into `completion === null` at line 424, because `processVerifiedSkillCompletion` runs only when `logPath` is set (`skill-completion.ts:399-409`). The `passed` result also carries `log: logPath` (line 429). Removed by: L3's plan names both, and the fixture asserts the notice text for a positional pass.
- P4: the positional fixture in `posttool-skill.test.ts:594-661` passes today only because it returns a `Log:` line with a log on disk. No real positional skill does that. Removed by: L3 adds a fixture run with no `Log:` line, and keeps the existing one.
- P5: L4's new codes must appear in both the `.ts` list and the SKILL.md table ("prose and code must never diverge", `dev-lens-connector/SKILL.md:85`). Removed by: check for an existing parity test at charting. If there is one, it is the done-criterion.
- P6: doctor's wait (`doctor.md` Step 5) already maps to `MOCKUP_HOST_UNREACHABLE`. Provision Step 5's `promoted: false` wait must not reuse that code (`provision.md` Step 5 reserves it for the HTTPS probe). Removed by: the model's recorded choice of code names in the leaf's design, with the Step 5 rule cited.
- P7: adding the skeleton changes rendered context for 11 skills, but only write-content and compositions have recordings. Removed by: operator step under N1. My pick is to re-record write-content only, because the added text is identical across skills and the compositions recording already Read the same file.
- P8: the consumer applies fixes by `framework:update`. No consumer file changes (6a). Nothing to migrate.

## 4. Findings on main

### #731

- F1 (holds, cause refined): the rendered apply-change context does not contain shared Step 6. I rendered all 10 pages for the recorded handoff with `inject-context.ts`. The only apply-change section is the write-content wrapper. `buildContext` reads selected subroutines from the parent skill's own folder only (`context-build.ts:322-334`). The one shared file it injects is forms/formspark (`context-build.ts:336-343`).
- F2: the wrapper refers to the skeleton by path and gives no instruction to read it (`write-content/subroutines/targeted/apply-change.md:24`).
- F3 (consumer transcripts, read only): in `/home/ivan/.claude/projects/-home-ivan-Work-personal-Net-Reach-Consulting-Buffalo-Exterminators/3b1c7061-d985-437f-a0c4-53da791f3c4e/subagents/`, all 8 apply-change forks on 2026-11-19 made zero Read calls and worked through Bash. None had "Write the Standard Log" in its first prompt. All had "Write Execution Log". The 3 that skipped the log are `agent-a43a69074f97a834e` (c505ff90, first run), `agent-a1efc2c3fd54a54f9` and `agent-ab39f8c4068eb5f0c` (8fb3a52c, first run and first redispatch). This matches the seed's count.
- F4: the committed proof passed because its worker Read the shared file by choice (two Read calls on `_shared/subroutines/targeted/apply-change.md` in `.claude/hooks/tests/fixtures/apply-change-routes/recordings/write-content/child-transcript.jsonl`).
- "Not inspected: other skills' apply-change routes": 11 skills use the same wrapper pattern: arch-create-analytics-config, arch-create-ia, arch-create-wireframe, design-create-components, design-create-compositions, design-create-design-system, design-create-mockup, dev-build-astro, dev-build-emdash, write-content, write-draft-landing-copy (each `subroutines/targeted/apply-change.md` cites the shared path). All share F1. Their skip rates are not measured.
- The hook side is correct: a declared log path with no file is a killed run (`skill-completion.ts:285-304`). No hook change.
- #516 (closed) and the hooks-reports-import and website-run-defects charts cover other apply-change failures. Not re-charted.

### #738

- F5 (holds, wider than the seed): 14 forked positional skills reach completion. 10 declare `output-type: log`: admin-activate-partner, admin-activate-workspace, admin-satellite-approve, -discard, -help, -mark-handoff, -reject, -republish, -resume, -status. 4 declare `output-type: artifact`: admin-satellite-decommission, -decommission-abort, -decommission-stage2, -publish-cadence. None of the 14 names a log path or a `Log:` return in its SKILL.md. `admin-activate-partner/SKILL.md:107-112` asks for a report, not a file.
- F6: the hook resolves a log only from a `Log: /.spec/...md` line in the output or from `handoff.outputs.log_path` (`skill-completion.ts:783-786`). A positional skill has no handoff (`posttool-skill.ts:106`). `skill-completion.ts` never reads `outputType`. The block is line 423.
- F7: positional skills without `context: fork` are inline and skip completion (`posttool-skill.ts:296-306`, `skill-registry.ts:482-485`). They are not affected. The closed leaf inline-completion covered that path, not the forked one.
- F8: no frontmatter rule ties `argument-kind` to `output-type`. The registry only checks each value alone (`skill-registry.ts:154-160`, `241-242`).
- The seed's line reference (423) is current.

### #739

- F9 (holds): the log contract has no wait or pause state. Outcomes are `DONE|PARTIAL|FAILED` (`log-facts.ts:30`). Coverage is `complete` or `residue` (`log-facts.ts:68-69`). Residue requires PARTIAL (`log-facts.ts:162-163`).
- F10 ("Not inspected: residue-triage excuse path"): the only excuse is an operator acceptance of an existing triage problem that is still current (`residue-triage.ts:589-629`, used at `skill-completion.ts:329-336`). Dispositions are `accepted|fix|open|void|hard-break` (`residue-triage.ts:74`). Nothing excuses a planned wait, and it should not: acceptance means "good enough", which a wait is not.
- F11: provision Steps 2 and 4 say "HALT in a wait state" and name no code (`provision.md` Step 2, Step 4). Step 5's `promoted: false` wait is a third uncoded pause. The halt inventory has 16 codes and none is a provision wait (`connector-halt-codes.ts:1-18`). Doctor's wait does have one (`dev-lens-connector/SKILL.md:93`).
- F12: provision's Final Step says to log "any wait state entered" and gives no facts shape for it (`provision.md` Final Step). The agent filled the gap with residue obligations for steps 3-8 and publish, which the hook reads correctly as LOG_RESIDUE (`skill-completion.ts:324-325`).
- F13: a line starting `HALT:` blocks as code HALT (`halt-signal.ts:11-22`, `skill-completion.ts:418-420`), after log failures. The orchestrator's HALT protocol gathers operator input and re-dispatches (`.claude/workflow/orchestrator/halt.md` "Missing-Input HALT").
- The seed's line references (300-320, 410-425) still land in the right branches.

## 5. Proofs

- L1: synthetic. Render the recorded handoff and assert the output contains the skeleton's Step 6 heading once, for write-content and one other wrapper skill. `bun run hooks:typecheck`, `bun run hooks:verify`.
- L2: one fresh paid run through `run-apply-change-proof.ts --case write-content`, under an N1 grant with a bound. Recordings are replaced whole, never hand-patched. No external service beyond the model launch. If the launch is refused, L2 parks and L1 stays landed.
- L3: synthetic hook fixtures in `posttool-skill.test.ts`: positional fork return with no `Log:` passes, positional with a `HALT:` line blocks, positional with a `Log:` line and a FAILED log blocks, handoff skill with no log still blocks NO_LOG. No recording, no model run.
- L4: model-facing text changes, so 4a calls for one real run. A real provision run creates a Lens project, which the hard limits forbid (no live mutating Lens call). Proof is therefore: the code-list and table parity check, a synthetic hook fixture showing a `coverage: complete` log plus `HALT: <new code>` output blocks as HALT with no residue problem recorded, and a stated gap that the model's log shape at a real pause stays unproven until the next consumer provision run. A must record that gap or ask the operator for a Lens grant.
- External operations a brief would name: none for L1, L3, L4. L2 names the paid model launch only.

## Read and skipped

Read: the brief, INTAKE.md, forks/signposts.md, the standing-design script-check line, `skill-completion.ts` (lines 150-430, 770-790, 905-930), `posttool-skill.ts` (60-360), `context-build.ts` (180-464), `log-facts.ts` (contract and coverage parts), `residue-triage.ts` (dispositions and answers), `halt-signal.ts`, `halt.md` (1-80), both apply-change files, `write-content/SKILL.md` (frontmatter, body to Return Format), `admin-activate-partner/SKILL.md`, `provision.md`, `dev-lens-connector/SKILL.md` (routes, Halt Codes, Invariants), `connector-halt-codes.ts`, `common-boilerplate.md` (execution contract, dispatch contract, log requirements, HALT protocol), the write-content recording's meta and transcript reads, 8 consumer fork transcripts (summarized by script).

Skipped: `handoff.ts`, `handoff-resolver.ts`, the SubagentStop completion path for forked positional skills (I assumed it reaches the same line 423 because the seed's notice text matches it), the closed leaves' briefs, the other 10 wrappers' bodies, any existing halt-code parity test (P5).

Low confidence: O3a's exact code shape (P3), and whether a killed positional fork always carries `skillFailure`.
