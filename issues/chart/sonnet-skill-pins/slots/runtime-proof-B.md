# Runtime proof — B, 2026-09-29

Pi runs the implementation seat. **Bun launches Claude Code for the actual trials and judge.** The seat's model is not the model being tested. This round selects the runner and proof requirements. No probe has been run, no runtime support is claimed, and no production pins change here.

All sources below were read **2026-09-29**. Repository paths are root-relative. `forks/` means `issues/chart/sonnet-skill-pins/forks/`. Research tiers: **operator** for the locks and supplied article; **primary** for code and official docs.

## 1. Should the small pre-handoff probe cover five successful fork cases?

The probe establishes that dispatch and evidence work. It does not replace each skill's later quality/cost trial.

| Case | Child pin | What actually runs |
|---|---|---|
| Ordinary fork, medium | Sonnet 5.5 / medium | A scratch `context: fork` skill through the Skill tool |
| Ordinary fork, high | Sonnet 5.5 / high | The high-retry execution path |
| Medium pool | Sonnet 5.5 / medium | Worker handoff through `meta-batch-slot-6`, representing group 6–10 |
| High pool | Sonnet 5.5 / high | Worker handoff through `meta-batch-slot-11`, representing group 11–15 |
| Judge | Opus 5.5 / high | A forked judge reads an anonymously ordered pair and writes its verdict |

Use an Opus-high parent for Sonnet-medium children, Opus-medium for Sonnet-high children, and Sonnet-medium for the Opus-high judge. Both model and effort contrast in each case. Each child must read an input, perform its declared work and write its own artifact/log. This catches ignored pins and fake success without a fork. High here proves retry plumbing, not an unauthorized high-first skill trial.

