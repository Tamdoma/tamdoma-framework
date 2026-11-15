# selection-guard rebuttal — slot C (disagreements only)

## R1 · Open point 1, helper with no Read or Grep

Line: "A helper with no Read or Grep tool: unproven either way (C,D). C proposes a fallback line, ask the main session for the file. A: no Bash-only helper type found in this repo's skills (D searched none)."

Correction: Do not close this pitfall on that evidence, and keep the fallback clause. Skills are instruction text, not tool grants. The places that set a helper's tools are agent definitions and launch configs. My check of those also finds no such helper today, but it does find restricted launches (Skill-only and Task/TaskStop parents), so restricted tool sets are a live pattern in this repo and the child tool sets under them are not shown. The clause costs a few words in a message that is the whole leaf.

Evidence: better-than-training · `.claude/agents/` listing and `^tools:` frontmatter search, 2026-11-13 · only `README.md` and `_template/agent.md`, no instantiated agent. better-than-training · `allowedTools` search, 2026-11-13 · `.claude/workflow/scripts/record-mockup-bundle.ts` and `record-mockup-video.ts` launch with `allowedTools: ['Skill']`; `run-excluded-worker-proof.ts` launches with `['Task', 'TaskStop']`; no `disallowedTools` anywhere in `.claude/`.

## R2 · Open point 2, what a stopped run means

Line: "What a stopped run means (C Q2a, D Q-D3): A proposes the leaf lands with the audit change and states the audit agent's behavior on the new text unproven, as named-removals 3b worded it."

Correction: Disagree with treating this as A's proposal to record. The operator picked 3a over 3b, and the whole difference between them was paid proof (3a) versus a stated gap (3b). Landing with the behavior stated unproven turns a stopped 3a into a 3b outcome after up to USD 2 is spent. The round should name the stopped-run branch to the operator, under either flag value: land unproven, or hold the leaf. The outcome may be the same, but it is the operator's conversion to accept, since question 2 goes to them anyway.

Evidence: better-than-training · forks/named-removals.md `## Question` items 3a and 3b, and `## Taken` item 3, read 2026-11-13 earlier in this session · 3a "the audit is shown to still work", 3b "the work order says plainly that the audit agent's behavior on the new text is not proven", Taken "one paid capture after the change, with a tool-enforced stop of USD 2 and no paid retry".

## R3 · Question 1 reason overstates the Read/Grep swap

Line: "Reason: every one of the 7 ledger refusals was a Bash read that the Read or Grep tool can do (A,B,C,D)."

Correction: Not every one. The refused commands were chained multi-tool reads, and parts of them have no Read or Grep form: one starts `ls -la $F && cat -n $F`, another is a `for f in ...; do` loop over several files with `select-mockup.ts` named later. Recovery under 1a is split the command, move this file's reads to Read or Grep, keep the rest in Bash. The pick (1a) is unchanged; the reason should not promise a one-for-one swap. This also drops my C tag from that claim as worded.

Evidence: better-than-training · `.git/tamdoma-blocks.jsonl` `selection-writer` rows parsed in full, 2026-11-13 · row 3 (2026-10-17T17:08:47) `F=.claude/skills/_shared/scripts/mockup-dependencies.ts; ls -la $F && cat -n $F; echo "=== select-mockup"; cat -n ...select-mockup.ts | grep -n "UNRESOLVED...`; row 2 (2026-10-17T08:24:00) a `for f in _shared/scripts/inject-context.ts _shared/scripts/mockup-bundle.ts _shared/scripts/active-...` loop.

## R4 · D's per-request arithmetic for 2b

Line: "D: the recording made 5 requests for USD 0.57 to 0.72, about USD 0.11 to 0.15 each, so USD 0.50 covers about three more requests."

Correction: The average overstates the price of one more request in this recording, so the USD 0.50 margin is safer against a longer run of the same shape than the line says, and weaker against the run that actually trips it. Safer: input cost is front-loaded in cache creation (19,785 then 11,703 creation tokens, falling to 1,313 by the last request) while later requests mostly re-read cached context (cache reads 12,566 rising to 55,829), so a late request costs well under the run average. Weaker: a run that reaches USD 1.50 is already two to three times recorded cost, so its in-progress turn is not a recorded-shape turn; fresh tool output is new cache creation and a large reply is output-priced, either can make one turn exceed the average. My pick 2a is unchanged: since no value gives the literal ceiling, the margin still buys probability with proof cuts.

Evidence: better-than-training · `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/pass-two-review-notes/transcript-parent.jsonl` usage fields, parsed 2026-11-13 · cache_creation_input_tokens 19785, 11703, 4746, 7029, 1313; cache_read_input_tokens 12566, 32351, 44054, 48800, 55829; output_tokens 204 to 647. Model-knowledge · cache-read tokens price far below cache-creation and output tokens; no repo record I searched prices one request of this capture in dollars, so the per-request dollar split itself stays unproven here.
