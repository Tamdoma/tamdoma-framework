# Map B: lean-check-classes

Slot B, 2026-12-04. Written blind: no other slot's map for this chart was read. Every count below names its command or file. "fw" means this repo. Low-confidence claims are marked (low).

## 0. Positions in one screen

- S1 · Classify by refusal code, never by file. Six files mix protection with form (section 4).
- S2 · The biggest stop on record in fw is one guard with the wrong predicate, not a crash. All 75 "hook crash" blocks are the checkout guard in `repo-paths`, thrown as an exception (F3). Fix it by name. Do not change fail-open or fail-closed by entry point.
- S3 · In client runs the top stops are a location rule (`fork-scratch`, 48 of 163) and a path grammar (`spec-path` malformed, 38 of 163). Neither is in any earlier class list (F5).
- S4 · The checks that already only warn can go together with the profile system. After they go, `validation-profile.ts` decides nothing (F8).
- S5 · Default is removal. "Record and do not stop" is right only when the number is objective and a named step reads it.
- S6 · Three protection checks fire mostly wrongly or on a weak predicate: the checkout guard, `selection-writer`, `fork-scratch`. Protection checks never go, so these get a sharper predicate, by name.
- S7 · Quality judges outside the astro lane stay in this chart as named outcome batches. The unit is the finding kind.
- S8 · A removal only widens what is accepted, so it is safe for a consumer in the middle of a walk. A stop that tells the orchestrator its intent was dropped stays (F6).

## 1. What I read and did not read

Read: the brief's context list by named section, `.claude/settings.json`, `.claude/hooks/index.ts`, `validation-profile.ts`, `enforcement/engine.ts`, every `verification-gates.json`, five block logs, `package.json` verify scripts, lean-tests cut-rule, wiring and regrowth `## Taken`, agent-latitude `check-retirement` and framework-check-review `named-removals` `## Taken`.

Not read: validator bodies beyond their refusal lines, the 137 checker scripts beyond two samples, consumer repos beyond code search. No subagent read code for this map. One fetch agent read six web pages for section 11.

## 2. Facts

