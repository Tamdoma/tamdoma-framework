# Opening map: review-gate-log (slot C)

Date: 2026-10-21. Evidence tiers: operator (intake report), better-than-training (inspected code, cited path:line), practitioner (reasoning), model-knowledge.

## Confirmed cause chain

- F1 (better-than-training): The script writes only a one-line JSON stamp to `gateHandoff.outputs.log_path` after `runPerNetwork`, on the success path only. `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts:495-510`.
- F2 (better-than-training): A JSON log converts to facts with `skill: ''`. The converter ignores its context argument, and its own comment says any non-null context check will reject it on the skill mismatch. `.claude/hooks/infrastructure/log-facts.ts:331-363`. `checkContext` throws exactly the reported message. `.claude/hooks/infrastructure/log-facts.ts:178-181`.
- F3 (better-than-training): The completion hook always reads a handoff dispatch's log with a non-null context, maps the throw to `LOG_FACTS_UNRESOLVED`, and records it as failure evidence. `.claude/hooks/posttool/skill-completion.ts:303`, `:319`, `:345-359`.
- F4 (better-than-training): Supersession needs a later clean completion of the same skill, blueprint, and phase, opened after the failed record closed. `.claude/workflow/scripts/advance-phase.ts:226-248`. The gate check refuses while any failure record is neither superseded nor accepted. `.claude/workflow/scripts/advance-phase.ts:511-516`. Since every rerun writes the same stamp, no rerun is clean, so the refusal can never clear. Supersession is a consequence here, not a second bug.
- F5 (better-than-training): The repair lane worked because it parses the same log with a null context, so the JSON conversion returns DONE with no skill check. `.claude/skills/_shared/scripts/batch-lane.ts:443-450`. Two readers of one file disagree. That gap is why the bug reached phase close instead of failing early.
- F6 (better-than-training): At least two more context readers hit the same wall on a JSON log: phase-sequence validation (catches and skips, so the log never counts as clean) at `.claude/hooks/validation/validate-phase-sequence.ts:349`, and deliverable verification at `.claude/hooks/infrastructure/deliverable-verification.ts:173`.
- F7 (better-than-training): A working precedent exists in the same gate family. `verify-network.ts` writes facts frontmatter (`skill`, `result`, `coverage: complete`) from a `SKILL_NAME` constant, with content findings still DONE and only an operational halt FAILED. `.claude/skills/write-satellite-content/scripts/verify-network.ts:88`, `:1262-1284`.
- F8 (operator): The r4 workaround (frontmatter `skill`/`result: DONE`/`coverage: complete` plus the JSON stamp kept verbatim) passed the hook and `advance-phase` then closed the phase. INTAKE.md, Urgency. This proves the frontmatter-plus-JSON-body shape satisfies hook, repair lane, and advance together.
- F9 (better-than-training): The same JSON-to-`log_path` shape exists five more times in the same skill: per-site success/failure, network-comparison success/failure, post-audit. `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:479`, `:521`, `:836`, `:857`, `:1580`. Their subroutines also say "run the script" and list `outputs.log_path` as a script output, so a dispatched run of those routes would hit F2-F3 the same way. `subroutines/phases/per-site.md:33-42`, `subroutines/phases/network-comparison.md:36-42`.
- F10 (better-than-training): Not every `log_path` in this flow is a dispatched completion log. The gate script itself fabricates internal handoffs whose logs are status files no hook reads with context: the comparison rerun log at `verify-rendered-review.ts:155-161` and the STATUS log at `:485-491`. Any "fix every writer" move must separate dispatched logs from internal status files, or it stamps facts frontmatter onto files other code may parse as JSON.

## Forks

### D1 Who writes the contract log

