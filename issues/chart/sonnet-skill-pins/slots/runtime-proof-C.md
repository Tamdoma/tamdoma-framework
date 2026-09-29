# Runtime proof: operator round C

Slot C, 2026-09-29. No probe has been run. Repo lines from main at ccf636557. Docs read 2026-09-29 unless dated otherwise.

## 1. The question in plain words

We are about to write `model: claude-sonnet-5-5` into skill files. Nothing in the repo has ever run that string. The hooks compare the model name the transcript reports against the pin, character for character (`effort-evidence.ts:197-199`, `session-trace.ts:195-199`). If Claude Code quietly runs Opus instead, every Sonnet dispatch fails verification and the leaf stalls. So before handoff, one script must run real Sonnet forks in a throwaway copy of the repo and show the transcript says Sonnet.

The operator's question ("I'm not using claude code for implementation inside the lifecycle") is answered by the precedent: `run-effort-guard-live.ts:151-154` spawns `claude -p --output-format json` from a bun script. The leaf seat runs bun. Claude Code only runs inside that child process, in a scratch folder, never against the framework checkout.

## 2. What the probe must run and prove

Six dispatches in one scratch consumer, each a `claude -p` child. Pass means every assistant entry in the child transcript has the expected `message.model`, `effort`, and a `version` at or above the floor (`session-trace.ts:174-199`, `effort-evidence.ts:180-185`), and the evidence reconcile prints `verified` (`run-effort-guard-live.ts:241-247`).

| Run | What forks | Expected | Proves |
|---|---|---|---|
| R1 | a scratch worker skill pinned `claude-sonnet-5-5`/`medium`, `context: fork`, `agent: general-purpose` | model sonnet, effort medium | the skill `model` line beats the agent type's model and the session model (X1-A proved this for Opus only) |
| R2 | same skill pinned `claude-sonnet-5-5`/`high` | sonnet, high | the T3 escalation pin also runs |
| R3 | `meta-batch-slot-6` (Sonnet medium group) with a Sonnet-medium worker in the handoff | sonnet, medium, guard `verified` | P1 slot group 6-10 |
| R4 | `meta-batch-slot-11` (Sonnet high group) with a Sonnet-high worker | sonnet, high, guard `verified` | P1 slot group 11-15 |
| R5 | `meta-batch-slot-1` (Opus) with a Sonnet-medium worker | blocked, `slot-worker-pin-mismatch`, no slot claim left | the guard still refuses cross-group dispatch (`effort-guard.ts:99-104`, `pretool-skill.ts:214-243`) |
| R6 | a judge skill pinned `claude-opus-5-5`/`high` with the 2026-09-28 basis | opus, high | D3's judge runs at its pin and the new basis kind passes contracts-verify |

Each run launches from a contrasting session, the way `run-slot-scratch.ts:62` does: `--model opus --effort low` for the Sonnet targets, `--model sonnet --effort high` for the judge. `check-slot-scratch-run.ts:87-92` already fails a run whose session matches the expected pin, so the proof is that the pin overrode the session, not that the session happened to match.

R1 and R3 run twice, once with `--dangerously-skip-permissions` and once with `--permission-mode auto` (section 4). Everything else runs once.

## 3. How model and effort are observed

Three sources, in order of trust.

- O1 Child transcript. Each assistant entry carries `message.model`, `effort` and `version` (`session-trace.ts:28-30`). This is what the production hooks read (`effort-evidence.ts:180-185`), so it is the only source that matters for "will the hooks accept it".
- O2 `claude -p --output-format json` result. Its `modelUsage` is "a map of model name to per-model token counts and cost" and "Counts subagent requests alongside the top-level loop, broken down by model" (code.claude.com/docs/en/agent-sdk/cost-tracking). The probe asserts the key set is exactly the session model plus the pinned model, and it records `inputTokens`, `outputTokens`, `cacheReadInputTokens`, `cacheCreationInputTokens` and `costUSD` per model for D5. The doc warns the cost is a client-side estimate, so D5 uses the token counts, not the dollars.
- O3 Evidence record. `effort-evidence-reconcile.ts` rebuilds the record from the persisted transcript and must print `verified` (`run-effort-guard-live.ts:241-247`). This proves the hook path, not just the raw file.

