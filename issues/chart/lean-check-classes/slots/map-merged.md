# Map merged: lean-check-classes (A, B, C, D), 2026-12-04

Sources: slots/map-A.md, map-B.md, map-C.md, map-D.md. Tags name the slots whose map holds the line. "checked" marks a fact A re-ran.

## Agreed facts

- E1 (A,B,C,D, checked) Block log `.git/tamdoma-blocks.jsonl`: 9,777 rows, 9,639 test rows, 138 real (110 hook, 28 contracts-verify), 2026-10-16..12-04. The older "134 real, 73 crashes" was a Dec 3 cut (D).
- E2 (A,B,C,D, checked) All 75-76 "crash" blocks (`pretool-write-error`, `pretool-skill-error`, one `agent-lookup-failed`) are one throw: `_shared/libraries/repo-paths/index.ts` `detectRepoRoot` refuses when `CLAUDE_PROJECT_DIR` and the shell's directory are different checkouts. It judges the shell directory, not the file written (B). `index.ts` runs `ensureSpecExists()` before reading stdin, so it fires even for writes outside `.spec/` (C). Fleet census: 131 such stops (C, `.claude/scoreboard/census.md`).
- E3 (A,B,C,D) Consumer stops (local logs A,B; fleet census and labelled sample `mixed-read.md` C,D): `fork-scratch` 48 local / 86 fleet, 26 of 30 sampled wrong (C); `spec-path` malformed lane 38, working files written into `.spec/` context, logs, qa (B,C); `handoff-schema-invalid` 25-29, 21 of 29 sampled right (missing inputs, wrong skill for phase, write window), 8 wrong (removed fields, safe `..`, phase drift) (C,D); `log-route`/log-facts form 36-40 fleet (C); `undeclared-agent` 8 of 8 right (C,D); `selection-writer` 17-19, every recorded command read-only or git (B,C,D).
- E4 (A,B,C,D, checked) The wording checks earlier maps named (`body-blocks`, `section-contract`, `yaml-frontmatter`, `log-size`) only warn under the default `balanced` profile; `tool-budget`, `skill-naming` only ever warn (B,C). None appears in any block log. Zero consumers set `validation_profile` (B: code search, low; C: 8 sampled repos).
- E5 (B,C,D) 55 blocking gate entries in 9 files (merged map's 53 was stale); 40 in dev-build-astro/-emdash go to lean-astro-lane; 15 elsewhere. `dev-render-satellite` `photos-placed-this-visit` reads `phase_entered_at`, so it goes to lean-walk-control (C,D).
- E6 (B,C) Gate failures, warn output, subagent-stop refusals and handback refusals never reach the block log; per-gate pain is unmeasured.
- E7 (C,D) `validate-state-transition` cannot run: `index.ts` never passes `previousState`.
- E8 (B,C,D) Six files mix protection with form or walk parts: `validate-handoff-schema.ts` (1,718 lines, 26 ids), `validate-spec-path.ts`, `pretool-read.ts`, `validate-orchestrator-work.ts`, `contracts-verify.ts`, `manifest-enforcement.ts` (C) or `yaml-frontmatter` fatal branch (B).
- E9 (B,C,D) `.github/workflows/release-branch.yml` ships every push to main; deleting a hook or checker file reaches consumers on update. N5's lean-tests exception covers tests and fixtures only (B,D). Deleting a hook entry file that a consumer's `settings.json` names with `onFailure: block` would stop every tool there until the consumer updates (C).
- E10 (D) A consumer depends on a stop: Flexadur's pinned `write-review-copy/SKILL.md` tells the agent to fix and rerun on `REVIEW_EDIT_FINDING` and HALT if still failing. Changing a script means changing its caller text, checklist and wiring together.

## Boundary (A,B,C,D agree on the test)

A refusal (not a file) goes to lean-walk-control when its answer can change with phase, dispatch, lease, manifest, checkpoint, completion or approval records for the same bytes and caller (D's form; A,B,C equivalent). dev-build-astro/-emdash checks go to lean-astro-lane. Everything else is here. Protection checks that read walk state are listed in N3 here and implemented by lean-walk-control (B "P via walk", C "N3 floor", D).

## Where slots differ

- X1 log-route and log-facts form (36-40 fleet stops): walk-control, because completion judging reads that log (B,D); cut the form part here now so consumers stop hitting it while chart 5 runs (C); A put it here.
- X2 crash policy: keep fail-closed on the five entry points and remove the cause (B,D); fix the cause and also let non-protection hooks fail open (A,C). After class cuts, the Write hook holds only protection and walk checks (B).
- X3 fork-scratch: refuse only writes into another fork's existing folder (C, D "one fork cannot overwrite another"); give each fork its own scratch path at spawn, else keep and list as protection (B); cut as path shape (A).
- X4 spec-path malformed lane: accept any path inside the active workspace unless a program reads that lane by pattern (B); turn into a non-blocking advisory (C); cut (A).
- X5 selection-writer: match an execution, not a mention; reopens the operator's 2026-11-13 keep decision with 12 more false stops (B); keep under that lock or allow plain git commands (C); its wrong triggers go to walk-control, which owns selection writers (D).
- X6 the three validators with no runtime importer (`handoff-fixtures`, `producer-consumer-bindings`, `write-lane-reachability`): delete as "part deleted" (A,B); they run in verify as static conformance checks, keep (C,D).
- X7 `context-embed`: delete, 0 stops (C); keep, `write-content` declares `embed_as` for voice (D); judge by name (B).
- X8 handoff-schema removed-field ids: collapse into one "unknown field" refusal (B); cut as bookkeeping (C).
- X9 quality judges outside astro: this chart, five batches (B); most already only measure, compositions and the website half of `check-review-edit` go to lean-astro-lane (C); this chart owns non-build audits unless shared with a live build caller (D). All agree the 40-character floor in `check-writing-pages.ts` goes and `check-review-edit` protection of approved text stays.
- X10 overlap with lean-tests hook test audits: this chart deletes its checks' tests and publishes the list so audits skip them (B); hold `hook-guard-test-audit` and `verify-root-collapse` until this chart's first wave lands (C); take the landed audit first or reserve cases with that owner (D).
- X11 regrowth: agent-latitude's never-run review rule plus an akrogon seed (B); a line in `.claude/hooks/AREA.md` and the scoreboard's unlabelled codes (C); review questions only (D); A an AREA.md rule.
- X12 satellite similarity thresholds: operator decides protection or evidence (B); exact leaks and repeats are protection, fuzzy thresholds become evidence (C).

## Research (merged)

- Fetched and read (B, 2026-12-04): Aliabadi, arXiv 2610.32578, 2026-10-23 (replay a rule's trigger without it; a regex guard kept false-blocking; deterministic checks stay for code-expressible invariants); Raji, aminrj.com, 2026-11-14 (enforcing hooks fail closed, logging hooks fail open); Wu et al., arXiv 2610.40753, 2026-10-29 (judging effects, not command text: false blocks 1.0% vs 61.8%); Zhu et al., arXiv 2610.07639, 2026-10-06 (containment and path scope beat command patterns).
- Session files (A,B,C,D): Husain and Shankar 2026-09-18; Mullen and Gunderman (Google) 2026-09-09; Wang and Zhang (Purdue) 2026-11-12.
- C's additions, not yet opened by A: Eugene Yan 2026-11-22 (graders reject valid output on form); Claude Code `onFailure` hooks docs; Chen, Mo, He, Dec 2026 (agents silence warnings without fixing). D's: Claude Code issues #101453 and #113292 (reports, not fixes).
- Gap (B,C,D): no in-window first-hand case with before and after numbers on pruning blocking hooks.

## Proposed rounds (A's draft, for rebuttal)

Fork order: (1) `classes` reshapes every later fork; (2) `wrong-stops` holds the most live pain; (3) `admission` (handoff-schema split, context-embed, removed fields, the no-importer validators); (4) `named-checks` (15 gates, judges outside astro, dev scanners, satellite thresholds); (5) `split` (leaves, lean-tests overlap, N5 entry-file stability, regrowth). N3 is a needs row: the merged protection list below is shown as a proposal for the operator's N3 answer, not asked as a question.

Round 1, fork `classes`:

1. Which kinds of check go with one approval? (a, rec, A,B,C) Four classes deleted, sorted per refusal code by a script, each member with its "what still catches it" line: already only warns (and the profile system with them); size or layout caps no program reads; cannot run or part deleted; the same type check repeated where the reader parses it. (b) Same classes kept as recorded warnings. D's limit: a removed warning is not a fewer-blocks gain, and strict-profile consumers lose real stops (none found).
2. What does "goes" mean for a check that measures quality? (a, rec, B,C,D) The stop goes; the number stays only when an existing review step reads it as a file; otherwise it is deleted. (b) Every judge becomes evidence. (c) Delete all.
3. Where do log-form stops go (36-40 fleet stops)? (a, rec, B,D) lean-walk-control, because completion judging reads that log. (b, C) Cut the form part here now.

Merged N3 proposal (A,B,C,D): secrets (`permissions.deny`, `secret-env`, deploy-account env names); destructive commands (`permissions.deny`); write target (`spec-path` traversal, cross-workspace, no-active-workspace, framework-owned; `orchestrator-work` worker scope and write windows; `declared-output-window`; `handoff-schema` path and workspace-root checks; the checkout guard after its fix); client-original business records (`business-write-gate`, `user-phase-write`, business-read scope, the four business and amend handoff ids); identity (`deploy-accounts`, `partner-identity`, session lease); approval (`checkpoint-gate`, `user-phase-gate`, userprompt checkpoint refusals, `selection-fields`, `progression-tuple`, selection-writer after its fix, `check-review-edit` approved text); read scope (`file-read-scope-outside`); browser (`pretool-personal-browser`, `browser-path-policy`); public and paid effects (domain purchase approval, deploy target, decommission confirm, analytics target, Lens external write). Open rows: fork-scratch, undeclared-agent, satellite similarity. Proof per row: one refused input and one allowed neighbour at the real entry point, before and after each leaf, recorded (B,C,D).

## After rebuttals (A, 2026-12-04)

Rebuttals: slots/map-rebuttal-B.md, -C.md, -D.md.

- X1 settled: C moves to (a); log-form goes to lean-walk-control (A,B,C,D). Reason (D R5, C): `validate-log-route.ts` reads dispatch facts through `logFactsContextForLogPath` and uses the same parser that fails dispatches with `LOG_FACTS_UNRESOLVED`; cutting it here turns an in-turn retry into a later dispatch failure. Cost: the 36-40 fleet stops continue until lean-walk-control lands (B D9). Dropped from round 1.
- X2 settled: C's map kept fail-closed on the five entry points (misattributed in the merge). Hooks without `onFailure` already pass on a crash (B D3). Consensus: fix the cause, keep fail-closed on Write, Edit, Skill, Agent and Chrome (B,C,D; A accepts).
- X6 settled: the three no-importer validators are dev-time conformance scans hosted in test files (B D1, C, D R4); judged by name in fork `admission` or `named-checks` with their lean-tests owner.
- X3 narrowed: B withdraws the spawn-path option and proposes refusing only an overwrite of an existing file outside the caller's own folder, new files allowed anywhere (B D4). D proposed keeping cross-owner isolation without C's exact mechanism (D R4). Fork `wrong-stops`.
- X5: selection-writer stays here (B D2: same bytes and caller give the same answer in every phase). Fork `wrong-stops`, with the operator's 2026-11-13 lock shown.
- X7: D is "judge by name" (D R4). Fork `admission`.
- Round 1 Q1 reshaped: members listed per class (B D6). Unit is the check branch (file plus check or code), because some files emit no code and some codes mix decisions (C, D R2). Scripts nominate, a reviewing agent decides ambiguous branches (D R2). `yaml-frontmatter`'s broken-schema stop stays (D R1). The profile system goes only after the leaf shows no surviving reader, and environment overrides are checked (D R1). Cannot-run `validate-state-transition` goes to lean-walk-control (D R2). The repeated-type class has no verified member (B D7): predicate approved now, members shown at handoff. Removed-field handoff ids excluded from bulk classes (B D8), decided in `admission`.
- Round 1 Q2: "reads it as an input (stdout or file)" (C, D R3); the skill text's fix-rerun-HALT line goes with the stop (D R3, E10).
- New in round 1: lean-tests `hook-guard-test-audit` overlap is time-sensitive (C): it waits on `scripted-class-cut` and `verify-pin-unlock`, both in planning now (`akrogon status`, 2026-12-04).
- Fork `named-checks` holds 14 non-build gates, not 15 (D R5); shared bodies get one owner (pitch motion coverage imports `dev-build-astro/scripts/motion-runtime-fixtures`).
- N3 proposal changes: `browser-path-policy` moves to open rows, it ignores `claude-in-chrome` and is classed form (C); session lease moves to open rows, 5 of 5 sampled wrong (C); add `worker-command-undeclared` (D R6) and `agent-lookup-failed` (B D11); add public-HTML leak checks (`verify-metadata-boundary.js`, `verify-markdown-leak.js`) and the satellite client-name denylist in `check-homepage-directions.ts` (C); rows in hooks without `onFailure` marked weaker (B D12); selection-writer and the checkout guard stated as the protected effect, mechanism left to `wrong-stops` (C, D R6). Proof: paired refused and allowed input at the real entry for each affected protection (D R6); `permissions.deny` proven by an unchanged diff (B D10). The operator's N3 answer is needed before any mixed-file cut (D R6).
- Carried to fork `split`: the block ledger stays through the lean session despite agent-latitude 1.5 (B D13); every leaf only widens what is accepted, or names the new refusal (B D14); N5 must be answered before a shipped deletion merges, and a mixed install (new payload, old settings) is the failure to check (D R7, C).
