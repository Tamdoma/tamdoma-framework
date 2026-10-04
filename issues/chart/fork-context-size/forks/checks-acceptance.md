# Fork: checks and acceptance

## Question
Which checks prove the fix works and keeps working, where each runs, and which live acceptance runs must pass before the leaves are done?

## Carries
delivery 3a/4a, overflow 12a-15a, routeless 5a, scope 18a/19a, every later fork's own tests, map K4/K7, lock L3. Proofs owed in CHART.md.

## Round (2026-10-04)
Sources: slots/checks-request.md, checks-A.md, checks-B.md, checks-C.md, checks-merged.md (with After rebuttals), checks-rebuttal-B.md, checks-rebuttal-C.md.

Agreed (A,B,C), binding for the leaves:
- Live check inside `completeDispatch` (`skill-completion.ts:108-146`), fed by `agent_transcript_path` from SubagentStop (`subagentstop-skill.ts:54,84-92`). No new hook (L3). Held stops keep the path. It finds the child's initial user prompt by the proven transcript shape and dispatch identity and rejects missing or ambiguous evidence.
- Failure: run recorded failed with a reason word (shell disabled naming `disableSkillShellExecution`, persisted naming `bashOutputMaxChars` below 28,000 or a host change, pages differ, incomplete). Gates and progression skipped, orchestrator reports, no retry. Not through the warning-only catch. Bounded within the hook timeout, timeout never success.
- Static coverage in blocking `hooks:verify`: `contracts:verify` added to `hooks:verify:core` (missing today, `package.json:164`). Every route, blueprint × phase × attached extension binding and fixture batch case through the real pager, fit = at most 10 pages (line packing can fill ten pages under 280,000). Every handoff skill has exactly ten page lines in order. Live-check unit tests (good, persisted, literal `!`, missing page, swapped pages, mixed fingerprints). Hook tests for both PostToolUseFailure branches with slot occupancy, the 2.1.280 floor refusal, the 20a refusal. Per-fork tests for 9a-16a, 20a-25a, 27a, 29c. Batch briefs are runtime data: the static gate covers fixtures, 13a covers the rest, and the test says so.
- Acceptance on an installed Claude Code host with the framework installed, by the leaf, recording tokens, cache and time from transcripts. Scripted run/check pair (existing `run-`/`check-` trace pattern) for: near limit (~275K, answer only on the last page), over limit refused before launch, page failure after validation releasing the slot (scratch-only extra PreToolUse hook grows a fixture library), oversize handoff spanning pages, shell disabled, `bashOutputMaxChars` below 28,000. Near-limit and slot cases also on 2.1.280. By hand with the live check: heaviest real route with late-section work proven by output, heavy batch slot after regroup, fresh local-business project through the new `data-extraction-prep` route. Saved evidence reviewed independently.
- Permission runs launch without `--dangerously-skip-permissions` (all existing launchers pass it: `lib/session-trace.ts:114`, `run-effort-guard-live.ts:165`, `check-batch-lane-trace.test.ts:121`, `check-slot-scratch-run.test.ts:38`).
- No CI in this chart. Nothing runs tests automatically today (`release-branch.yml` runs none). The live check is the automatic regression check, the static gate runs by hand. CI goes Off route.
- Inline skills out of scope (destination names forked runs).

## Answer (2026-10-04)
Operator: "31a | 32a | 33a".
- 31a: each page prints one short line with page number, full-build length and full-build fingerprint (sha256), counted inside the page. The live check passes when ten lines appear in order 1-10, all name the same fingerprint and length, and the joined bodies match. No rebuild at completion. Replaces delivery 4a's "compares the delivered prompt to one fresh build". Reason: helpers edit injected `.spec` files during normal runs, so a rebuild gives false failures.
- 32a: the door proves near-280K arrival and page-command permissions under framework settings and hooks before handoff. Slot release after a page failure is a leaf done-criterion (hook test plus the scripted live case), per 12a.
- 33a: a route or case needing the tenth page (over 9 × 28,000 = 252,000) prints a warning with route and page count and still passes. Replaces delivery 3a's "fails ... near it".