- F1 · Hook entry points (`jq '.hooks' .claude/settings.json`): 19 entries. Five set `onFailure: block`: Write, Edit, Skill, the Chrome matcher, Agent. Read, Bash, handback, both userprompt hooks and every posttool hook have none. Timeouts are 3 to 8 seconds.
- F2 · Block logs (`jq` over `.git/tamdoma-blocks.jsonl`). fw: 9,777 lines, 9,639 are `test_run: bun-test`, 138 real, 2026-10-16 to 2026-12-04. Four local consumer checkouts also hold a log: Buffalo Exterminators 119 real (2026-11-10 to 12-01), Yale Pest 19, tamdoma/website 16, Stopsol 9. Consumer total 163.
- F3 · fw real blocks by code: `pretool-write-error` 55, `pretool-skill-error` 20, `selection-writer` 17, `fork-scratch` 16, contracts-verify findings 28 (`effort-oracle` 7, `phase-route-missing` 6, `skill-frontmatter` 5, `skill-dependencies-stale` 5, `log-facts-contract-stale` 3, two others), `file-read-scope` 2. All 75 fail-closed rows carry one message: "CLAUDE_PROJECT_DIR ... resolves to git checkout X, which differs from the current directory's checkout Y". Source: `.claude/skills/_shared/libraries/repo-paths/index.ts` `detectRepoRoot` (commit 94f5c39e2d, 2026-10-10). The cwd checkout was the main fw checkout 25 times, akrogon 22, blepsis 8, a client repo 13, a worktree 7. The row holds no target file, so the true and false split is unknown.
- F4 · `selection-writer` (`pretool-bash-lease.ts`, regex `/(select-mockup|approve-checkpoint)\.ts/` on the whole command): 19 blocks across fw and Buffalo. Every recorded command is read-only (`sed -n`, `grep`, `cat -n`, `git status`, `wc -l`). 12 of the 19 came after the operator's 2026-11-13 decision to keep the block and change its message (`framework-check-review/forks/selection-guard.md`).
- F5 · Consumer blocks by code (163): `fork-scratch` 48, `spec-path` 40, `handoff-schema-invalid` 25, `undeclared-agent` 8, `log-route` 7, `orchestrator-work` 5, `effort-failure` 5, `owned-by-other` 5, `phase-sequence` 3, `handoff-invalid` 3, `checkpoint-ambiguous` 2, `selection-writer` 2, and one each of `verification-gate`, `PARALLEL_EXECUTION_MANDATE_VIOLATION`, `file-read-scope-outside`, `browser-path-policy`, `business-read-undeclared`, `progression-tuple`, `selection-fields`, `log-collision`, `pretool-write-error`, `skill-frontmatter`.
- F6 · `spec-path` detail: 38 of 40 are "Malformed structured <lane> path" (context 23, logs 11, qa 2, deliverables 2). The agent was writing working files into `.spec/` (`context/development/<client>/src/data/*.json`, `logs/testing/test-verify/site-review/*`). `handoff-schema` ids seen: `subroutine-output-placeholder-unresolved` 7, `skill-not-allowed-in-phase` 3, `handoff-subroutines-removed` 3, `direct-route-required` 3, `phase-scope-mismatch` 2, `handoff-ownership-removed` 2, three others once.
- F7 · Write/Edit order (`index.ts` `preWriteValidation`): fork-scratch, selection-fields, orchestrator-work, progression-tuple, yaml-frontmatter, spec-path, deploy-accounts, partner-identity, state-transition, batch, log-size, log-route, size warning, tool-budget, skill-naming, body-blocks, section-contract.
- F8 · `validation-profile.ts`: the default profile `balanced` sets `body-blocks`, `section-contract`, `yaml-frontmatter`, `log-size` to WARN. `tool-budget`, `skill-naming` and the size warning only ever warn (`index.ts` `validateWarnings`). The other seven profile ids are BLOCK in all three profiles. One exception: `yaml-frontmatter` returns `fatal` when a mapped schema fails to load, and that blocks under every profile.
- F9 · Engine rules (`enforcement/engine.ts` `RULE_PRIORITIES`): 9, all on the Skill tool: checkpoint-gate, user-phase-gate, verification-gate-failure, browser-path-policy, handoff-schema, phase-sequence, manifest-enforcement, context-embed, parallel-execution. A rule that throws blocks (`blockRuleFailure`).
- F10 · Gates today: 55 entries in 9 files, all `blocking: true`. dev-build-astro 23, dev-build-emdash 17. Outside the astro lane: 15 in 7 skills (arch-create-analytics-config 1, arch-create-wireframe 2, dev-create-pitch 3, design-create-design-system 4 with `token-contrast` listed three times, write-satellite-content 3, dev-render-satellite 1, design-satellite-homepage 1). The merged map's 53 and 21 are stale.
- F11 · Checker scripts: 137 files named `check-`, `verify-`, `audit-`, `gate-` or `validate-` under skill `scripts/` (find, tests and fixtures excluded). 42 sit in dev-build-astro and dev-build-emdash, 20 in the two satellite audit skills, 14 in `_shared`.
- F12 · `HALT:` codes: 246 distinct in skill markdown, 87 in skill code (grep).
- F13 · Dev-time scanners in `framework:verify:cheap` (26 scripts): `contracts-verify.ts` 1,135 lines, `scan-skill-shape.ts` 892 lines with 9 checks, `scan-section-shape-alignment.ts` 548 lines, two `secret-env` verifiers, lint and two typechecks. `scan-context-loading.ts` and `scan-mojibake.ts` run in `hooks:verify:core`.
- F14 · Three validators have no importer outside tests: `validate-handoff-fixtures.ts`, `validate-producer-consumer-bindings.ts`, `validate-write-lane-reachability.ts` (grep of imports). The merged map lists them under removals.
- F15 · `BATCH_BOUNDARY` is read only by `validate-batch.ts` itself (grep over `.claude`, tests excluded).
- F16 · Per-gate failure history does not survive. Gate runs live in hook state (`verification-gates.ts` reads `gate_runs`) and the advance deletes the closed phase's records (merged map). The only per-check history is commits. Fix commits since 2026-10-03 (`git log`): `verify-network.ts` 45 of 86, `audit-core.ts` 18 of 40, `check-candidate-bindings.js` 11 of 23, `check-writing-pages.ts` 9 of 16, `check-review-edit.ts` 6 of 13, `review-variants.mjs` 5 of 18. The 13 non-astro gate scripts total 14 fix commits.
- F17 · Baseline (`lean-scoreboard/baseline/fix-loop.md`): 1.53 repair rounds per merged leaf, merge verify first-run red 48.5%, merge attempts red or ejected 32.2%. These measure fw development. No client-run baseline exists yet.
- F18 · The ledger's test rows cover two code pairs only (`enforcement-error` 7,589 and `log-route` 2,050). The ledger cannot prove that protection checks still refuse.

## 3. Q1 · Inventory and boundary

Test, applied per refusal code, in this order:

- T1 · Does it guard identity, target, approval, secrets, client-original writes, or a destructive or public effect? Then it is protection and stays.
- T2 · Does its yes or no depend on a record the walk-control rebuild redefines (current phase or order, dispatch or attempt record, checkpoint record, completion or gate outcome, unit manifest, log facts)? Then lean-walk-control.
- T3 · Is it under `dev-build-astro/` or `dev-build-emdash/`, or a gate entry in their files? Then lean-astro-lane.
- T4 · Otherwise this chart.

A protection check that reads walk state stays, and lean-walk-control inherits the duty to keep feeding it. Those are marked "P via walk".

