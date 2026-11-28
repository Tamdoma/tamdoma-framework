# Map A: satellite-content-lane (#876 to #880)

Main at bc8ea67550, 2026-11-25. Code paths relative to /home/ivan/Work/infra/tamdoma/framework/.claude/skills/.

## Surfaces

### #876 required facts vs allowlist (cause confirmed)
- `write-satellite-content/subroutines/phases/prep.md` (direction step): the prep agent writes `required_facts`, "facts the site must carry, stated where relevant". No rule says which proper nouns a required fact may name. Note: "stated where relevant" means the report's expectation that every page carries the sentence is wrong; the real defect is that the fact is landable on only 2 of 49 pages.
- `write-satellite-content/scripts/check-editorial-direction.ts` `main`/`loadSiteDirection`: checks schema, page-kind intent coverage and cross-site intent collisions. Never reads `required_facts`. It runs before `prepare-briefs.ts` (prep.md order), so it is the earliest script point.
- `scripts/editorial-direction.ts`: schema only, `required_facts: string[]`.
- `scripts/prepare-briefs.ts` site inputs (around the `allowlist` const): site allowlist = client name + target city + author for no-geography sites, else `buildReviewProperNounAllowlist`; regions from `siteRegionNames`.
- `scripts/page-brief.ts`: copies `direction.required_facts` into every brief, and builds `proper_noun_allowlist` with `buildPageProperNounAllowlist` (site list + title subject runs + dilutor titles + citation publishers + regions).
- `scripts/content-weaver-contract.ts` `buildPageProperNounAllowlist`, `unknownProperNoun`: the one allowlist builder and the one noun scan; `assemble-page.ts`, `verify-network.ts`, `home-display.ts` all call them.
- The places named (North Fulton, Mountain Park, Chattahoochee Nature Center) have no source in any input: the allowlist is doing its job. Adding required-fact nouns to the allowlist would launder unsourced names.