Wall time for D5 comes from the result's `duration_api_ms` and the script's own clock around the child.

## 4. Auto mode, bypass, and the path clients use

Facts:
- `claude -p` starts in `default` (Manual) unless a flag says otherwise (code.claude.com/docs/en/permission-modes, "Which mode a session starts in": "`claude -p` or the Agent SDK | `default`").
- The existing harness passes `--dangerously-skip-permissions` (`run-effort-guard-live.ts:154`, `session-trace.ts:108`). That is `bypassPermissions`.
- Interactive terminal sessions on v2.1.283 or later start in auto mode (same page). That is what an operator running the lifecycle by hand gets.
- Auto mode needs a supported model. On the Anthropic API that is "Claude Opus 4.6 or later, Sonnet 4.6 or later, or a Fable model" (same page, "Auto mode is available only when..."). Sonnet 5.5 qualifies. When auto is selected but unavailable, "Claude Code starts the session in Manual instead."
- The skills doc (read 2026-09-29) adds the fork-level rule: in auto mode "a model that auto mode doesn't support also isn't used, and the session keeps its current model."
- The repo's `.claude/settings.json` `autoMode` block is a classifier allow rule, not a starting mode. Project settings cannot set `auto` as the starting mode anyway (permission-modes doc: "If you set `"auto"` in `.claude/settings.json` ... the value doesn't take effect").

What this means: bypass and auto differ in who approves tool calls, and auto adds the one rule that can silently swap the model. So the probe must run the Sonnet fork under `--permission-mode auto` at least once, and the trial runner should use the same flag as the probe so trial evidence and lifecycle evidence come from the same path.

Options:
- O-A Probe and trials under `--dangerously-skip-permissions` only. Matches the precedent, misses the auto-mode fork rule. Rejected.
- O-B Probe under both flags, trials under `--permission-mode auto --permission-prompts none`. Recommended. Auto is the client path. `--permission-prompts none` denies anything the classifier would have prompted on instead of hanging the child (headless doc). Both flags exist on the installed 2.1.284.
- O-C Trials under bypass, probe under both. Cheaper per trial, but a trial that passes under bypass and a lifecycle that runs under auto are two different runtimes. Second choice if auto blocks scratch writes.

## 5. Refusal fallback to Sonnet 5

Facts (platform.claude.com/docs/en/build-with-claude/refusals-and-fallback and .../models/sonnet-5-5/whats-new-sonnet-5-5, read 2026-09-29):
- Server-side fallback is opt-in: it needs `fallbacks: "default"` in the request and the beta header `server-side-fallback-2026-07-01`. It retries `cyber` and `frontier_llm` declines on Sonnet 5, not `bio`, `reasoning_extraction` or `general_harms`.
- "the response names the model that served it, and the `fallback` content block marks the handoff."

So if Claude Code ever sent that header, the transcript's `message.model` would read `claude-sonnet-5` and the exact compare already fails it as `model-mismatch`. Nothing to build. The probe records whether any assistant entry names a model other than the pin, which covers this case without a separate test. Whether Claude Code sends the header is not stated in the Claude Code docs read today, and the probe cannot force a refusal on purpose, so this stays an observed-not-triggered check.

## 6. The 2.1.280 floor

`effort-guard.ts:10` sets `HOST_VERSION_FLOOR = '2.1.280'`. Every assistant entry's `version` must be at or above it (`effort-guard.ts:148-149`). The blog (read 2026-09-28) says the `sonnet` alias resolves to Sonnet 5.5 from v2.1.284. The installed host is 2.1.284. Whether an explicit `claude-sonnet-5-5` pin works on 2.1.280 to 2.1.283 is not documented.

Options:
- O-D Keep 2.1.280. A host between 2.1.280 and 2.1.283 might run a Sonnet pin or might not, and the evidence hook would accept whichever it did as long as the model string matched. Rejected: the floor is supposed to mean "tested here".
- O-E Raise to 2.1.284 in the same change as the first Sonnet pin. Recommended. It is the version the probe runs on, and the only version the vendor names. One constant, one test fixture update. Hosts below it get `host-version-below-floor`, a clear block instead of a silent fallback.
- O-F Per-model floor (Opus 2.1.280, Sonnet 2.1.284). Correct but adds a table for two rows. Not worth it until a third model arrives (Haiku 5.5, blog S11).