| Surface | Codes or members | Where |
|---|---|---|
| `settings.json` `permissions.deny` | 43 rows: secret reads and edits, `rm -rf`, `sudo`, `.env` through Bash | Protection |
| Write hook | orchestrator-write, worker-write-scope, worker-binary-write, unconfirmed-termination, user-phase-write | P via walk |
| Write hook | deploy-accounts, partner-identity | Protection |
| Write hook | spec-path traversal, cross-workspace, no-active-workspace, framework-owned | Protection |
| Write hook | spec-path malformed lane grammar, unregistered log category | This chart, named (K4) |
| Write hook | fork-scratch | This chart, named (K3) |
| Write hook | selection-fields, progression-tuple, state-transition | Walk control (approval and phase) |
| Write hook | log-route (log facts form) | Walk control (completion input) |
| Write hook | batch size and marker, log-size, body-blocks, section-contract, yaml-frontmatter, tool-budget, skill-naming, size warning | This chart, classes |
| Skill admission | checkpoint-gate, user-phase-gate, verification-gate-failure, phase-sequence, manifest-enforcement, parallel-execution, resume and retired dispatch, session lease, log-collision, effort guard | Walk control |
| Skill admission | browser-path-policy | Protection |
| Skill admission | context-embed | This chart, named |
| Skill admission | handoff-schema, 26 ids | Mixed (section 4) |
| Read hook | file-read-scope-outside, business-read-undeclared, agent-lookup-failed | Protection |
| Read hook | artifact-size (12,000 bytes) | This chart, class |
| Bash hook | selection-writer | Protection, named fix (K3) |
| Agent hook | undeclared-agent | This chart, named |
| Chrome hook | personal-browser-forbidden | Protection |
| Userprompt | checkpoint-override-refused, checkpoint-resolution-blocked, typed-entry | Walk control |
| Shared library | checkout guard in `repo-paths` | Protection, named fix (K2) |
| Gates | 40 astro and emdash entries | lean-astro-lane |
| Gates | 15 entries in 7 skills | This chart, by name |
| Checker scripts | about 75 outside astro, emdash and satellite audits | This chart, by name, only those that stop a run |
| `HALT:` text | 246 codes | lean-skill-text. A code emitted by a deleted script goes with it. |
| Dev scanners | contracts-verify, scan-skill-shape, scan-section-shape, context-loading, mojibake | This chart |
| Dev scanners | secret-env verifiers, lint, typecheck | Stay (4a, eleventh message) |

Two boundary rulings I recommend:

- `log-route` goes to walk control although it reads only the written file. It checks the form of the log that completion judging reads. Deleting it here would break that reader. It carries 7 consumer blocks and 2,050 test rows.
- The handoff-schema phase ids go to walk control. The file is shared, so the leaf here lands first and leaves those ids untouched.

## 4. Mixed files (split by code)

- M1 · `validate-handoff-schema.ts` (1,718 lines, 26 ids). Phase ids to walk control: `phase-scope-mismatch`, `skill-not-allowed-in-phase`, `phase-not-in-blueprint`, `phase-route-required`, `phase-route-unknown`, three `skipped-phase` ids, `handoff-blueprint-mismatch`. Protection: `handoff-business-path-invalid`, `handoff-business-path-undeclared`, `handoff-amend-decision-invalid`, `handoff-edit-evidence-invalid`, and the `cross-owner-write` seen in F6. Removed-field ids: five (`handoff-subroutines-removed`, `inputs-subroutines-removed`, `handoff-ownership-removed`, `handoff-libraries-removed`, `handoff-deliverable-path-removed`). Input facts: `direct-route-required`, `offer-route-required`, `handoff-route-invalid`, three `subroutine-output` ids, `output-parity-mismatch`, `handoff-invalid`.
- M2 · `validate-spec-path.ts` (703 lines): four protection codes and the lane grammar.
- M3 · `validate-yaml-frontmatter.ts`: warn-only schema findings, and one `fatal` schema-load refusal.
- M4 · `pretool-read.ts`: read scope and business read (protection), and `artifact-size`.
- M5 · `contracts-verify.ts`: existence checks (`phase-route-missing`, `phase-route-unknown`, `verification-gate` file checks) and freshness of generated text (`skill-dependencies-stale`, `log-facts-contract-stale`).
- M6 · `test-verify/scripts/check-writing-pages.ts`: four finding kinds plus a 40-character floor (section 9).

Order inside a mixed file: record the known-bad cases for its protection codes, cut the form codes, run the record again.

## 5. Q2 · Pain

Classes over the 163 consumer blocks (F5, F6, my tags):

- Location and path rules: 86. `fork-scratch` 48, `spec-path` malformed 38.
- Handoff input: about 25 blocks. By id: output and route facts 11, removed fields 5, phase ids 6.
- Walk state: about 20. effort-failure 5, owned-by-other 5, phase-sequence 3, checkpoint 2, and five singles.
- Protection outside the location rules: 16. undeclared-agent 8, orchestrator-work 5, three singles.
- Log form: 7.
- A thrown guard: 1.

