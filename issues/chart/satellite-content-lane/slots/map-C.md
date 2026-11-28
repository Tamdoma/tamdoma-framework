# Map C: satellite-content-lane (#876 to #880)

Checked against current main at bc8ea67550, not the reporter's installed a1fa171 copies.

## Surfaces

### #876 required facts vs allowlist. Cause confirmed, one part refuted.

- `.claude/skills/write-satellite-content/scripts/page-brief.ts:pageBrief` (line 96 builds `proper_noun_allowlist`, line 121 copies `direction.required_facts` into every brief). Two independent inputs in one object, never compared.
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts:buildPageProperNounAllowlist` (1423) takes site list, title subjects, dilutor titles, citation publishers, regions. No direction input. `unknownProperNoun` (1457) and `assertKnownProperNouns` (1476) reject at assembly and verify.
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts:siteInputs` (258) sets the no-geography site allowlist to client name, target city, author. `siteRegionNames(config, siteId)` (256) is the only region source.
- `.claude/skills/write-satellite-content/scripts/check-editorial-direction.ts:loadSiteDirection` checks schema and `section_intents` coverage only. It never reads `required_facts` against anything. Confirmed.
- `.claude/skills/write-satellite-content/scripts/editorial-direction.ts:parseDirection` schema-checks `required_facts` as string array (line 25). Confirmed.
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` (327) unions the brief allowlist with `buildReviewProperNounAllowlist(provider_context)` and a rebuilt page allowlist. Required-fact names enter none of these.
- Refuted in part: "a required fact every page must carry." `subroutines/phases/prep.md` section "Editorial direction" says required facts are "stated where relevant — never stock wording and never an instruction to repeat a disclosure on every page." The defect is narrower and still real: where a fact is relevant, its multi-token names are unlandable. Also `PROPER_NOUN_RUN` in content-weaver-contract.ts (1337) matches only runs of 2+ capitalized tokens, so single-token place names (Roswell) were never checked at all.
- Closed fixes: #559 is in the code (`regions` and dilutor citation publishers in buildPageProperNounAllowlist named param, 1444 to 1448) and #319 is in `buildReviewProperNounAllowlist`/`sourcedProperNouns` (1361 to 1401). Neither reads direction. The gap #876 names is exactly the part they did not cover.

### #877 agent rewrote script log. Cause confirmed.

- `.claude/skills/write-satellite-content/scripts/verify-network.ts` (2946 to 2980) is the only script in the repo that writes log-facts frontmatter (`result: DONE|FAILED`, `coverage: complete`). It writes to the phase handoff's `outputs.log_path`, the same file the session agent owns for phase close.
- On `verdict === 'halt'` it deletes findings and repairs (2984 to 2988) and returns 1. On pass or fail it calls `gateRepairsMain(['emit', ...])` (2983).
- `.claude/skills/_shared/scripts/gate-repairs.ts:emitRepairs` (398) already computes the verdict from findings.json: a halt verdict prints `HALT_NOOP` and writes no envelope. So a bound repairs envelope already proves the producer did not halt, for every gate that goes through emit.
- `.claude/skills/_shared/scripts/batch-lane.ts:repair` (458 to 468) then re-reads the gate log and refuses `GATE_LOG_HALTED` on a halt signal, FAILED outcome, or residue coverage (`parseLogFacts` from `.claude/hooks/infrastructure/log-facts.ts`). This is the check the agent's edit tripped.
- `.claude/hooks/infrastructure/log-facts.ts:parseCoverageFact` (124 to 130) requires residue obligations as a YAML list of strings, so an unquoted `: ` in prose makes js-yaml return a mapping and the facts unresolved. Confirmed as parser behavior, not verify-specific.
- `subroutines/phases/verify.md` section "1. Collect" says a missing verdict "opens the judgment step and is not a phase halt." Nothing in verify.md tells the agent to record that as residue, and nothing stops it from editing the frontmatter. The log-facts contract header (log-facts.ts lines 1 to 9) says machines read frontmatter only and the body is free prose. The agent edited the machine part.
- Closed fixes: #392 (gate-repair-verdict leaf, `.claude/hooks/tests/gate-repair-verdict.test.ts`) kept the log check on purpose for agent-authored review gates and made those routes write DONE instead of HALT. #680 added accepted-residue excuse at skill-completion (`.claude/hooks/posttool/skill-completion.ts` residueExcused, 364) but batch-lane.ts repair has no acceptance path. #877 is a different producer: a script-written log later edited by the session.

### #878 bare business name as repeated sentence. Cause confirmed, sharper than reported.

- The floor is `.claude/skills/_shared/libraries/network-text/index.ts:bodyTextUnits` (375). Table cells emit as `kind: 'cell'` units on the compared side (418 to 424). Paragraph and list text emits sentence units through `sentenceTexts` (441).
- In the collector (index.ts 830 to 840), entries get `exempt: unit.kind !== 'cell' && (exemptNorms.has(norm) || isDossierRow(...))`. A cell can never be exempt, even when its text exactly matches a mark. That one expression is the table-cell half of the report.
- `rankedDataRows`/`isDossierRow` (485 to 517) are the #561 fix: exact whole-unit matches against provider name, name + city, name + "based in" + city, but only inside the ranked `<ol>` of a `topn_list` page (`dataRows` is null for every other kind, 830). A comparison page or a bullet lead-in gets nothing.
- `pageMarks` (542) builds exemption marks from supplied facts, quotations, bound passages, headings, titles. A bare client name is none of those.
- `.claude/skills/write-satellite-content/subroutines/shared/cross-site-copy-rule.md` section "Exempt matches" matches the code, including "A sentence is never exempt only because it names a topic term or provider."
- `.claude/skills/write-satellite-content/scripts/verify-network.ts:collectPageCopy` (1344) is a second collector for the evidence side with its own marks and the same `isDossierRow` filter (1404). Its comment (1391) warns the full list feeds `evidence_sha256`, so the two collectors must stay consistent or bound verdicts stale.
- Closed fixes: #561 is present but scoped to ranked rows. #428 is present as markdown-it token prose plus sentence-splitter (index.ts header at 284, `inlineProse` 303). #878 is the same class on two shapes neither fix reached: cells (hard-coded non-exempt) and non-ranked lead-ins.

### #879 anchor_judgments fields unstated. Cause confirmed.

- Fields have three machine homes already: `content-weaver-contract.ts:AnchorJudgment` (1482, `anchor_text`, `target_url`, `verdict: YES|NO`, `rationale`, optional `session_id`/`tool_use_id`), `.claude/skills/write-satellite-content/data/page-evidence.schema.json` `$defs/anchor_judgment` (93), and the same `$defs` copied in `data/weave-manifest.schema.json` (167). `assemble-page.ts` loads page-evidence.schema.json (84) and validates judgments through `validateAnchorJudgments` (contract 1555).
- Worker-facing text states none of it. `.claude/skills/write-satellite-batch/SKILL.md` section "Work" spells `claim_bindings` fields in full and says only "one anchor judgment for every link." `.claude/skills/write-satellite-content/kit/quickref.md` section "Anchor judgments" names the two keys, no entry fields. `subroutines/shared/repair-page-procedure.md` (line 15) names `verdict` and `rationale` only. The same SKILL.md forbids reading files outside `work.items`. Confirmed exactly as reported.
- Injection path: `.claude/skills/_shared/scripts/context-build.ts` (250 to 255) injects the parent kit `quickref` and one `contracts` markdown file (write-satellite-content SKILL.md frontmatter kit block names quickref.md and cross-site-copy-rule.md). There is no mechanism that injects a JSON schema or a schema `$defs` excerpt. `inject-schema-facts.ts` is unrelated (SEO schema-plan tokens).
- Contributing stamp loss is already covered on main: write-satellite-batch SKILL.md "Work" says never rewrite evidence or pages after `ASSEMBLY_OK`, and finalize halts `EVIDENCE_UNSTAMPED` (the #634 fix). The worker's helper violated a stated rule. That helper-writing habit is #880's root, not new #879 work.
- Closed fixes: #519 (invented ids, stock rationales) and #634 (unstamped evidence) touch the same draft but neither states its fields to the worker.

### #880 shared scratchpad. Cause confirmed for Bash, already fixed for Write and Edit.

- `.claude/hooks/validation/validate-fork-scratch.ts:validateForkScratch` blocks a fork Write or Edit under `scratchpad_dir` outside `<scratchpad_dir>/<agent_id>/`, and the block message names the fork's own dir. `.claude/hooks/tests/fork-scratch.test.ts` proves it over recorded payloads. Its header states the accepted gap: "a fork Bash write under scratchpad_dir is not routed to this Write/Edit hook at all" (AC6). This is the landed #51 and #434 fix.
- #880's damage ran through that gap. `hash.sh` and `finish.sh` helpers are Bash-created files, and write-satellite-batch SKILL.md "Work" invites them: the final-body hash is two long inline `bun -e` commands a worker naturally saves as a script instead of retyping per unit.
- Nothing assigns scratch space up front. A grep for `scratchpad` across `.claude/skills/` returns no skill guidance (only admin-factory-update test fixtures). The hook's own-dir exists but a fork learns it only after a blocked Write, and Bash users never hit the block.
- Dispatch surfaces: `.claude/skills/meta-batch-slot-*/SKILL.md` are generated by `.claude/skills/_shared/scripts/make-batch-slots.sh` and only render via `inject-context.ts --render`. Handoffs are minted by `.claude/skills/_shared/scripts/batch-size-fit.ts:batchHandoffJson` (56), which already stamps a unique `id` and `outputs.log_path` per batch, and staged by `batch-lane.ts:emitHandoffs` (164). Ten-plus batch worker skills share this path (write-batch, design-compose-batch, test-check-batch and siblings declare `batch:` blocks), and 92 skills declare `context: fork`. A fix in write-satellite-batch alone leaves every other forked batch skill with the bug.
- Contributing b19 `sed` over sibling bodies is the same Bash gap on repo paths, which validate-fork-scratch explicitly does not judge. #800's landed fix (unit-complete-by-own-content: verify and finalize read each unit's own evidence) limited the harm after the fact. It does not prevent the write.
- Unproven: which fork cleared the scratchpad, or whether the harness cleared it on a fork exit (intake states the fork transcripts were not inspected). No surface in this repo clears the parent scratchpad.

### Adjacent open work on the same files

- `issues/open/one-home-copies/specs-hold-no-copies` edits `batch-lane.ts` `reconcile --add` and `repair`'s `SITE_ANNOTATION_INPUT_KEYS`. Different functions from #877's repair log check (458) and #880's emit path, same file. Sequencing matter only.
- `issues/chart/satellite-batch-state` (handed off) owns page currency and copy-review binding in verify-network. It does not touch the gate log write, the allowlist, or network-text exemptions.

## Split

Five independent outcomes, five leaves. No hard dependency between any two. Two file overlaps set merge order only.

- S1 #876: write-satellite-content only (content-weaver-contract.ts, page-brief.ts).
- S2 #877: shared gate outcome (verify-network.ts log write, batch-lane.ts repair, gate-repairs tests). Touches batch-lane.ts, as does S5 and the open specs-hold-no-copies leaf.
- S3 #878: _shared network-text library plus cross-site-copy-rule.md. verify-network.ts collector consistency is part of this leaf.
- S4 #879: write-satellite-batch SKILL.md text plus one agreement test.
- S5 #880: shared batch dispatch (batch-size-fit.ts handoff, batch-lane.ts emit, one injected instruction line). Covers every batch-lane worker skill at once.
- S4 and S5 both change what a batch fork sees, in different files. They can land in any order. S1 and S3 both sit in the content lane but share no function.

## Forks

### F876 Required-fact names: derive the allowlist, or refuse the fact?

- O1 Derive. `pageBrief` feeds capitalized runs from `direction.required_facts` into the page allowlist, reusing the existing private `runEntries` (content-weaver-contract.ts 1338) through a new named input on `buildPageProperNounAllowlist`. The mandate and the permission then come from one text and can never diverge. Breaks: any name the prep agent writes into a fact becomes allowed on every page of the site, so the allowlist stops being an independent check on the direction itself. A wrong or invented place in a fact lands everywhere instead of failing loudly.
- O2 Refuse at brief construction. `pageBrief` runs `unknownProperNoun(fact, allowlist)` per required fact and throws naming site, fact and noun. Prep stops before batches. Breaks: the prep agent's only lawful edit is the direction file, so refusal in practice means narrowing the fact, which is today's outcome (weaker local signal) moved earlier. The legit home for a service-area name is config regions or the dossier, neither of which the direction step writes.
- O3 Check in check-editorial-direction.ts. That gate would need dossier, persona, sitemap and topic facts to rebuild per-page allowlists, duplicating `prepare-briefs.ts:siteInputs`. A second copy of the allowlist inputs, free to drift. Rejected.
- O4 Drop `required_facts` from briefs. Removes operator-required scope facts, which prep.md "Editorial direction" says stay required. Rejected.
- Pick O1. The fragile part is two lists that must agree. O1 deletes the agreement; O2 keeps both lists and adds a check, against lock 3a. The direction is already the prep agent's sourced statement of what the site must carry, and names sourced from dossier fact claims already enter the allowlist the same way through `sourcedProperNouns`. O1 extends that existing pattern to one more sourced text. Derive inside `pageBrief` from `inputs.direction`, not in prepare-briefs, because verify-network rebuilds repair briefs through the same function (page-brief.ts header) and both callers must get identical briefs.

### F877 Script outcome: move the fact, tolerate edits, or forbid edits?

- O1 Remove the second writer and the redundant reader. verify-network stops writing log frontmatter; the session agent writes the phase log at `outputs.log_path` like every agent-authored gate. `batch-lane.ts repair` drops its gate-log read and trusts the bound envelope: `gate-repairs.ts:emitRepairs` writes no envelope on a halt verdict (398), verify-network deletes repairs on halt (2984), and repair already binds envelope to gate handoff id and receipt dir (445 to 456). `GATE_LOG_HALTED`, `GATE_LOG_MISSING` and their gate-repairs-adapter tests are deleted. Breaks: a phase that halts after emit (agent discovers a problem post-run) no longer blocks repair dispatch through the log; skill-completion still vetoes that log at phase close, which is the consumer that acts on it. Any gate whose envelope is hand-written without emit loses the halt proof. The leaf must grep for hand-written envelopes first; if one exists, repair reads the findings.json `verdict` beside the repairs file instead of the log, same receipt dir, no new file.
- O2 Tolerate agent edits: repair ignores residue when repairs exist. This is signpost 5b, already rejected, and it teaches readers to guess which log fields count. Rejected.
- O3 Forbid the edit with a rule or a hook check on script-written logs. A text rule is what failed; a hook that diffs frontmatter against a script stamp is new machinery guarding a file that should not hold the fact. Rejected under lock 3a.
- O4 Script writes its outcome to a second, script-only log file and repair reads that. Two logs for one phase, a second copy of the outcome beside findings.json `verdict`, which already holds it. Rejected under lock 1a.
- Pick O1. findings.json `verdict` plus the emit no-op on halt is the one existing script-owned outcome. Everything else is a second home. The agent keeps a log it fully owns, so a residue note about a pending judgment harms only its own phase close, with a clear repair message, and never the repair lane.

### F878 Bare name: exempt the name, exempt cells, or change the splitter?

- O1 A whole unit equal to a dossier name is data, not a sentence. Generalize `dossierRowForms` (network-text index.ts 471) beyond ranked lists: in the collector, a cell or sentence unit whose normalized text exactly equals the client name or a geography provider's name forms (name, name + city, name + based in + city) is exempt. The collector already resolves dossier and geography (812). Delete the `unit.kind !== 'cell'` hard exclusion as part of this, so cells use the same marks as sentences. Breaks: a genuinely authored one-line unit that is exactly "Name based in City" repeated across sites stops flagging. Bounded, because the match is the whole unit, not a unit that mentions the name.
- O2 Exempt all table cells. Comparison cells carry authored sentences; this hides real repeats the floor was built to catch. Rejected.
- O3 Teach the splitter that a unit with no predicate is not a sentence. A grammar heuristic inside `sentenceTexts` misclassifies fragments in both directions and moves the bug. Rejected.
- O4 Make writers record the name in evidence `quotations`. A per-page chore that drifts and misuses quotations for a label. Rejected.
- Pick O1. It is the #561 rule with its two accidental limits removed (ranked list only, cells never). cross-site-copy-rule.md "Exempt matches" gains one line for a unit that is only a dossier name, and the "never exempt only because it names a provider" line stays true for sentences that mention a name. The same change lands in verify-network.ts `collectPageCopy` mark handling so the evidence projection and the compared projection agree, or `evidence_sha256` moves under bound verdicts.

### F879 State the fields: prose in the kit, or inject the schema?

- O1 One prose line in write-satellite-batch SKILL.md "Work", beside the existing `claim_bindings` shape: each entry `{anchor_text, target_url, verdict: YES|NO, rationale}`. Plus a test that derives the required field list from `page-evidence.schema.json` `$defs/anchor_judgment.required` and asserts each name appears in the rendered batch context, the same derive-from-source pattern as `test/cross-site-copy-rule.test.ts`. Breaks: prose is a fourth copy of the shape, but the test makes drift a red build instead of a silent one.
- O2 Inject the schema excerpt through context-build. No such mechanism exists; kit injection takes markdown file paths only (context-build.ts 250). Building a schema injector for four field names is new machinery, and raw JSON schema in every batch context costs tokens on all 57 batches to say less than one line. Rejected for now. It becomes right only if several worker contracts need schema excerpts.
- O3 Point workers at the schema file and relax the read rule. Reopens the read-scope work the lane closed, and workers read a 100-line schema to find four names. Rejected.
- Pick O1. Also fix `subroutines/shared/repair-page-procedure.md` line 15 in the same leaf so repair units name the same four fields instead of two. quickref.md "Anchor judgments" keeps its summary and gains no second field list; the SKILL.md line is the one worker statement.

### F880 Per-fork scratch: dispatch assigns it, the hook guards Bash, or the need is removed?

- O1 Batch dispatch assigns scratch per batch. `batchHandoffJson` (batch-size-fit.ts 56) already mints the unique id and `outputs.log_path`; add `outputs.scratch_dir` derived from that id under the log dir, created by `emitHandoffs`, and one injected instruction line at the shared layer (the handoff renders into every fork's context through inject-context) stating helpers go only there and nothing outside it is deleted. Every batch-lane worker skill inherits it with no per-skill edit. Breaks: scratch dirs accumulate beside logs unless the lane cleans them; a fork can still ignore the path and write to the shared scratchpad through Bash, so this removes the reason, not the ability.
- O2 Extend validate-fork-scratch to Bash. Shell command parsing to find scratch writes (`bun -e` file writes, heredocs, `sed -i`, redirects) is guesswork, and the landed leaf already weighed and accepted this gap (fork-scratch.test.ts header, AC6). New evidence says Bash is the dominant path, which reopens the question, but a parser that misses one spelling gives false safety. Not the primary fix.
- O3 State the hook's `<scratchpad_dir>/<agent_id>/` dir up front in the worker skill text. The render that produces fork context runs as a shell command and has no proven access to the fork's agent_id; context-build.ts reads no agent env. And that dir still sits inside the shared scratchpad a sibling's Bash `rm` can clear. Rejected as the mechanism; the hook keeps guarding Write and Edit as backstop.
- O4 Remove the helper motive for this skill: replace the two inline `bun -e` final-body commands in write-satellite-batch SKILL.md with one named script under write-satellite-content/scripts. Removes the main reason these workers wrote helpers at all. Does nothing for other batch skills' helpers.
- Pick O1, with O4 folded into S4 or S5 as a small same-file removal. O1 is lock 4a: the shared layer that mints per-batch identity already exists, and scratch is one more per-batch output. The parent session's own scratch files are then safe by irrelevance: no fork has a reason to enter the session scratchpad. Who cleared the scratchpad in the reported run stays unproven and is not needed for this fix to hold.

## Pitfalls

- P1 (§F876 O1) An invented place in a required fact becomes allowed site-wide. What removes it: nothing in O1. It is the accepted cost, bounded by the prep agent already being trusted to write the fact from site evidence, and by `unknownProperNoun` still rejecting every name no sourced text carries. If the chart will not accept that cost, O2 is the fallback and P1 inverts into prep friction.
- P2 (§F876) Deriving only in prepare-briefs would make repair briefs differ from prep briefs. Removed by deriving inside `pageBrief`, the one constructor both callers share.
- P3 (§F877 O1) Deleting the repair log check could dispatch repairs from a gate whose phase later halted. Removed for script gates by emit's halt no-op plus verify's repairs deletion. For agent gates, skill-completion remains the log consumer at phase close. Residual risk is a hand-written envelope; the leaf greps for one before deleting the check, and falls back to reading findings `verdict` if found.
- P4 (§F877) The residue-colon YAML failure survives O1 for every agent-written log. It now blocks only the writer's own phase close. Fixing `parseCoverageFact` to accept prose obligations is separate work; the chart should not silently widen the frontmatter format inside this leaf.
- P5 (§F878 O1) The exemption hides a real repeat shaped exactly as a bare name line. Bounded by whole-unit exact match. A name inside an authored sentence still flags, which the proof must show.
- P6 (§F878) Two collectors (network-text compared side, verify-network `collectPageCopy` evidence side) implement exemptions twice. Any fix applied to one only stales bound verdicts or splits the rule. The leaf changes both or deletes one path onto the shared marks function.
- P7 (§F879 O1) Prose field list drifts from the schema. Removed by the derive-from-schema agreement test. The pre-existing three machine copies (TS type, two schema `$defs`) stay a drift risk outside this chart.
- P8 (§F880 O1) Per-batch scratch dirs accumulate and a fork can still `rm` outside its dir through Bash. Cleanup belongs to the lane that creates the dir (emit or sync), named in the leaf. The Bash ability is not removed; the invariant is "no fork needs shared space," which is what the reported damage actually required.
- P9 (§F880) Fixing only write-satellite-batch repeats #434's history: the same bug already recurred across two skills. Removed by putting the assignment in batchHandoffJson, where every batch worker gets it.

## Reuse or removal

Reuse:

- `runEntries` and the `sourcedProperNouns` pattern (content-weaver-contract.ts 1338, 1364) for F876. No new extractor.
- `pageBrief` as the one brief constructor for F876. No new prep check script.
- findings.json `verdict` and `gate-repairs.ts:emitRepairs` halt no-op for F877. No new outcome file.
- `dossierRowForms` exact-match forms and `pageMarks` (network-text index.ts 471, 542) for F878. No new exemption list.
- The derive-from-source agreement test pattern in `test/cross-site-copy-rule.test.ts` and `test/direction-instructions.test.ts` for F879.
- `batchHandoffJson` id and log_path minting, and the existing validate-fork-scratch hook as Write and Edit backstop, for F880.

Removal:

- verify-network.ts log-facts write (2946 to 2980) under F877 O1. The script keeps findings, repairs and copy-evidence writes.
- `GATE_LOG_HALTED` and `GATE_LOG_MISSING` branches in batch-lane.ts repair (458 to 468) and their cases in `.claude/hooks/tests/gate-repairs-adapter.test.ts`, replaced by the envelope binding that already exists.
- The `unit.kind !== 'cell'` exemption exclusion in network-text collector (838) under F878 O1. Cells take the normal marks path.
- The two inline `bun -e` final-body commands in write-satellite-batch SKILL.md, replaced by one named script under F880 O4. This also removes the helper-script motive behind #879's stamp loss.
- Nothing in check-editorial-direction.ts grows under F876 O1. No new gate, no new check file in any leaf.

## Proofs

All deterministic, fixture-based, no live model, no live host (lock 6a).

- T876 In `test/prepare-briefs.test.ts` style (existing pattern at line 743 uses `unknownProperNoun` against a built brief): a fixture direction whose required fact names a multi-token place absent from config regions and dossier. Run the real prep entry. Assert every brief of the site passes `unknownProperNoun(fact, brief.proper_noun_allowlist) === null` and an invented two-token name still returns non-null. Boundary: brief construction, where both fields are born.
- T877 In `.claude/hooks/tests/gate-repairs-adapter.test.ts` style: emit a real envelope through `gate-repairs.ts emit`, then rewrite the gate log to PARTIAL with a residue exactly as reported. `batch-lane.ts repair` exits 0 and writes repair handoffs. Companion: a halt-verdict findings file through emit writes no envelope (already covered) and repair has nothing to dispatch. Boundary: the repair CLI, the consumer that refused.
- T878 In `_shared/libraries/network-text/network-text.test.ts`: two fixture sites sharing a comparison table whose cell is exactly the client dossier name, and a bullet lead-in that is exactly a provider name. `collectNetworkText` plus `repeatGroups` yields no group for those units. Negative control in the same test: an authored sentence mentioning the client name, repeated verbatim across the sites, still groups. Boundary: the collector both verify paths read.
- T879 Render the real batch context with `buildContext` for a fixture write-satellite-batch handoff (pattern in `test/cross-site-copy-rule.test.ts`): read required fields from `data/page-evidence.schema.json` `$defs/anchor_judgment` inside the test and assert each appears in the rendered worker context. Boundary: what the fork actually sees.
- T880 Drive `batch-lane.ts create` over a fixture manifest: each emitted handoff carries `outputs.scratch_dir` distinct per batch id, the directory exists, and the rendered slot context names it. Boundary: dispatch output, the layer that assigns identity.

Cannot be proven this way:

- That a live fork stops reading scripts (#879) or uses its scratch dir (#880). Both are model behavior. The proofs cover that the context and the path now exist. The next consumer run is the only evidence, and no leaf should gate on it.
- Who cleared the parent scratchpad in the reported run (#880). The fork transcripts were not captured and the fix does not depend on it.

## Questions the intake does not ask

- Q1 Landable is not landed. Nothing reads `required_facts` at verify to check a fact is stated anywhere on the site; grep shows only prep, briefs and tests. After #876 a writer may still omit the fact where relevant and no check notices. Is presence in scope, or only landability as the expected behavior states?
- Q2 `unknownProperNoun` only sees 2+ token capitalized runs (content-weaver-contract.ts 1337). Single-token invented names pass today on every page. The allowlist guard is weaker than every report assumes. In scope for this chart or a separate seed?
- Q3 verify-network is the only script writing log facts. Is that a deliberate exception or drift? F877 O1 assumes drift and normalizes it. If a script-owned gate log is wanted as a pattern for future script gates, F877 flips to O4 and the chart should say so.
- Q4 Residue obligations are prose forced through YAML list syntax (log-facts.ts 124). Every agent log in the framework carries the colon failure. Does the chart want the parser to accept prose, or is that a function-over-form cleanup for a later seed?
- Q5 The anchor judgment shape already lives in three machine homes (TS type plus two schema files). #879's test pins prose to one schema. Who pins the schemas to the TS type?
- Q6 b19's `sed` over sibling batch bodies (#880 contributing) is a write-scope failure on repo paths, not scratch. Per-batch scratch does not address it. Is Bash write scope per batch a seed of its own, or accepted under the same AC6 decision as fork-scratch?
- Q7 #878's expected behavior says "client or provider" name. The client name comes from the dossier client record; provider names from the site's geography. A comparison page on a site with no geography (the prepare-briefs no-geography path) has provider names from where? The leaf needs the collector's name source for that case named before it starts.