- O1 The gate script writes facts frontmatter itself, like `verify-network.ts` (F7). Breaks/invites: one writer, deterministic, no model in the loop. Invites copy drift if each gate script hand-writes its own frontmatter (see R1).
- O2 The subroutine tells the worker to write or rewrite the log after the script runs (the r4 workaround, made permanent). Breaks/invites: every dispatch depends on the model remembering an extra step the script could do itself. The worker can also write DONE without the script's result, or be blocked at write time by `validate-log-route.ts:98-146` for context reasons unrelated to the gate result. This is the fragile version of O1.
- O3 The parser fills `skill` from context for JSON logs (change `convertJsonLog`, which currently does `void context`). Breaks/invites: fixes F9 and every future JSON writer at once, but makes the skill check empty for JSON logs. Any JSON status file sitting at the declared path then passes identity, including a stale one from a different run. It also reverses an explicit, tested design decision (F2 comment; `.claude/hooks/tests/log-facts.test.ts:419-421`) and the committed contract doc is byte-locked to `renderLogFactsContract()` (`.claude/hooks/tests/log-facts.test.ts:431-438`), so this is a framework contract change, not a gate fix. Note it would not fully fix dispatched-unit routes: JSON conversion returns `units: []`, so a handoff with `work.items` would still fail the unit-set check at `log-facts.ts:183-196`.
- O4 Split the paths: script stamp goes to its own file, `outputs.log_path` becomes a pure contract log. Breaks/invites: cleanest separation, but `batch-lane repair` binds the gate log through `gateHandoff.outputs.log_path` (`.claude/skills/_shared/scripts/batch-lane.ts:438-440`), so the handoff producers and that reader all change. Largest blast radius for no gain over O1 while one file can carry both (F8).

Pick: O1. Reason: script already owns the write and knows the result; precedent F7 and proof F8 exist. Cost: one write block plus a subroutine sentence. Rejected O2 (model-dependent), O3 (contract-wide change, weakens identity; worth its own chart if the door wants the class removed at the parser), O4 (touches producers and readers for separation one file already achieves).

### D2 Scope: this gate, this skill, or every JSON log writer

- O1 Gate route only (`verify-rendered-review.ts`). Matches the destination and #341 exactly. Invites F9 routes failing later the same way if they are dispatched as skill completions.
- O2 Same skill: also convert the `audit-core.ts` log writes (F9). Removes the class inside `test-audit-satellite-network`. Cost: must first answer Q4 (are per-site/network-comparison actually dispatched, or only run in-process?) and must handle F10, since `runNetworkComparison` is also called with a fabricated internal handoff by the gate script itself. A frontmatter write keyed on the same code path would hit both uses; that is harmless only if no reader JSON-parses those internal logs (none found in a repo search for this gate log, but the audit logs were not exhaustively traced).
- O3 Repo-wide: every script writing JSON or bare DONE/FAILED text to `outputs.log_path` (several exist outside this skill). Breaks/invites: turns a gate bug into a framework migration. Not proportional.

Pick: O1 for the leaf, with O2 recorded as a follow-on fork for the door once Q4 is answered. Reason: destination names this gate; F9 may be dead as a dispatch path today (in-process only), and bundling it risks F10 regressions without evidence of a live failure. Cost of deferral: if those routes are dispatched, they still fail until the follow-on lands. That risk should be stated in the leaf, not silently absorbed.

### D3 Log shape and where `skill` comes from

- O1 Facts frontmatter plus the JSON stamp kept as the body line (r4 shape, F8). All current readers keep working: frontmatter branch triggers on the `coverage` key at `log-facts.ts:366-389`, `batch-lane` null-context parse returns DONE/complete, and body readers of the stamp keep their line.
- O2 Facts frontmatter plus a prose summary, drop the JSON stamp (pure `verify-network` shape). Breaks: the one in-repo reader that JSON-parses this log, the fixture assertion at `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts:4073-4074`, and any out-of-repo reader doing the same. Nothing in advance-phase or batch-lane needs the stamp fields (both bind through `repairs.json` and `gate_handoff_id` there), so this is viable but removes data for no stated need.
- Skill source Oa: hardcode a `SKILL_NAME` constant (F7 pattern). Skill source Ob: read it from the gate handoff. Ob has no support in the script's own `GateHandoff` type, which carries no `skill` field (`verify-rendered-review.ts:53-58`), and the fixture gate handoff carries none either (`run-fixtures.ts:2044-2062`). The hook compares against the dispatch identity after slot resolution (`.claude/hooks/infrastructure/hook-state-tracking.ts:545-551` resolves a slot name to its worker skill), so a constant naming the real skill matches normal and slot dispatch. #314 was the slot-comparison variant and is a different mechanism per intake.
- Units and local plans: omit both (contract defaults `[]`). Correct only while the dispatched handoff carries no `work.items`; see Q1. Listing `local_plans: [phases/rendered-review-verify]` is also legal (file exists, so it passes `log-facts.ts:199-204`) but adds a fact nothing at this gate needs.

