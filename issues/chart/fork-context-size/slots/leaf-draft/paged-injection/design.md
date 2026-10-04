# Design: paged-injection

## Binding decisions, verbatim

Source: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-context-size/forks/delivery.md`

### Answer
Operator 2026-10-04: "1a | 2a | 4a |" with 3a taken earlier ("Two hundred and eighty thousand is fine.").
- Q1 1a: paged injection. Fixed `!` page lines per skill, each printing page N of the same deterministic output, cut at the last line break under the page size. Rejected 1b (bundle file plus read-coverage hook gate) and 1c (ship `bashOutputMaxChars`).
- Q2 2a: L1 superseded for page lines only. Every page line is the same strict injector call on bare `$ARGUMENTS` plus a page number. No `|| true`, no guard, no other shell line. "Exactly one inject line" (`inject-context.ts:257`) becomes "exactly the page lines".
- Q3 3a: 10 lines of 28,000 characters (JavaScript string length), 280,000 max. Unused pages print one short fixed line. Over 280,000 fails loudly at start with skill, route, size and limit. A commit-time test runs every route and fails over the limit or near it. Batch prep splits a batch before dispatch instead of failing at start.
- Q4 4a: each page rebuilds from live files. No snapshot file. The live check (fork 3) compares the delivered prompt to one fresh build.
- Held disagreement: B preferred 1b and asked for a snapshot (4b). Carried into the leaf design.
- Operator 2026-10-04 (mid-turn): "You also need to make sure that everything loads in order if it gets split into pages. Did you think about that?"
- (A) Order contract for the leaf: (1) the builder keeps today's one fixed sequence (handoff, principles, kit, contracts, libraries, docs, unit briefs, subroutines); (2) page N starts at the character after page N-1 ends, so pages joined 1..10 equal the full output with no gap, overlap or reorder; (3) page lines sit in SKILL.md in ascending order 1..10, and Claude Code places each `!` output at its line's position (C p9: 8 pages arrived in file order, body after them intact). Checks: a commit test that pages 1..10 joined equal one full build for every route and batch case; the live check (fork 3) compares the delivered prompt with one fresh build, which catches reorder, gaps and duplicates. Whether Claude Code runs the 10 commands one after another or in parallel is not known and does not change placement.

Superseded in part (2026-10-04, forks/checks-acceptance.md): 31a replaces 4a's live comparison with page fingerprint lines, 33a makes "near the limit" (needs the tenth page) a warning, not a failure.

Source: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-context-size/forks/overflow.md`

### Answer
Operator 2026-10-04: "12a | 13a | 14a | 15a |"
- Q12 12a: one pure build function returns text or a typed error. Fit means the real pager returns at most 10 pages. Checked at handoff validation before dispatch (same home as routeless 5a) and again by every page line. Failure: exit 1, one stderr line with reason word (`context-over-limit`, `line-over-page`, `handoff-over-limit`, `unit-over-limit`), skill, route or batch, size, pages_needed, max_pages=10, no stdout. Slot released by the existing PostToolUseFailure path (`posttool-failure-skill.ts` → `skill-completion.ts`), proven by a hook test and one live run. Orchestrator reports and does not retry.
- Q13 13a: create, prep subroutines get a deterministic size-check helper (same builder) and regroup same-type units before writing the assignments file; `emitHandoffs` refuses any oversize batch before publishing (backstop). Repair, `batch-lane.ts` chunks by size as well as count, largest fitting prefix in stable order. No second runtime target. A single unit or shared handoff over the limit fails with its own reason and goes to the operator.
- Q14 14a: no handoff rule, it spans pages. A line over 28,000 fails (`line-over-page`), never hard-cut. Commit test: no injected source file has a line over a page.
- Q15 15a: delete the marker rule at `skill-shape-contract.md:79`, replace with the 10-page, ordered, loud-abort contract, and fix the "single `!` line" wording.
- Carried: limit and page size live in one place. Fog kept: design-variant-batch brief sizes (covered by unit-over-limit).