True against false, as far as the record allows:

- False on the record: `selection-writer`, 19 of 19 (F4).
- Unknown, likely mostly false: the checkout guard, 76. The guard compares the shell's directory, not the file being written. An agent that ran `cd` into another repo and then edits a project file is refused. The row has no target path.
- True by the rule, harm prevented unmeasured: `fork-scratch` 64 across all logs. A fork wrote to the shared scratchpad root. No collision is on record. Each block costs one retry.
- True by the rule, rule is form: `spec-path` malformed 38. The agent needed a place for working files and the grammar has no lane for them.
- True and useful: `subroutine-output-placeholder-unresolved` 7, `direct-route-required` 3. They stop a handoff that would run with a literal placeholder or no route.

Limits. Four consumer logs on one machine are a sample, not the fleet. Host-side timeout blocks never reach the ledger (F1), so slow-hook stops are unmeasured. Warn-only output is not recorded, so its cost (tokens read by the agent) is unknown. The earlier "134 real, 73 crashes" count is now 138 and 75, and the 75 are not crashes.

Fix-loop baseline: F17. No hook check in this chart moves those numbers much. The dev scanners do: 28 contracts-verify findings in seven weeks (F3).

## 6. Q3 · Classes

Each class has a predicate a script or a reviewer can apply to one refusal code.

- CL1 · Already only warns. Predicate: under profile `balanced` the code path returns allowed, or returns only warnings. Members: body-blocks, section-contract, yaml-frontmatter (non-fatal part), log-size, tool-budget, skill-naming, size warning. Action: remove, and remove `validation-profile.ts` with them (F8). What still catches: nothing stops today, so no catch is lost. The readers parse their own input (`arch-create-wireframe` `section-traceability` gate reads the section list, `check-writing-pages` `section-missing` finds blank sections). Cost: about 1,400 validator lines and the profile file. Risk: a consumer on `strict` loses real blocks. Code search found no consumer `config.md` setting `validation_profile` (`gh search code`, both orgs, low), and the three local consumer configs do not set it.
- CL2 · Size or layout of one artifact. Predicate: the refusal reads only the artifact being written or read, compares it with a fixed length, count or marker, and no program other than the check parses that marker. Members: batch 30,000-token block and `BATCH_BOUNDARY` (F15), log-size 2,400 characters, read `artifact-size`, `scan-skill-shape` `checkSize` (the 500-line refusal that contradicts `skill-shape-contract.md`, noted in framework-check-review). Action: remove. What still catches: the host's own output and read limits. No block from any of these is on record in five logs.
- CL3 · Repeated type check. Predicate: the same field is checked for type or shape at two or more sites on one path, and one site is the reader's own parser or `tsc`. Candidates: `contracts-verify` `validateSubroutineInputsShape` against `scan-skill-shape` `checkSubroutineInputShape`, yaml-frontmatter schemas against each reader, handoff output-shape ids against the subroutine registry (low: I matched names, not bodies). Action: the leaf's first step is a script listing each field with its checking sites. Keep the site nearest the reader, remove the rest.
- CL4 · Part deleted. Predicate: the refusal names a field, file or lane that no shipped code writes or reads. Members: the three validators with no importer (F14, shared with lean-removals, whoever lands first). The five removed-field handoff ids look like members and are not: see K5.
- CL5 · Path grammar for agent working files. Predicate: the refusal rejects a path inside the session's own workspace because it matches no lane pattern, and no program reads that lane by pattern. Members: spec-path malformed for context, logs, qa. New class, largest by count (F6). Named decision K4.
- CL6 · Process shape. Predicate: the refusal is about how work is done, not what came out. Members here: undeclared-agent, typed-entry. The rest (parallel-required, unit-execution-required, mixed-parallel-mode) read the manifest and go to walk control.
- CL7 · Log-form completion codes. All of it is walk control (T2).
- CL8 · Wrong predicate on a kept check. Predicate: a check that stays, whose recorded blocks are false or whose condition is not the fact it guards. Members: checkout guard, selection-writer, fork-scratch. Action: sharpen, never remove.

Removal against "record and do not stop": CL1 and CL2 are removals. A warning nobody reads is cost with no reader, and today several print "BLOCKED:" while allowing. Demotion is right for a measured number with a named reading step, and none of CL1 or CL2 has one.

## 7. Forks

### K1 · Unit of classification

- (a, rec) Per refusal code. Cost: a table of about 90 codes in the first leaf.
- (b) Per file. Cheaper, and wrong for the six mixed files.
- Evidence: M1 to M6.

### K2 · The checkout guard (76 blocks)