Pick: O1 + Oa, omit units/local_plans. Reason: F8 already proved this exact shape end to end; the constant is the only skill source the gate handoff guarantees. Cost: the log file is frontmatter-plus-JSON even when a producer names it `*.log.json` (fixture does, `run-fixtures.ts:2058`). Renaming produced paths is the handoff producer's business, not this writer's.

### D4 `result: DONE` when repairs > 0

- O1 Exit 0 means DONE/complete regardless of repair count (F7 semantics: findings are output, not failure). Advance still refuses to close while the envelope lists repairs (`.claude/workflow/scripts/advance-phase.ts:562-571`), so a repairs>0 clean run superseding earlier failures cannot close the phase early.
- O2 Repairs>0 writes FAILED or PARTIAL/residue. Breaks: contradicts the contract rules (`residue` requires PARTIAL and means "route not finished", `log-facts.ts:155-161`), blocks `batch-lane repair`, which refuses a FAILED/residue gate log (`.claude/skills/_shared/scripts/batch-lane.ts:448-450`), and intake r2 (`repairs=5`, exit 0) was a good run that fed repairs.

Pick: O1. It is the only option under which the repair lane keeps working.

### D5 The HALT path

- O1 Keep "no file is written on any HALT" (`rendered-review-verify.md` step 6). A halted run then has no log: the hook records failure from the HALT signal instead (`.claude/hooks/posttool/skill-completion.ts:325`, `:389-390`). Correct outcome, uglier code class.
- O2 Write a `result: FAILED`, `coverage: complete` facts log on halt (F7 does this). Breaks/invites: changes a stated subroutine contract; several halts fire before or during gate-handoff parsing (`verify-rendered-review.ts:97-118`), where no trustworthy `log_path` exists yet; `batch-lane` checks its HALT regex before parsing, so the body must never contain `HALT:` or `status: failed` text on the success path either (see R3).

Pick: O1 for this chart. Destination is the success path; halt runs already end as failures, which is the right terminal state. O2 is a consistency improvement that needs its own halt-order audit.

### D6 Any change in advance-phase or supersession

- O1 None. F4 shows supersession works once a clean run exists, and F8 proves it in practice.
- O2 Excuse failure records whose only evidence is `LOG_FACTS_UNRESOLVED` on `skill`. Invites: a standing hole where a genuinely wrong-skill or missing-skill log stops blocking close, plus a special case in the phase closer for one writer's bug.

Pick: O1. Consumer repos with existing r1-r3-style records clear them by one fresh gate rerun after the fix (supersession requires the new run to open after the failed record closed, `advance-phase.ts:230-236`). No hook-state surgery should ship with this.

### D7 Proof

- O1 Red-first at the writer-to-parser boundary: extend the existing rendered-review fixture case so the written gate log is parsed with `parseLogFacts` under a non-null context for `test-audit-satellite-network` (throws today per F2, passes after), and under null context for the batch-lane read. Update the JSON-parse assertion at `run-fixtures.ts:4073-4074` to match the chosen shape with its reason recorded. Deliberate break: corrupt the skill string and watch it go red.
- O2 Full live dispatch through the hook to `advance-phase` close. Heaviest option; proves wiring O1 only composes. Nothing in the failure chain beyond F3-F4 is in doubt, and those already have their own tests.