## 7. Trial runner shape

One bun script, `run-paired-trial.ts`, built from `run-effort-guard-live.ts` and `lib/session-trace.ts`. Inputs: skill name, handoff path, frozen corpus dir, expected Sonnet pin (medium or high), and optional slot group for `batch:` workers.

Steps:
1. Build the scratch consumer as `run-effort-guard-live.ts:118-149` does: copy `.claude/` and `integrations/`, rewrite the `!` lines, seed `.spec/`. Add a scratch `batch-slot-pool.json` listing the Opus group and the Sonnet group under test, and run `make-batch-slots.sh` inside the scratch so slots 6-10 or 11-15 exist there only (P1: production groups are generated only on a pass).
2. Write two copies of the skill under test: one with the current Opus pin, one with the Sonnet pin. For a `batch:` worker the two copies dispatch through slot 1 and slot 6 (or 11).
3. For each corpus item and each route the skill advertises (create, repair, every unit type): launch `claude -p --output-format json` from a contrasting session (`session-trace.ts:104-110`), once per pin, in random order. Collect the child transcript path from the dispatch record, run `checkChildTier` with the copy's pin, read `modelUsage` and `duration_api_ms`.
4. Run the mechanical gate the skill already has (the parent's verify or audit script). A failed gate is a failed item for that pin.
5. For rows without a whole-contract gate, dispatch the judge skill (Opus high, R6's pin) with both outputs in random order and the model names stripped. Record pass, fail or undecided.
6. Write the paired record: per item and route, pin, gate result, judge verdict, tokens by cache category, wall time, host version, session and agent ids, child transcript path. Verdict `pass` only if every item passes quality and the Sonnet side's tokens or time per accepted item is below the Opus side (D5).

The pre-handoff probe is the same script with a `--probe` flag that runs R1 to R6 on a one-line worker and no corpus.

## 8. Pitfalls

- P1 Background forks. The slot skills set `background: true`. A `claude -p` child waits for background subagents, but "the wait ends after 10 minutes of continuous idle waiting" (headless doc). The runner's own timeout (`run-effort-guard-live.ts:22`, 10 minutes) must exceed the longest trial item or the record is truncated. Raise it per skill.
- P2 Scratch pool generation. `make-batch-slots.sh:8` reads the pool file from the repo it runs in. Run it inside the scratch, never the checkout (LESSONS 2026-09-12, 2026-09-26).
- P3 Judge blindness. The judge reads outputs, and outputs can leak the model through phrasing. Strip file names and any model or version strings before handing them over.
- P4 Auto-mode classifier denials. Under `--permission-mode auto --permission-prompts none`, a denied Write shows up as `permission_denials` in the result and as a missing artifact. The runner must fail the item loudly, not count it as a Sonnet quality failure.
- P5 Contrasting session cost. Each launch spends a parent session turn on the contrasting model. Keep the parent prompt to the one-line "Invoke the Skill tool" form (`run-slot-scratch.ts:19`).
- P6 Cost estimate drift. `costUSD` "can drift from what you are actually billed" (cost-tracking doc). D5 compares tokens by category and wall time, and treats dollars as a display value.
- P7 `check-slot-scratch-run.ts:22-24` hardcodes Opus medium and slot 1. The probe needs those as parameters, otherwise R3 and R4 cannot be checked with the existing tool.
- P8 Thinking blocks from Sonnet 5.5 are readable only by Sonnet 5.5 (whats-new doc). Irrelevant inside one fork, but a resumed or continued trial session that switched models would drop reasoning silently. The runner never resumes.

## 9. Recommendation

Run the probe as R1 to R6 under both permission paths, raise the floor to 2.1.284 in the same change as the first Sonnet pin, build the trial runner as one parameterized script on the existing harness, and run trials under `--permission-mode auto --permission-prompts none`. Fallback needs no mechanism because the exact model compare already catches it.