- (a, rec) Give it its own code and judge the write target. A Write or Edit is refused when the target file is outside the session's project checkout and inside another checkout that carries the framework. The shell directory is ignored. Cost: one small change in `repo-paths` and the two entry points, plus the lesson of 2026-10-10 (`LESSONS.md`: the guard already broke five suites once).
- (b) Keep as is and only rename the code. The count stays.
- (c) Remove the guard. It is target protection (N3), so no.
- Could break later: (a) lets a script run from another directory resolve the project root from the environment again, which is the case the guard was added for. The leaf must replay that case.

### K3 · selection-writer and fork-scratch

- selection-writer: (a, rec) match an execution of the writer (`bun ... select-mockup.ts`), not a mention of its name. The operator chose message-only on 2026-11-13, and 12 more false blocks followed (F4), so this reopens that choice with new evidence. (b) Leave.
- fork-scratch: (a, rec) keep the rule, stop refusing. Rewrite the path to the fork's own directory is not possible in a hook, so the cheaper cut is to hand each fork its own scratch path at spawn and drop the check when no shared root is reachable. If that needs host support that does not exist, (b) keep blocking and list it as protection. (c) Remove and accept collisions. Evidence: 64 blocks, zero recorded collisions. This is the operator's call: is fork scratch isolation on the N3 list?

### K4 · Lane grammar for working files

- (a, rec) Keep the four protection codes. Replace the grammar refusal for context, logs and qa with one rule: inside the active workspace any path is accepted unless a program reads that lane by pattern. Lanes a program reads keep their pattern, checked by that reader. Cost: the leaf must list which lanes have a pattern reader.
- (b) Add a free `scratch/` lane and keep the grammar. One more lane to explain, and agents will still guess wrong.
- (c) Keep. 38 stops in four repos in three weeks stay.
- Could invite later: clutter in `.spec/`. The deliverable record (chart 6) names what counts, so clutter does not reach the portal.

### K5 · Handoff input ids outside walk control

- (a, rec) Keep the input facts as stops (`direct-route-required`, `subroutine-output-placeholder-unresolved`, route and output ids). They are objective and they fix input. Collapse the five removed-field ids into one closed-shape refusal ("unknown field X") from the handoff's one schema. Cost: small.
- (b) Delete the removed-field ids. An orchestrator that still writes `handoff.subroutines` would be ignored silently and believe it chose subroutines. 5 consumer blocks show this happens.
- (c) Leave all 26.

### K6 · Hook failure mode: section 8.

### K7 · Quality judges outside the astro lane: section 9.

### K8 · What "goes" means for a judge

- (a, rec) The stop goes. The measurement stays only when it is objective and an existing review step reads it as a file. Otherwise the code is deleted (carry: one implementation per job).
- (b) Every judge becomes evidence. Keeps code nobody reads.
- (c) Delete all. A reviewer without numbers drifts (map-B C6).

### K9 · Dev scanners

- (a, rec) Keep existence and parse facts: every blueprint phase names a route that exists, every gate entry names a script that exists, frontmatter parses. Remove `checkSize`, the residue wording checks (`checkSingularResidue`, `checkPluralResidue`), and move generated-file freshness (`skill-dependencies-stale`, `log-facts-contract-stale`) to "regenerate at verify, fail only when the generator fails". Cost: the leaf reads 2,575 scanner lines.
- (b) Keep scanners minus `checkSize`.
- Evidence: F3 (28 findings, 8 of them stale generated text), F13.

## 8. Q4 · Protection list for N3 (proposal, operator confirms or edits)

- N3-1 · Secrets. `settings.json` `permissions.deny` (Read, Edit and Bash rows on `.env`, `secrets/`, `*.key`, `credentials.json`). `secret-env` verifiers in cheap verify.
- N3-2 · Destructive commands. `permissions.deny` `rm -rf`, `sudo`, `passwd`, `ssh-keygen` rows.
- N3-3 · Write target. `validate-orchestrator-work.ts` (orchestrator-write, worker-write-scope, worker-binary-write, unconfirmed-termination, worker-write-lookup-failed). `validate-spec-path.ts` traversal, cross-workspace, no-active-workspace, framework-owned. `pretool/declared-output-window.ts`. The checkout guard after K2.
- N3-4 · Client-original and business records. `business-write-gate.ts`. `user-phase-write` in `validate-orchestrator-work.ts`. The four business and amend handoff ids (M1). `business-read-undeclared` in `pretool-read.ts`.
- N3-5 · Identity. `validate-deploy-accounts.ts`, `validate-partner-identity.ts`. Session lease refusals `owned-by-other` and `no-owner` in `pretool-skill.ts`.
- N3-6 · Approval. `checkpoint-gate.ts`, `user-phase-gate.ts`, `checkpoint-override-refused` and `checkpoint-resolution-blocked` in `userprompt-controls.ts`, `validate-selection-fields.ts`, `validate-progression-tuple.ts`, `selection-writer` after K3.
- N3-7 · Read scope. `file-read-scope-outside`, `agent-lookup-failed` in `pretool-read.ts`.
- N3-8 · Browser and public effects. `pretool-personal-browser.ts`, `browser-path-policy.ts`. External push and deploy confirmations inside skills (map-C names `--agent-acknowledged-write`; I did not verify them, the first leaf lists them).