Pick: O1, run via the existing `test:audit-satellite-network` suite (`package.json:32`) plus `bun run hooks:typecheck` if types move. Per standing design, the test must use the non-null context: a null-context-only test is exactly how this shipped broken (F5).

## Risks over the work's lifetime

- R1 Repeat writers. Hand-written frontmatter in each gate script drifts (skill renamed, key typo'd) and the next script-lane writer repeats F1. Removal: one shared facts-log writer used by `verify-network.ts` and this script (writer and checker share one definition). Worth naming as the elegant follow-on; building it inside this leaf widens D2.
- R2 Reader divergence masking. Null-context readers accept logs the hook rejects, so partial test coverage passes while close fails. Removal: D7's non-null-context assertion; long term, fewer null-context call sites.
- R3 Body-text traps. `batch-lane` and the hook scan the whole log text for `HALT:` / `status: failed` before or alongside parsing (`.claude/skills/_shared/scripts/batch-lane.ts:444-446`, `.claude/hooks/posttool/skill-completion.ts:325`). A success body that quotes a failed review line or the word HALT can flip a good run to failed. Removal: keep the body to the JSON stamp (whose `"status":"completed"` does not match `status:\s*failed`) and do not paste review prose into it.
- R4 Frontmatter contradictions. Adding a legacy `status:` key to the frontmatter invites the status/result agreement check (`log-facts.ts:148-152`). Removal: write only `skill`, `result`, `coverage`.
- R5 Stale consumer state. Fixed code does not clear already-recorded failure evidence in consumer repos. Removal: one rerun per affected phase (D6), stated in the leaf's done criteria so nobody hand-edits hook state again.
- R6 Envelope-without-log window. Pre-existing: the envelope is written before `runPerNetwork`, and the gate log last (F1), so a STATUS failure leaves `repairs.json` with no gate log; `batch-lane` then refuses with `GATE_LOG_MISSING`. The fix must not move the log write earlier to "help": last-write is what makes it a completion stamp.

## Questions

- Q1 (not obvious from intake): In a real orchestrator-produced dispatch of this route, is the dispatched handoff the same file as `gate_handoff_path`, and does it ever carry `work.items`? The script only ever sees the gate handoff, whose type has no `skill`/`work` (F-type at `verify-rendered-review.ts:53-58`), while the hook's unit-set check reads the dispatch handoff (`log-facts.ts:415-427`). If units can appear, D3's "omit units" fails and the script cannot know the unit ids from its own inputs. Needs one look at the producer before the leaf locks D3.
- Q2: Who names the real gate `outputs.log_path`, and does it end in `.md` or `.log.json` in production handoffs? The answer decides whether frontmatter-in-a-.json-file is only a fixture wart or also worth a producer rename note.
- Q3: Any reader outside this repo (trial ledger, live replay, consumer-side tooling) that `JSON.parse`s the whole gate log file rather than the stamp line? In-repo search found only the fixture (F-`run-fixtures.ts:4073`). If one exists, D3-O1 keeps the stamp but full-file `JSON.parse` still breaks on the frontmatter.
- Q4 (gates D2): Are `per-site` and `network-comparison` ever dispatched as skill completions today, or only invoked in-process/by script? And was `convertJsonLog`'s reject-under-context design (F2) a deliberate "script lanes are never dispatched logs" stance? If dispatched, D2-O2 becomes a live bug, not hygiene.
- Q5: On a clean gate run, does anything else in the completion path still read this log with context and impose route/entry facts (for example a `local_plans` expectation via write-time validation if a later tool edits the log)? `validate-log-route.ts:111-146` re-parses on edit with full context, so a minimal facts log must stay valid under that later read, not just the completion read.
- Q6: Should the subroutine's step 6 wording change from "writes the gate handoff's `outputs.log_path`" to name the facts contract explicitly, so a future editor does not "simplify" the script back to a stamp? Cheap insurance; door's call on wording scope.

## Summary of picks

Script writes the contract log (D1-O1), gate route only with the same-skill class recorded as an open follow-on pending Q4 (D2-O1), frontmatter plus kept JSON stamp with a hardcode
...[truncated 275 chars]