Source: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-context-size/forks/scope.md`

### Answer

Operator 2026-10-04: "18a | 19a |"

- Q18 18a. Claude Code only. One sentence in `skill-shape-contract.md` beside the page-line rule: framework skills deliver context only under Claude Code. akrogon and blepsis skills are outside this exclusion. No Codex or Pi adapter.
- Q19 19a. Floor stays `HOST_VERSION_FLOOR = '2.1.280'` (`hooks/infrastructure/effort-guard.ts:10`), one constant. `pretool-skill.ts` reads the running version from the latest stamped line of the parent session transcript (`transcript_path`) and refuses a skill below the floor before the worker starts, with a reason naming the running version and the floor. Newer versions always pass. `claude --version` is not used. The live delivered-prompt check stays, and names `disableSkillShellExecution` and a `bashOutputMaxChars` below 28,000 when they cause a failure.
- Held disagreement (C): no pre-launch check. The after-run live check is enough, and the floor check belongs to the effort guard.

Source: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-context-size/forks/checks-acceptance.md`

### Round (2026-10-04)
Sources: slots/checks-request.md, checks-A.md, checks-B.md, checks-C.md, checks-merged.md (with After rebuttals), checks-rebuttal-B.md, checks-rebuttal-C.md.

Agreed (A,B,C), binding for the leaves:
- Live check inside `completeDispatch` (`skill-completion.ts:108-146`), fed by `agent_transcript_path` from SubagentStop (`subagentstop-skill.ts:54,84-92`). No new hook (L3). Held stops keep the path. It finds the child's initial user prompt by the proven transcript shape and dispatch identity and rejects missing or ambiguous evidence.
- Failure: run recorded failed with a reason word (shell disabled naming `disableSkillShellExecution`, persisted naming `bashOutputMaxChars` below 28,000 or a host change, pages differ, incomplete). Gates and progression skipped, orchestrator reports, no retry. Not through the warning-only catch. Bounded within the hook timeout, timeout never success.
- Static coverage in blocking `hooks:verify`: `contracts:verify` added to `hooks:verify:core` (missing today, `package.json:164`). Every route, blueprint × phase × attached extension binding and fixture batch case through the real pager, fit = at most 10 pages (line packing can fill ten pages under 280,000). Every handoff skill has exactly ten page lines in order. Live-check unit tests (good, persisted, literal `!`, missing page, swapped pages, mixed fingerprints). Hook tests for both PostToolUseFailure branches with slot occupancy, the 2.1.280 floor refusal, the 20a refusal. Per-fork tests for 9a-16a, 20a-25a, 27a, 29c. Batch briefs are runtime data: the static gate covers fixtures, 13a covers the rest, and the test says so.
- Acceptance on an installed Claude Code host with the framework installed, by the leaf, recording tokens, cache and time from transcripts. Scripted run/check pair (existing `run-`/`check-` trace pattern) for: near limit (~275K, answer only on the last page), over limit refused before launch, page failure after validation releasing the slot (scratch-only extra PreToolUse hook grows a fixture library), oversize handoff spanning pages, shell disabled, `bashOutputMaxChars` below 28,000. Near-limit and slot cases also on 2.1.280. By hand with the live check: heaviest real route with late-section work proven by output, heavy batch slot after regroup, fresh local-business project through the new `data-extraction-prep` route. Saved evidence reviewed independently.
- Permission runs launch without `--dangerously-skip-permissions` (all existing launchers pass it: `lib/session-trace.ts:114`, `run-effort-guard-live.ts:165`, `check-batch-lane-trace.test.ts:121`, `check-slot-scratch-run.test.ts:38`).
- No CI in this chart. Nothing runs tests automatically today (`release-branch.yml` runs none). The live check is the automatic regression check, the static gate runs by hand. CI goes Off route.
- Inline skills out of scope (destination names forked runs).

### Answer (2026-10-04)
Operator: "31a | 32a | 33a".
- 31a: each page prints one short line with page number, full-build length and full-build fingerprint (sha256), counted inside the page. The live check passes when ten lines appear in order 1-10, all name the same fingerprint and length, and the joined bodies match. No rebuild at completion. Replaces delivery 4a's "compares the delivered prompt to one fresh build". Reason: helpers edit injected `.spec` files during normal runs, so a rebuild gives false failures.
- 32a: the door proves near-280K arrival and page-command permissions under framework settings and hooks before handoff. Slot release after a page failure is a leaf done-criterion (hook test plus the scripted live case), per 12a.
- 33a: a route or case needing the tenth page (over 9 × 28,000 = 252,000) prints a warning with route and page count and still passes. Replaces delivery 3a's "fails ... near it".