Open rows for the operator: fork-scratch (K3), undeclared-agent (tool declaration, 8 consumer blocks, is it protection or process shape?), satellite cross-site similarity (map-B Q6.2, detection risk against taste).

Named weakness, no change proposed: N3-4 read, N3-7 and `selection-writer` sit in hooks with no `onFailure`, so they pass when the hook crashes or times out (F1).

Proof that a protection check still refuses after a cut:

- One known-bad input per N3 row, fed as hook stdin JSON to the real entry point (`bun .claude/hooks/index.ts`, `pretool-skill.ts`, `pretool-read.ts`, `pretool-bash-lease.ts`), run before and after each leaf. The record holds the input, exit code 2 and the code string, both times. This is a saved run, not a new permanent test (3a).
- Where a kept test already holds that case, the record names it as the catcher and lean-tests marks it protected.
- For `permissions.deny` the host enforces. The record is a diff showing the 43 rows unchanged.
- A cut that makes any row pass fails its leaf.

## 9. Q5 · Hook crash behaviour

Today: a hook's own caught error exits 2 and blocks (`index.ts` and `pretool-skill.ts` catch blocks, `engine.ts`). A crash or timeout the hook does not catch blocks only where `onFailure: block` is set (F1). So Write, Edit, Skill, Agent and Chrome fail closed. Read, Bash and the rest fail open.

Position: this chart does not change the failure mode of any entry point.

- (a, rec) Keep fail-closed on the five entry points. Remove the cause instead: K2 turns the one thrown guard into a named refusal with the right predicate. After CL1 and CL2 leave the Write hook, what remains there is protection and walk state, so a throw there should block.
- (b) Fail open on Write and Edit. That lets through every N3-3 to N3-6 refusal whenever a validator throws. An agent can cause a throw (a malformed `state.md`, a missing schema file).
- (c) Wrap each form validator so only those fail open. It adds guard code around code this chart deletes.
- Not recommended now: adding `onFailure: block` to the Read hook. Read, Grep and Glob are the most frequent calls and the timeout is 3 seconds, so it would add stops nobody can count today.

What a fail-open change could let through: writes outside the declared window, business-record writes in the wrong phase, deploy account and partner identity edits, hand edits to phase and selection fields.

## 10. Q6 and Q7 · Outcome checks and judges, by name

Scope here: the 15 non-astro gates, context-embed, undeclared-agent, the handoff input ids (K5), the dev scanner codes (K9), and the judge scripts outside the astro lane.

How the operator sees them: one batch per area, one row per check. Columns: what it compares in one sentence, objective fact or stand-in (4a), blocks on record by code and repo, fix commits in 60 days, what else catches the failure, recommendation (keep, sharpen, evidence, delete). Per-gate failure counts do not exist (F16), so the row says "unmeasured" where the ledger has only the `verification-gate` rule code.

- B1 · Hook admission: handoff input ids, context-embed, undeclared-agent.
- B2 · Website lane outside astro: wireframe `prep-evidence` and `section-traceability`, analytics `analytics-apply-output`, design-system `token-contrast` and `satellite-tokens-schema`, pitch `markdown-leak-dist-pitch` and two motion gates. My read: all are yes-or-no facts or a published standard (WCAG contrast). Keep, and remove the duplicate `token-contrast` rows if they are true duplicates.
- B3 · Copy and design judges:
  - `test-verify/check-writing-pages.ts`: `authoring-label-leak`, `section-missing`, `proper-noun-source` are facts and stay. The 40-character floor is a stand-in and goes.
  - `write-review-copy/check-review-edit.ts`: it compares reviewed copy with a recorded structure so approved text and titles stay untouched. That is protection of approved text. Keep, by name.
  - `design-create-compositions/check-candidate-bindings.js` (747 lines, 11 fix commits): split by finding kind. Binding resolves or not is a fact. Hero and action wording rules are stand-ins.
  - `test-audit-design-impeccable`: browser probes (broken image, overflow, console error) are facts and go to the review model as a file. Scoring and `check-review-summary.ts` form rules go.
- B4 · Satellite: `write-satellite-content` three gates, `dev-render-satellite` `photos-placed-this-visit`, `design-satellite-homepage` `homepage-directions-valid`, `verify-network.ts` (3,049 lines, 45 fix commits), `audit-core.ts` (2,118 lines, 18). The split foreclosed an own satellite chart, so this is their home. It waits on the N1 mark for the satellite blueprint. The similarity thresholds wait on the operator's N3 answer.
- B5 · Dev scanners (K9).

