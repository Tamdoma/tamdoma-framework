# Merged: runtime-proof

Merged 2026-09-29 from runtime-proof-A.md, -B.md, -C.md. Tags name agreeing slots. No probe has run.

## Facts
- Leaf seats run pi. A bun script launches `claude -p` children in a scratch consumer, following `run-effort-guard-live.ts:118-154`, `:241-247`. The seat's model is not the model under test. (A,B,C)
- Effort evidence already requires every child assistant entry's `message.model` and `effort` to equal the pin, and its `version` to meet the host floor (`effort-guard.ts:148`) (`effort-evidence.ts:180-185`, `:197-210`, `session-trace.ts:174-199`). Sonnet needs no new observer. (A,B,C)
- Unconfigured `claude -p` starts in Manual. A flag or settings can choose another start mode (CLI reference). The precedent uses bypass (`--dangerously-skip-permissions`). Interactive sessions on 2.1.283+ start in auto. In auto mode an unsupported fork model is ignored and the session model is kept (skills doc). Sonnet 5.5 is supported for auto (permission-modes doc, read 2026-09-29). (B,C) Project `autoMode` settings are classifier rules, not a start mode. (B,C)
- `modelUsage` in the `-p` JSON includes subagents per model. `costUSD` is a client estimate, not billing. D5 cost is computed from recorded token categories at a stated price basis, or D5 uses measured wall time. (B,C)
- Server fallback to Sonnet 5 is opt-in (`fallbacks` plus a beta header) and the response names the serving model, so a recorded fallback fails the exact compare as `model-mismatch`. Whether Claude Code ever sends that header is undocumented. No safe way to force a refusal. (A,B,C)
- The auto-mode classifier can itself use Sonnet 5, so a Sonnet 5 key in `modelUsage` does not prove the worker drifted. (B)

## Q1 What must the probe run?
Recommended (A,B,C, C's set): six `claude -p` dispatches from a contrasting parent session (`run-slot-scratch.ts:62`, `check-slot-scratch-run.ts:87-92`), positive cases doing real work and reconciled to `verified`:
1. Forked skill pinned Sonnet/medium.
2. The same skill pinned Sonnet/high (the T3 retry path).
3. `meta-batch-slot-6` with a Sonnet/medium worker.
4. `meta-batch-slot-11` with a Sonnet/high worker.
5. Expected-block case: `meta-batch-slot-1` (Opus) with a Sonnet/medium worker is blocked before the child runs, as `slot-worker-pin-mismatch`, with no slot claim left. Zero assistant requests is a block, not `verified` (`effort-guard.ts:140`). (B,C) Static fixtures add the effort-override and below-pin-cap cases. (B)
6. Judge skill pinned Opus/high with the 2026-09-28 basis.
- Other generated slots are checked statically. Running all ten live adds nothing new. (B)
- `check-slot-scratch-run.ts:22-24` hardcodes Opus medium and slot 1 and must take the pin and slot as parameters. (C)

## Q2 Which permission path?
- Trials run under `--permission-mode auto --permission-prompts none`, the client path. Denials fail the item loudly and are not counted as quality failures. (B,C)
- Every positive probe case runs under auto. (B) Cases 1 and 3 also run under bypass as the diagnostic comparison. (A,C) Bypass never replaces auto.
- The actual client launcher and start mode are not verified yet. If clients start in another mode, the positive cases repeat there. (B)
- Record launcher, version, identity reference, mode and settings in every receipt. (B)

## Q3 Fallback and unclear model evidence
- No fallback mechanism to build. The exact compare catches a recorded fallback. (A,B,C)
- Any child entry naming a non-pinned model fails the run. Classifier or parent usage is attributed separately and is not worker drift. (B) `modelUsage` is recorded for D5 only. Under auto a `claude-sonnet-5` key is expected classifier usage. Under bypass it is logged as a signal. (B,C) C withdrew an exact key-set rule.
- If substitution could happen invisibly, the affected handoff is held until it can be observed or disabled. (B)

## Q4 Floor
Raise `HOST_VERSION_FLOOR` (`effort-guard.ts:10`) to 2.1.284 in the same change as the first Sonnet pin, after the probe passes on 2.1.284. Update `effort-guard.test.ts:55`. (A,B,C) A per-model floor is rejected as extra structure for two models. (C)

## Q5 Trial runner
One bun launcher and evidence collector, with a probe mode and a trial manifest (skill, routes, frozen inputs, current and candidate pin, checks). (A,B,C)
- Scratch pool and slots are generated inside the scratch only. (A,B,C)
- Matched Opus and Sonnet runs in random order, fresh sessions, never resumed. (B,C)
- Retries, repairs and failures count toward cost per accepted result. Judge cost is recorded separately. (B)
- Judge inputs anonymize producer labels and wrapper paths only. Artifact contents and task-relevant file names stay unchanged. (B,C)
- The runner deletes only scratch folders it created. It does not copy the precedent's deletion of any supplied path (`run-effort-guard-live.ts:119`). (B)
- The timeout must exceed the longest item. `-p` stops waiting on background forks after 10 minutes idle. (C)

## Pitfalls
- A pass on 2.1.284 says nothing about later hosts. Effort evidence keeps checking every run. (A,C)
- The probe bills the operator's Claude account: about 8 short runs. (A)
- Never run hooks against the framework checkout (LESSONS 2026-09-12, 2026-09-26). (A,B,C)

## Rebuttals
- B (runtime-proof-rebuttal-B.md): F1-F5 applied.
- C (runtime-proof-rebuttal-C.md): withdrew the exact `modelUsage` key-set rule.