### Door proofs (2026-10-04, 32a)
Record: slots/proof-C.md (run by C, request slots/proof-request.md). No `--dangerously-skip-permissions`. Total about $3.55.
- P1 near-280K arrival: pass on 2.1.289 and 2.1.280. 279,900-character first prompt, ten 31a fingerprint lines in order and equal, joined bodies hash-match, no `<persisted-output>`, worker reported the page-10 fact. Stand-in pager, print mode.
- P2 page commands under framework settings and hooks (2.1.289, byte-identical settings, real hooks): all ten ran, no denial, no framework hook saw or changed them (PreToolUse Bash does not fire on `!` lines). Effort guard and SubagentStop ran normally.
- P2 limit: the scratch workspace was untrusted, so `permissions.allow` was ignored. The page lines ran because the skill lists `Bash` in `allowed-tools`. With `allowed-tools: [Read]`, page 1 is refused with no fork, even with a settings or `--allowedTools` Bash allow.
- A verified: 11 skills with an inject line lack `Bash` in `allowed-tools`. 5 batch workers (run inside a slot that has Bash), `_template`, and 5 ordinary skills: admin-create-resume-state, admin-design-mini-blueprint, arch-discover-page-schema, dev-build-emdash, dev-build-redirects.
- Presented: Q34 (34a every skill with page lines lists `Bash` in `allowed-tools`, static check; 34b rely on settings allow and prove it in a trusted consumer).

### Answer, Q34 (2026-10-04)
Operator: "34b, I don't want to do it on a per skill basis, that's just crazy. They all need to be able to do it all the time."
- 34b: page-line permission comes from framework settings for every skill, not per-skill `allowed-tools`. The door proves it in a trusted consumer before handoff.

### Q35 (2026-10-04)
34b proof stopped: the scratch consumer under `.temp/` was untrusted, so settings allow rules were ignored (slots/proof-34b-C.md). Trust is per path, not inherited from the framework folder.
Operator: "35a". The operator accepts the trust dialog once at `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer` after C rebuilds it. Human-only prerequisite, owner: operator.

### 34b proof (2026-10-05)
Record: slots/proof-34b-2-C.md. Trusted consumer `.temp/proof-34b/consumer`, framework settings byte-identical, skill `allowed-tools: [Read]`, print mode, no skip flag. About $2.84.
- Framework settings today refuse page line 1, with and without `$(...)`: the blanket `"Bash"` allow does not cover `!` lines (R1, R3, 2.1.289).
- Adding `"Bash(bun:*)"` to `permissions.allow` passes: ten pages, 279,845-character prompt, fingerprints match, page-10 fact reported, on 2.1.289 (R2) and 2.1.280 (R4).
- Limits: only that rule text tried; deny rules not exercised; print mode only; positional probe skill (no handoff validation, slot claim or completion gates); each consumer must be trusted; 2.1.281-2.1.288 not run.

Binding shape (A, C proof, B final-shape check slots/perm-final-B.md):
- `"Bash(bun:*)"` in framework `.claude/settings.json` `permissions.allow`. Framework-owned and shipped by admin-factory-update (`test/replay-consumer.ts:436,561`). No per-skill `allowed-tools` change.
- Static check in hooks:verify: the rule is present and every page line starts with `bun `.
- A refused page line yields no child transcript, so its reason comes from the existing Skill failure path (`posttool-failure-skill.ts:58-81`), keeping the actual error text and releasing any claimed slot (B). The reason names the allow rule or trust only when the error shows it. Deny rules and hook refusals stay effective (B).
- Acceptance includes a real handoff skill and a slot with the shipped settings (B).

### Answer, Q36 (2026-10-05)
Operator: "36a". Acceptance runs reuse the trusted consumer path `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer`, rebuilt by the leaf as needed. No new trust step. Needs sheet: nothing else needed from the operator (no outside-account keys; acceptance creates no Google resources).

### Excluded here

- 4a's live comparison and the live check itself: owned by delivery-live-check (31a replaces 4a's comparison).
- 13a batch regrouping, `emitHandoffs` backstop, repair chunking and `unit-over-limit`: owned by batch-size-fit. This leaf provides the builder and fit function it reuses.
- 12a slot release on a page failure and its hook tests: owned by delivery-live-check. Its live run is owned by context-acceptance.
- 19a version floor: owned by host-version-floor. 18a's sentence is written here.
- Acceptance runs (32a, 36a): owned by context-acceptance.
- `contracts:verify` inside `hooks:verify:core`: owned by route-required (5a).

## Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