K7 options: (a, rec) this chart, batches B1 to B5. (b) Move all judges to lean-astro-lane: different folders, and that chart would then touch eight skills. (c) Leave alone: test-verify (71 fix commits) and design-create-compositions (59) stay top fix sinks (INTAKE agent findings).

## 11. Q8 · Leaf split

- L1 · `protection-refusal-record`. The code table (K1) and the known-bad record for N3. Small. Blocks L4 and L5. Can start before N3 is confirmed and is corrected after.
- L2 · `warn-only-out`. CL1, CL2 in the Write and Read hooks, `validation-profile.ts`. Files: `index.ts`, eight validators, `pretool-read.ts` size branch.
- L3 · `guard-predicates`. K2 and K3. Files: `repo-paths`, `pretool-bash-lease.ts`, `validate-fork-scratch.ts`.
- L4 · `spec-path-lanes`. K4. File: `validate-spec-path.ts`.
- L5 · `handoff-input-ids`. K5 and context-embed. File: `validate-handoff-schema.ts`. Lands before walk control touches the same file.
- L6 · `dev-scanners`. K9 and CL3. Files: `.claude/workflow/scripts/contracts-verify.ts`, `.claude/hooks/scripts/scan-*.ts`.
- L7 · `gates-outside-astro` (B2). L8 · `copy-design-judges` (B3). L9 · `satellite-judges` (B4, waits on N1).

L2, L3, L6, L7, L8 touch different files and run side by side. L4 and L5 wait only on L1.

Overlap with lean-tests (`issues/open/lean-tests/test-cuts/`):

- `hook-guard-test-audit` lists tests for body-blocks, yaml-frontmatter, context-embed, scan-skill-shape, scan-section-shape, contracts-verify, handoff-schema and handoff-fixtures. `hook-cli-test-audit` lists the `repo-paths` tests (grep of each `design.md`).
- Rule (carry 2026-11-09 4a): a check's tests go with the check. So L2, L5 and L6 delete the test files or cases of the checks they delete, with their script lines.
- Owner split: this chart publishes its delete list at handoff. The lean-tests audit gives those files the existing reason code "tests a deleted part" and does not audit them. Everything else in hook tests is lean-tests'.
- Protection catchers named in L1's record carry the lean-tests "protected" flag. A lean-tests delete of one needs its planted-defect record (brief A2), which is the same proof this chart wants.
- L6 removes scripts from `framework:verify:cheap`. The lean-tests collapse leaf rewires that list last (wiring 1a), so L6 only deletes its own lines.
- Walk-control hook unit tests already wait for lean-walk-control (cut-rule 2a). Same boundary as T2.

## 12. Q9 · Consumers and regrowth

Consumers:

- A stop is a signal to the agent in the session. Nothing in a consumer repo stores it. So a removed form stop changes no consumer file.
- Every cut here widens what is accepted. An input accepted yesterday is accepted today. A consumer in the middle of a walk (face-med-store, phase 23 of 51, merged map) can update without a new refusal.
- The stops that carry input-fixing signal are K5's input facts. They stay.
- Consumers on old releases keep the old checks until they update (1 of 51 marked consumers is on the release head, merged map).
- Local blueprints in consumers (`shopify-simple-store`, `promos`) depend on admission ids that go to walk control, not on anything cut here (low: not read).
- Shipping: validators and scanners are shipped files, so N5 applies. Lean-tests got an N5 exception for tests only.

Regrowth:

- (a, rec) Use what was already decided and never ran: agent-latitude check-retirement 1.3 (each blocking check states the outcome it prevents and one valid variation it accepts, judged at review) and 2a.1 (a review on any confirmed block on valid work, plus a quarterly quiet list). Add one sentence to the same rule: a check that reads only wording, length or layout is not added. Seed it into akrogon's review step, as lean-tests did for tests (akrogon#187).
- (b) A count ratchet in cheap verify on the number of refusal codes. It is objective, and it is a check on checks that will be raised by habit.
- (c) Nothing. The 2026-10-16 rule exists and form checks still arrived.
- Evidence that (a) needs a trigger: the ledger exists since 2026-10-16, and `selection-writer` kept firing wrongly for six weeks with one review.

## 13. Pitfalls over the work's lifetime

- R1 · A form check was the only catch of a real failure. Removed by the "what still catches" line per member, and by cutting CL1 first, where nothing stops today.
- R2 · A mixed file loses a protection branch during the cut. Removed by the L1 record run before and after.
- R3 · Walk control later rebuilds the dispatch record and a "P via walk" check silently stops seeing its input. This chart hands lean-walk-control the L1 record as an acceptance input.
- R4 · Removing the profile system breaks a consumer that set `strict`. Low odds (CL1). The leaf greps consumer `config.md` files on GitHub again before shipping.
- R5 · K4 turns `.spec/` into a dump. The deliverable record names deliverables, and K4 keeps patterns where a program reads.
- R6 · Evidence-only judges become unread files. K8 (a) deletes any measurement with no named reader.
- R7 · K2 reopens the case the guard was written for. The leaf replays it.
- R8 · Sharper regex guards are still regex guards. Aliabadi's `guard.py` blocked a harmless edit twice and missed `git -C <path> reset --hard` (P1). Prefer facts about the target path over patterns on command text.
- R9 · The ledger sunset rule (agent-latitude 1.5: delete the append if two reviews pass unread) would remove the only pain data this chart had. Keep the ledger through the lean session.