**Research — operator:** `forks/destination-and-gate.md:35`, `:36`; `forks/batch-pool.md:26`; `forks/skill-table.md:36`. **Primary:** `.claude/workflow/scripts/run-slot-scratch.ts:62` already uses a contrasting parent; `.claude/workflow/scripts/check-slot-scratch-run.ts:7` requires that contrast. [Skills docs](https://code.claude.com/docs/en/skills#run-skills-in-a-subagent) describe fork execution and headless waiting.

- **1a (recommended):** Run these five live cases. Statically check every generated slot in both groups, plus negative fixtures for mismatched worker/slot pairs, an effort override and a cap below the pin. This proves both pairs without ten identical live slot calls.
- **1b:** Also run all ten Sonnet slot names live. This gives extra coverage of generated names but adds calls without testing a new model/effort pair.

**Pitfalls:** Scratch groups are probe fixtures, not production pool promotion. Use the real slot-rendering and hook path. A temporary scaffold must be recorded as such and retested after the final implementation. Pool selection, full-group waiting and missing-group errors also need implementation tests; slot 6 succeeding alone does not prove those behaviors.

## 2. Should auto mode and the client launch path both be required?

Yes. The old runner uses `--dangerously-skip-permissions`, which is bypass mode. It cannot establish auto-mode behavior. The repository's `autoMode` settings block supplies policy, but does not prove which mode a client starts in.

**Research — primary:** `.claude/workflow/scripts/run-effort-guard-live.ts:154`, `.claude/workflow/scripts/lib/session-trace.ts:108`, `.claude/settings.json:40`. [CLI reference](https://code.claude.com/docs/en/cli-reference) documents `--permission-mode auto` and bypass equivalence. [Permission modes](https://code.claude.com/docs/en/permission-modes) supports auto with `-p` and lists Sonnet 5.5's family as supported. This improves the documentary evidence, but is not a live result for this identity/provider. [Skills docs](https://code.claude.com/docs/en/skills#frontmatter-reference) explain model restrictions and fork overrides.

- **2a (recommended):** Run the matrix explicitly with `--permission-mode auto`, no bypass flag. Record the actual client launcher, provider, authentication identity reference, effective mode and settings. If the client uses another mode, repeat the matrix there. A bypass run may diagnose a failure, but cannot turn an auto failure into a pass.
- **2b:** Run both auto and bypass matrices regardless, then add any distinct client mode. More diagnostic evidence, more calls.

**Pitfalls:** Pi's permissions say nothing about its Claude child. Keep the leaf's real Claude identity and applicable managed settings. Do not print credentials or silently strip restrictive settings. Headless runs cannot answer ordinary permission prompts, so denied or unfinished work fails the probe. Headless proof does not demonstrate interactive background scheduling; separate launcher processes remain necessary for trial fanout.

## 3. Should unclear model evidence or fallback block the result?

**Research — primary:** `.claude/workflow/scripts/lib/session-trace.ts:133` connects session, tool call, agent and child transcript; `:174` checks the child's tier. `.claude/hooks/infrastructure/effort-evidence.ts:174` reads `message.model`, entry `effort` and `version`; `:254` checks identity and terminal completion. `.claude/hooks/infrastructure/effort-guard.ts:140` distinguishes verified, mismatch, unverified and no-model-request.

Collect these together:

| Evidence | What it establishes |
|---|---|
| Raw `claude -p --output-format json`, including `modelUsage` | Models used and whole-run token/cache accounting, not which child used each model or its effort |
| Attributed child transcript | Every child assistant entry has the exact expected model and effort, with a supported host version |
| Reconciled `effort-evidence.jsonl` and guard decisions | The framework accepted the same dispatch evidence, with status `verified` |
| Artifact, log and judge result | Work actually completed; exit zero alone is insufficient |

[Cost tracking docs](https://code.claude.com/docs/en/agent-sdk/cost-tracking) say `modelUsage` includes subagents, while result `usage` excludes them. Cost fields are estimates, not billing authority. Preserve raw counters and price basis. Do not infer effort from thinking-token counts or a pin declaration.

**Research — operator:** [Osmani's Sonnet 5.5 article](https://claude.dev/blog/building-with-claude-sonnet-5-5/) describes optional API refusal fallback to Sonnet 5 for cyber/frontier-LLM refusals. That does not establish whether this Claude Code path enables it. CLI overload/unavailable-model fallback is a separate feature. The [permission docs](https://code.claude.com/docs/en/permission-modes#cost-and-latency) also say auto's classifier can use Sonnet 5: an aggregate Sonnet 5 entry is therefore not sufficient evidence of worker substitution.

- **3a (recommended):** Do not configure model fallback for trials. Inspect effective CLI/settings/provider behavior, retain raw evidence, and reject a worker that actually uses Sonnet 5 or any other wrong model. Exercise that rejection with a labelled transcript fixture. If substitution can occur invisibly and cannot be excluded, hold the affected handoff until it is observable or disabled through a supported control.
- **3b:** Add a real provider-supported fallback reproduction before handoff, if a safe, documented mechanism exists. This checks more than a fixture, but no such reproduction has been established here.

**Pitfalls:** A clean run does not prove fallback can never occur. A fabricated transcript proves the checker only. Attribute classifier/parent activity separately; do not reject it as worker drift or assume every unexplained Sonnet 5 token is harmless. Missing effort, incomplete transcripts and refusals never become passes. Reconcile before accepting a result, rather than treating delayed evidence as success.

## 4. Should the supported Claude Code floor become 2.1.284?

**Research — primary:** `.claude/hooks/infrastructure/effort-guard.ts:10` sets 2.1.280; `:148` checks transcript versions. `.claude/hooks/tests/effort-guard.test.ts:55` asserts that floor. **Operator source:** the article above says the `sonnet` alias resolves to 5.5 from 2.1.284. That is not proof that earlier versions reject an explicit `claude-sonnet-5-5` pin.

- **4a (recommended):** Establish **2.1.284 as the support floor after the matrix passes on that version**. Update the constant and affected tests in the implementation leaf. Record the exact binary version in every receipt. This avoids promising untested older support.
- **4b:** Retain 2.1.280, but run the matrix on 2.1.280 as well as the selected current host before claiming that support. This preserves compatibility at the cost of another version matrix.

**Pitfalls:** A passing newer binary does not prove 2.1.284. If that version cannot be tested, settle a tested floor explicitly. Raising the shared floor affects retained Opus skills too. Use full model IDs, never the moving alias, for worker and judge pins.

## 5. Should one Bun runner perform the probe and later paired trials?

**Research — operator:** `forks/destination-and-gate.md:34` requires every skill/route, `:35` fixes the blind Opus-high judge, and `:37` requires lower cost or elapsed time per accepted result. **Primary:** `.claude/workflow/scripts/run-effort-guard-live.ts:118` builds a scratch consumer, `:151` launches Claude, `:241` reconciles evidence. Its receipt currently keeps only limited fields (`:211`), so extend it rather than accepting its JSON parsing as proof. [Headless docs](https://code.claude.com/docs/en/headless) confirm ordinary `-p` loads project hooks and skills; `--bare` would skip the machinery being tested.

- **5a (recommended):** A reusable Bun launcher/evidence collector with separate probe and trial manifests. Pi invokes it; it launches fresh Claude processes in isolated scratch consumers. No SDK migration is needed.
- **5b:** Separate probe and trial scripts sharing the launcher/checker. Easier entry points, but more orchestration to maintain.

The trial manifest names the skill, every route/mode, frozen inputs, current Opus pin, candidate pin and checks. Run matched Opus/Sonnet copies with the same parent settings and cache conditions. Run the blinded judge in its own Opus-high fork. Keep retries, repairs, timeouts and failed attempts in the accepted-result accounting; record judge overhead separately. Medium failure tries high under T3; failed high retains Opus. Batch workers use matching scratch slots and only promote through P1.

Receipts retain argv, cwd, version, identity reference, permission mode, settings/provenance, input and code hashes, exit/timeout status, raw JSON/stderr, attributed transcripts, guard/evidence records, artifacts, checks and verdict. Export receipts before deleting only runner-owned scratch directories. Do not inherit the precedent's unconditional deletion of an arbitrary supplied scratch path (`run-effort-guard-live.ts:119`). Hooks must never run against the framework checkout. No unresolved evidence or failed subprocess may produce a passing receipt.

**Pitfalls:** The pre-handoff smoke is small; the later quality corpus is not settled by it. Fork-specific cost attribution must not double-count parent/child totals. Fresh sessions avoid resumed cumulative totals. Preserve comparable permission overhead, and do not claim dollar savings from subscription estimates alone.

## Challenge check

The unproved parts are the real identity/provider's behavior, exact client launch mode, observable effort fields and any hidden fallback. Documentation narrows these questions but cannot answer them for this installation. The real pre-handoff call remains required after this round is settled.

Reply **1a 2a 3a 4a 5a**, or change individual choices.