- No vanity tests: tests drive the real pager over the real skills, routes, blueprints and fixtures. No hand-built stand-in contexts except for the oversize, long-line and oversize-handoff refusals, which are realistic negative inputs.
- Cheapest sufficient test: the join, size, fingerprint and refusal rules are pure logic, proven by unit tests on the builder and pager plus the static walk over real repository content. No live model run in this leaf: P1 and 34b already prove host delivery, and context-acceptance runs the live cases.
- New behavior shows one deliberate break: for example, a page boundary off by one character must turn the join test red.
- Writer and checker share one rule: the page size, page count and fingerprint line format live in one exported place that the pager, the static check and the live check (delivery-live-check) all import.

## Leaf architecture

Owned surfaces:
- `.claude/skills/_shared/scripts/inject-context.ts`: `buildContext` becomes one pure function returning text or a typed error. A pager splits that text at the last line break at or under the page budget (28,000 minus the fingerprint line). CLI: `inject-context.ts <skill> "$ARGUMENTS" --page N` and `inject-context.ts --render <slot> "$ARGUMENTS" --page N`. Every call rebuilds from live files (4a, no snapshot).
- One exported constants module (page size 28,000, page count 10) and the fingerprint line format `<!-- tamdoma-context page N of 10 length=<full> sha256=<hash> -->` (C's shape, A agrees), imported by every consumer.
- Handoff validation (`hooks/.../validate-handoff-schema.ts`, the pretool home that 5a also uses) calls the same builder and fit check before dispatch.
- `renderSlot`: finds the worker's ten page lines (was "exactly 1 inject line", `inject-context.ts:257`), replaces them with the full worker context once, and the slot's own page lines page the rendered text.
- All 72 SKILL.md files with an inject line, including `_template`: the one inject line becomes ten page lines in place.
- `.claude/settings.json`: add `"Bash(bun:*)"` to `permissions.allow`. Shipped by admin-factory-update like the rest of the file (`test/replay-consumer.ts:436,561`). No per-skill `allowed-tools` change (34b).
- `skill-shape-contract.md`: 2a, 15a, 18a wording.
- Static tests in `hooks/tests/` (run by `bun run hooks:verify`).

Order contract (delivery): the builder keeps today's one fixed section sequence (handoff, principles, kit, contracts, libraries, docs, unit briefs, subroutines). The handoff spans pages like any other text (14a).

Reason-word stderr line, one line, structured fields: `reason=<word> skill=<skill> route=<route>|batch=<batch> size=<n> pages_needed=<n> max_pages=10`. The exact field layout is the implementer's choice. The words and fields are fixed.

Exclusions: no retry, no hard-cut of long lines, no snapshot file, no Codex or Pi adapter.

Line references were inspected at framework `89714d0ae`. origin/main was 26 commits ahead at handoff and none of those commits change the cited logic. If a line moved, find the same code by name.

Chart: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-context-size/CHART.md`. Peer leaf review: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-context-size/slots/leaf-review-B.md`, `leaf-review-C.md`. Tags (A), (B), (C) mark lines changed by that review.

## Spine

Spine command: `bun run hooks:selftest` (destination blocking check `selftest`). (B)

| Stage | Owner leaf | Runs as |
|---|---|---|
| build and page: real builder, real pager, fingerprint lines | paged-injection | real |
| host delivery: Claude Code expands the ten page lines into the child prompt | outside (Claude Code) | replay of child transcripts (or Skill failure records when no fork starts) recorded from real runs by context-acceptance, each with capture command, Claude Code version and date. Until they land, delivery-live-check runs this stage on hand-written inputs built from the documented shapes |
| live check: transcript reader and classifier in `completeDispatch` | delivery-live-check | real, on hand-written inputs, then on the replayed recordings |
| recording: the scripted run/check pair records the host-delivery fixtures and adds them to the spine | context-acceptance | real runs at record time, replay in the spine |
| batch fit and slot render: size helper, regroup, `--render` paging | batch-size-fit | real |

Rule owner: paged-injection owns the page size, page count and fingerprint line format. delivery-live-check and batch-size-fit import them. delivery-live-check owns the classification rule. context-acceptance owns the recordings.
Each stage-owning leaf adds its stage to the spine test under `.claude/hooks/tests/` and deletes any stand-in its stage replaces. Recordings are re-recorded, never hand-patched, when the fingerprint format, page constants or host version under test change. Hand-written negative and edge inputs stay allowed. No merge needs a live model run.
