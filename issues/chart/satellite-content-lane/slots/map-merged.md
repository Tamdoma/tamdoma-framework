# Merged map: satellite-content-lane (#876 to #880)

Sources: slots/map-A.md, slots/map-B.md, slots/map-C.md. Tags name the slots whose own file states the point. The map returns hold each slot's blind per-fork notes (pick, rejected options, evidence, pitfalls, questions), so this merge also serves as the fork notes for F1 to F5.

A checked on main after reading: `validate-fork-scratch.ts` exists for Write/Edit only and its header says Bash is not covered (B,C confirmed); `gate-repairs.ts emitRepairs` prints `HALT_NOOP` and writes no envelope on a halt verdict (C confirmed); network-text collector sets `exempt: unit.kind !== 'cell' && ...` (B,C confirmed); nothing in verify-network.ts reads `CollectedPage.sentences` (B confirmed); `writeLogFacts` is called by many scripts (dev-cf-domain-purchase, dev-cf-pages-deploy, rendered review), so C's "verify-network is the only script writing log facts" is wrong; verify-network is the only one hand-rolling the YAML (B). The fork-scratch hook (30eb2e894c) is an ancestor of the reporter's release a1fa171, so the reported overwrites went through Bash, not Write/Edit.

## Split (A,B,C)

Five independent outcomes, one destination (framework), no dependency. File overlaps (batch-lane.ts with the open specs-hold-no-copies leaf, write-satellite-batch SKILL.md between #879 and #880) set merge order only. One standalone issue per report (A).

## F1 #876 required facts vs allowlist

- Cause confirmed (A,B,C). Report's "every page must carry" refuted: prep.md says "stated where relevant" (A,C). Defect: a fact's names are landable on few or no pages.
- 1a Refuse at prep: `check-editorial-direction.ts` runs `unknownProperNoun` on each required fact against the site-wide allowlist (site list + regions), built by one extracted `buildSiteProperNounAllowlist` that also replaces the three duplicated ternaries in prepare-briefs.ts, verify-network.ts and home-display.ts; prep.md states the rule (A,B). Cost: the gate reads providers.json and persona.json (B); a fact naming a page-title subject is refused site-wide (A).
- 1b Derive: feed the facts' capitalized runs into the page allowlist inside `pageBrief` (C). Cost: invented names become allowed site-wide (A,B,C agree on the cost; C accepts it, A,B reject). The places in the report have no source in any input (A).
- 1c Refuse in `pageBrief` (C's O2): same refusal later, after the gate.
- 1d Drop `required_facts`: loses operator scope facts (A,B,C reject).
- Open: presence of a required fact at verify is not checked (C Q1); single-token names are never checked (C Q2).

## F2 #877 script outcome vs agent edit

- Cause confirmed (A,B,C). The injected `## Log facts` contract invites the agent to record residue while the script also writes the frontmatter: two writers on one file (B). verify.md never says the script owns the log, unlike rendered-review-verify.md (B).
- 2a Repair lane drops the log read and trusts the bound envelope; verify-network stops writing log facts and the agent owns the log (C); A's variant drops only the repair log read. Cost: skill-completion still reads the agent's residue at phase close and blocks with `LOG_RESIDUE`/`LOG_FACTS_UNRESOLVED` (B); envelope producers outside emit must be checked (A,C; candidates satellite-review-records.ts, resolve-gate.ts write `gate_handoff_id`).
- 2b Script-owned facts file: `writeLogFacts` writes facts to a sidecar the agent's contract never names, `readLogFacts` prefers it, skill-completion and repair read through `readLogFacts`, verify-network moves onto `writeLogFacts` (deleting its hand-rolled YAML), with handoff binding against stale files (B). B adds a hook blocking agent Write/Edit to the sidecar. Cost: one more file per script log, freshness binding (B); C calls it a second home beside findings.json `verdict`.
- 2c Tolerate edits in the repair lane (signpost 5b) or forbid by rule/hook (5c): rejected (A,B,C).
- Open: should the residue YAML parser accept prose (C Q4), out of scope (C P4).

## F3 #878 bare name as repeated sentence

- Cause confirmed and sharper (B,C): the floor is `_shared/libraries/network-text/index.ts` (not verify-network as A mapped); cells are never exempt; #561's `isDossierRow` only covers the ranked `<ol>` on `topn_list`; plan-owned labels (`client_link.anchor_text`, sitemap providers) pair with writer units, so one site's bare-name cell can collide with another site's plan label (B). Same collector feeds build/render/design gates via `gate.ts` (B).
- 3a Whole-unit exact match against dossier names is exempt, in the network-text collector, for cells and sentences alike; rule doc gains one line (A,B,C). Forms: bare client and provider names only (B), or #561's `dossierRowForms` (name, name + city, name based in city) everywhere, removing the topn-only scope (C).
- 3b Exempt all cells; 3c change the splitter: rejected (A,B,C).
- Removal: dead `CollectedPage.sentences` and its `isDossierRow` filter in verify-network.ts (B). C warns the evidence-side collector and the compared side must not split the rule.
- Open: name source on a no-geography site (C Q7).

## F4 #879 anchor_judgments fields

- Cause confirmed (A,B,C). Drift already exists: repair-page-procedure.md `## Refusals` lists 7 of 8 fields (B); quickref hand-copies `topic_bindings` (B).
- 4a Render the writer-facing evidence contract from `page-evidence.schema.json` in `context-build.ts` (precedent `renderLogFactsContract`), omitting stamped fields, and delete the hand-copied lists (B).
- 4b Let the worker read the schema file (A). Cost: exposes stamped fields `generation`, `session_id` (#519 risk) and costs tokens (B,C).
- 4c One prose line plus an agreement test reading the schema (C). Cost: a fourth copy, pinned by the test.

## F5 #880 shared scratchpad

- Cause sharpened (B,C): Write/Edit isolation exists (`<scratchpad_dir>/<agent_id>/`); Bash is the gap. The two inline `bun -e` hash commands in write-satellite-batch SKILL.md drive helper scripts (A,B,C).
- 5a Replace the inline hash commands with one committed command sharing the assembly contract functions (A,B,C; B places it in #879's leaf, A and C in #880's).
- 5b Extend the existing fork-scratch rule to Bash by literal path match on `scratchpad_dir` outside the fork's own dir, and announce the own dir at `SubagentStart` (B). Cost: computed paths evade it (B); C calls a shell parser false safety and notes the AC6 decision accepted the gap. Needs proof that PreToolUse:Bash and SubagentStart payloads carry `scratchpad_dir` (B).
- 5c Batch dispatch mints `outputs.scratch_dir` per batch under the log dir (C). Cost: `.spec` placement pollutes git and step-commit, fork writes there may be refused as undeclared outputs, and it covers batch skills only (B); a path other than `<scratchpad_dir>/<agent_id>/` collides with validate-fork-scratch (B).
- 5d Name a per-batch folder in the slot render (A). Cost: the render runs before `agent_id` exists and collides with the hook's own-dir rule (B,C).
- Open: who cleared the scratchpad is unknown (A,B,C); b19's sed over sibling repo files is out of scope (B,C).

## Where slots differ

- F1: refuse (A,B) vs derive (C).
- F2: drop the log read and the script's log facts (C) vs script-owned facts file read by every reader (B); A had only the repair-lane read.
- F3: bare names only (B) vs #561 forms everywhere (C).
- F4: schema render (B) vs read the schema (A) vs prose plus test (C).
- F5: Bash guard plus announcement (B) vs dispatch scratch dir (C) vs slot-render folder (A).