## Door proofs (2026-10-04, 32a)
Record: slots/proof-C.md (run by C, request slots/proof-request.md). No `--dangerously-skip-permissions`. Total about $3.55.
- P1 near-280K arrival: pass on 2.1.289 and 2.1.280. 279,900-character first prompt, ten 31a fingerprint lines in order and equal, joined bodies hash-match, no `<persisted-output>`, worker reported the page-10 fact. Stand-in pager, print mode.
- P2 page commands under framework settings and hooks (2.1.289, byte-identical settings, real hooks): all ten ran, no denial, no framework hook saw or changed them (PreToolUse Bash does not fire on `!` lines). Effort guard and SubagentStop ran normally.
- P2 limit: the scratch workspace was untrusted, so `permissions.allow` was ignored. The page lines ran because the skill lists `Bash` in `allowed-tools`. With `allowed-tools: [Read]`, page 1 is refused with no fork, even with a settings or `--allowedTools` Bash allow.
- A verified: 11 skills with an inject line lack `Bash` in `allowed-tools`. 5 batch workers (run inside a slot that has Bash), `_template`, and 5 ordinary skills: admin-create-resume-state, admin-design-mini-blueprint, arch-discover-page-schema, dev-build-emdash, dev-build-redirects.
- Presented: Q34 (34a every skill with page lines lists `Bash` in `allowed-tools`, static check; 34b rely on settings allow and prove it in a trusted consumer).

## Answer, Q34 (2026-10-04)
Operator: "34b, I don't want to do it on a per skill basis, that's just crazy. They all need to be able to do it all the time."
- 34b: page-line permission comes from framework settings for every skill, not per-skill `allowed-tools`. The door proves it in a trusted consumer before handoff.

## Q35 (2026-10-04)
34b proof stopped: the scratch consumer under `.temp/` was untrusted, so settings allow rules were ignored (slots/proof-34b-C.md). Trust is per path, not inherited from the framework folder.
Operator: "35a". The operator accepts the trust dialog once at `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer` after C rebuilds it. Human-only prerequisite, owner: operator.

## 34b proof (2026-10-05)
Record: slots/proof-34b-2-C.md. Trusted consumer `.temp/proof-34b/consumer`, framework settings byte-identical, skill `allowed-tools: [Read]`, print mode, no skip flag. About $2.84.
- Framework settings today refuse page line 1, with and without `$(...)`: the blanket `"Bash"` allow does not cover `!` lines (R1, R3, 2.1.289).
- Adding `"Bash(bun:*)"` to `permissions.allow` passes: ten pages, 279,845-character prompt, fingerprints match, page-10 fact reported, on 2.1.289 (R2) and 2.1.280 (R4).
- Limits: only that rule text tried; deny rules not exercised; print mode only; positional probe skill (no handoff validation, slot claim or completion gates); each consumer must be trusted; 2.1.281-2.1.288 not run.

Binding shape (A, C proof, B final-shape check slots/perm-final-B.md):
- `"Bash(bun:*)"` in framework `.claude/settings.json` `permissions.allow`. Framework-owned and shipped by admin-factory-update (`test/replay-consumer.ts:436,561`). No per-skill `allowed-tools` change.
- Static check in hooks:verify: the rule is present and every page line starts with `bun `.
- A refused page line yields no child transcript, so its reason comes from the existing Skill failure path (`posttool-failure-skill.ts:58-81`), keeping the actual error text and releasing any claimed slot (B). The reason names the allow rule or trust only when the error shows it. Deny rules and hook refusals stay effective (B).
- Acceptance includes a real handoff skill and a slot with the shipped settings (B).

## Answer, Q36 (2026-10-05)
Operator: "36a". Acceptance runs reuse the trusted consumer path `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer`, rebuilt by the leaf as needed. No new trust step. Needs sheet: nothing else needed from the operator (no outside-account keys; acceptance creates no Google resources).