## 14. Practitioner research (August to December 2026)

Added to practitioners-B P11 and practitioners-C items 5 and 6. All six pages were fetched and read on 2026-12-04.

- P1 · Hassan Hassanzadeh Aliabadi, independent researcher. "Lessons Outlive Their Failures: A Case Study of Rules for AI Coding Agents", arXiv 2610.32578, 2026-10-23. First-hand, one repository, three agent tools, six weeks. 118 logged failures. Of five failures replayed on a newer model, three did not occur with or without the fix. A regex command guard "blocked a harmless documentation edit" and "the same false positive recurred weeks later". Method: "replay the stored trigger task for each lesson without that lesson active" and archive rules that no longer change outcomes. 30 sessions cost about $3.55. For code-expressible invariants, "a deterministic pre-commit check therefore remains the only reliable defence". Why listen: the only in-window first-hand retirement method with a cost. Limit: one person, one repository. Moves CL1, K3, R8, and supports 3a's record-not-test proof.
- P2 · Amine Raji, AI security researcher. "When a Pre-Tool Hook Crashes, CrewAI and the Claude Agent SDK Run the Tool Anyway", aminrj.com, 2026-11-14. First-hand tests of five frameworks. A raising hook let the tool run in two of them. Advice: enforcing hooks fail closed, with a timeout inside the hook whose timeout path denies. Fail-open "is fair for a hook that logs or rewrites a prompt" and "the wrong default for a hook whose job is to say no". Limit: Python SDKs, not the CLI's command hooks. Moves K6 option (a).
- P3 · Start Debugging (Marius Bughiu's site, written with an AI agent, mostly from vendor docs), 2026-10-31. Secondary. States the host rule this repo already uses: Claude Code command hooks proceed on crash or timeout unless `onFailure: block`. Rule offered: "fail closed when the hook runs before an action you cannot undo and its job is to say no"; formatters, linters and completion gates fail open. Checked against `settings.json` (F1). Weak source, consistent with P2.
- P4 · Weiheng Wu and others, Singapore Management University. "Shall We Approve? Consequence-Aware Approval for Autonomous Coding Agents", arXiv 2610.40753, 2026-10-29. Their approver judges observed effects of a command, not its text. False blocks on safe tasks: 1.0% with effect evidence, 61.8% for the same approver without it. "Text-based approvers fail for lack of visibility, not for lack of strictness." Moves K2 and K3: judge the target and the effect, not the command string or the shell directory.
- P5 · Zhengyang Zhu and others, Sun Yat-sen University and four more. "HarnessSecurity-Bench", arXiv 2610.07639, 2026-10-06. Nine mechanisms on six agent CLIs, 2,500 trials. Containment did the work: network isolation cut attack success from 57.1% to 0.8%. Allowed commands "can leave unauthorized operations reachable through alternative execution paths". Hooks were not tested. Moves N3: path and scope checks are the protection worth keeping, and pattern guards are the weak kind.
- P6 · OpenHands issue 6120, 2026-10-21, open. A policy hook there "cannot fail closed". Shows the default elsewhere is fail-open and teams are adding the switch this repo already sets.

Where they agree: deterministic checks belong on objective facts, and protection hooks fail closed. Where they differ from this chart's plan: none measured the cost of false stops in human or agent time. P4 is the only one with a false-block rate.

What flips the advice: P1's replay method needs stored trigger tasks, which exist here only for some checks. P2's rule assumes the hook's job is to say no, which is why CL1 and CL2 leave those hooks first.

Searches that found nothing usable: a first-hand account of a team removing hooks or validators because of false stops, with before and after numbers. A case study of a deterministic quality gate turned into evidence for a model judge. Queries ran on guardrail removal and false blocks, fail-open and fail-closed hooks, approval fatigue and classifier false-positive rates, quality gates replaced by judges, and "we removed" harness checks for newer models.

## 15. Gaps

- G1 · No client-run block data beyond four local checkouts. The other consumer ledgers are on other machines or absent.
- G2 · No per-gate failure history (F16). Rows in B2 to B4 will say "unmeasured".
- G3 · CL3 members are matched by name only.
- G4 · I did not verify the deploy and external-push confirmations for N3-8.
- G5 · Whether the host can give each fork its own scratch path (K3).
- G6 · Whether a consumer sets `validation_profile` in an unindexed repo.
