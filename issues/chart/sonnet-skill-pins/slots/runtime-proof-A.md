# Runtime proof, view A

Read 2026-09-29, main at 174c0480b.

## Live surface
- Effort evidence already reads the fork transcript and requires every assistant message's model, effort and host version to match the pin (`.claude/hooks/*/effort-evidence.ts:184`, `:197-210`). A Sonnet pin needs no new observer, only an expected model that comes from the oracle (D1).
- Floor: `HOST_VERSION_FLOOR = '2.1.280'` (`.claude/hooks/infrastructure/effort-guard.ts:10`). Installed host 2.1.284.
- Precedent runner: `run-effort-guard-live.ts:3-5`, `:154` copies `.claude/` into a scratch consumer, runs `claude -p --output-format json ... --dangerously-skip-permissions`, keeps the session_id, then runs `effort-evidence-reconcile.ts` on the scratch (`:241-243`).
- Consumer settings carry an `autoMode` allow block (`.claude/settings.json:40`). Clients run interactive sessions in auto mode. The skills doc says auto mode ignores a model it does not support (read 2026-09-28).

## Q1 What must the pre-handoff probe run?
- O1 One scratch consumer, three headless dispatches, each reconciled by effort-evidence: a forked skill pinned Sonnet/medium, a Sonnet/medium worker through a generated slot 6, and the judge fork pinned Opus/high. Add one Sonnet/high slot 11 dispatch. Recommended. It covers every new path a leaf will depend on, at 4 short runs.
- O2 Forked skill only. Cheaper, but leaves the slot path and judge unproven, and those are the paths D4 and P1 rely on.

## Q2 Which permission path?
- O1 Run the probe twice for the forked skill: once with `--dangerously-skip-permissions` (the trial runner's path) and once with `--permission-mode auto` (the client path). Recommended. The auto-mode model rule is the only documented way the pin can be silently dropped.
- O2 Skip-permissions only. Proves the trial runner, not what clients get.

## Q3 Floor
- O1 Raise `HOST_VERSION_FLOOR` to 2.1.284 in the leaf that adds the first Sonnet pin, only if the probe on 2.1.284 passes. Recommended. 2.1.284 is the only version known to resolve Sonnet 5.5 (blog), and no lower version will be tested.
- O2 Keep 2.1.280. An older host could run a Sonnet pin on an unknown model, and effort-evidence would then block it as a mismatch at run time, not at dispatch.

## Q4 Refusal fallback to Sonnet 5
- Effort evidence compares every message's model, so a fallback turn recorded as Sonnet 5 already fails as `model-mismatch`. Unknown: whether the transcript records the fallback model. Recommend the trial runner treat any non-pinned model in `claude -p` JSON `modelUsage` or the transcript as a failed run, never a pass. No probe can force a refusal safely, so the limit is stated, not tested.

## Trial runner shape (for the leaves, not the probe)
- One bun script per chart leaf family, built on the precedent: scratch consumer, frozen inputs, one `claude -p` per model pin per route, receipts with output path, `modelUsage`, cost, duration and session_id, effort-evidence reconcile, then the blind judge dispatch with shuffled outputs. Separate launcher processes for parallel runs (LESSONS 2026-09-26).

## Pitfalls
- Never run the probe or trials against the framework checkout (LESSONS 2026-09-12). Scratch lives under `.temp/`.
- `claude -p` bills the operator's Claude account. The probe is 5 short runs.
- A pass on 2.1.284 proves nothing about later hosts. Effort evidence keeps checking every run.