### #877 verify log vs repair lane (cause confirmed)
- `write-satellite-content/scripts/verify-network.ts` (log write near the end of `main`): the script writes the whole log, `result: DONE|FAILED`, `coverage: complete`. On halt it deletes `findings.json` and `repairs.json` and returns 1; otherwise it writes findings and calls `gate-repairs.ts emit` to write `repairs.json` with `gate_handoff_id`.
- `_shared/scripts/batch-lane.ts` `repair`: checks `gate_handoff_id`, receipt dir, then reads the gate log: `matchHaltSignal`, `parseLogFacts`, refuses `FAILED` or `coverage.kind === 'residue'` as `GATE_LOG_HALTED`. Comment: "Same outcome rule as skill-completion.ts".
- `test-verify/SKILL.md` epilogue: on halt writes neither findings nor repairs. So for script-emitted envelopes (`gate-repairs.ts emit`), a bound `repairs.json` already exists only for a non-halted run. Open: do all repairs producers (test-audit-design-impeccable phases, test-verify, verify-network) remove a prior envelope on halt? If yes, the log read in `repair` is redundant with the envelope and can be removed (signpost 5a: the script's fact lives where only the script writes it).
- `verify.md` § 1 Collect already says a missing verdict "opens the judgment step and is not a phase halt"; the agent ignored it. The skill completion hook (`.claude/hooks/posttool/skill-completion.ts`, `.claude/hooks/infrastructure/log-facts.ts`) also reads the log; agent edits to a script-written log can still change phase close. Not yet inspected how far.

### #878 bare client name as a repeated sentence (cause confirmed in rule; splitter likely)
- `write-satellite-content/subroutines/shared/cross-site-copy-rule.md` § Exempt matches: no case for a bare name.
- `scripts/verify-network.ts` `collectPageCopy`: sentences from `positionedPageSentences(body)`; exempt by marks; dossier rows removed only for `topn_list` (`rankedDataRows`, `isDossierRow`, #561). `clientTerms` is already passed in. A table cell or bullet lead-in holding only the client name becomes its own "sentence".

### #879 anchor_judgments fields (cause confirmed)
- `write-satellite-batch/SKILL.md` § Work, page unit: restates `claim_bindings` fields in prose, gives no `anchor_judgments` entry shape, and forbids reading anything outside `work.items`.
- `write-satellite-content/data/page-evidence.schema.json` holds the full contract (`anchor_judgment` def) and `assemble-page.ts` validates against it. One executable contract already exists; the worker just cannot read it.

### #880 shared scratchpad (pattern confirmed, mechanism unknown)
- `meta-batch-slot-*/SKILL.md`: `context: fork`, `background: true`, renders the worker via `_shared/scripts/inject-context.ts --render`. No scratch guidance anywhere in skills or the workflow (grep "scratch").
- Root cause candidate: `write-satellite-batch/SKILL.md` § Work asks workers to hash the final body with two long inline `bun -e` one-liners. Workers wrap them in `hash.sh`/`finish.sh` helpers in the shared scratchpad, which is what collided. "Bash is only for assemble-page.ts and hashing."
- #51 (closed by session-lease commit 0723ac0a59, which did not touch scratch) and #434 (closed by operator, no fix) never fixed it.

## Split

Five independent outcomes, one destination (framework). No real dependency. #879 and #880 may touch the same SKILL.md paragraph; that is file overlap, not a dependency. Each report is its own completion owner (standalone issue), matching this session's earlier handoffs.

## Forks

- F1 #876: (a) `check-editorial-direction.ts` refuses a required fact holding a proper noun outside the site-wide allowlist (same `unknownProperNoun`, site list + regions from one shared function lifted out of `prepare-briefs.ts`), and prep.md states the rule (writer and checker share one rule); (b) add required-fact nouns to the allowlist: launders unsourced names, rejected; (c) drop `required_facts`: loses operator scope facts. Pick (a).
- F2 #877: (a) `batch-lane.ts repair` stops reading the gate log; a bound envelope is the outcome, provided every producer removes the envelope on halt; (b) verify-network writes its outcome to a script-only file the repair lane reads; (c) prose rule "do not edit the log". Pick (a) if the producer check holds, else (b). Open: what the completion hook does with the agent's residue edit.
- F3 #878: (a) `collectPageCopy` drops a sentence whose normalized text equals a client term or a geography provider name, and the rule's Exempt matches gains the same line; (b) exempt all table cells: hides real repeats. Pick (a). Check whether it subsumes `isDossierRow`.
- F4 #879: (a) the worker may read `page-evidence.schema.json` (named in § Work) and the restated `claim_bindings` prose is cut to the key semantics the schema does not state; (b) restate `anchor_judgments` fields in prose: a second copy. Pick (a).
- F5 #880: (a) replace the two inline hash one-liners with one committed script (same contract functions) so workers need no helper, and the slot render (shared layer, 4a) names a per-batch scratch folder for any temp file; (b) per-batch scratch only; (c) hash script only. Pick (a) pending the consultants' read of Claude Code's fork scratchpad behavior.

## Pitfalls
- A site-wide noun check that differs from the per-page one: removed by building the check from the same `buildPageProperNounAllowlist`/`unknownProperNoun`.
- Removing the log read while one producer leaves a stale envelope on halt: removed by checking each producer before the pick.
- A bare-name exemption that also hides a name-plus-sentence repeat: exact normalized equality only.
- Other forked batch skills keep the scratch bug: fix at the slot render, not in one skill.

## Proofs
- F1: fixture network, a required fact naming an unlisted place refuses; an allowlisted one passes.
- F2: fixture gate handoff + envelope + agent-edited log; repair dispatches; halted run (no envelope) refuses.
- F3: two fixture sites with the bare client name in a table cell: no finding; a real repeated sentence still flags.
- F4: read check only; the rendered worker context names the schema path.
- F5: the hash script prints the same hash assembly accepts (existing fixture); rendered slot context names a per-batch folder.
