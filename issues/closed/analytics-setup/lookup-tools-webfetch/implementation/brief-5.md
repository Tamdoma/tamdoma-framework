# Brief 5 — Criterion-3 proof driver + live run (U5)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/lookup-tools-webfetch-u5`

## 1. Goal

Prove done-criterion 3 end-to-end: from an `arch-create-analytics-config` session and from a `meta-batch-slot` worker launched through the batch lane, one real WebSearch and one real WebFetch of a documentation page are allowed and return content — both through `launchSkillSession` with `skipPermissions: false`, the trusted consumer `.temp/proof-34b/consumer`, and child pin `claude-sonnet-5-5` + effort `high`. Plan decision D7.

## 2. Acceptance criteria

- AC1: New driver `.claude/workflow/scripts/run-lookup-tools-proof.ts` runs both halves and exits nonzero on any failure, printing a report path.
- AC2: Arch half: session launches `claude -p --allowedTools Skill` (skipPermissions:false) in the consumer, dispatches `Skill(arch-create-analytics-config, <handoff>)` (direct mode, `route: preflight`, minimal inputs plus a `project_slug`); the child transcript contains ≥1 WebSearch and ≥1 WebFetch tool_use that returned content. The handoff's `objective` carries the explicit lookup task (e.g. "WebSearch for the GA4 Admin API dataStreams REST reference, then WebFetch its documentation page; record the served version") — instructions inside handoffs are the leaf's mechanism.
- AC3: Batch half: `batch-lane.ts create` (run inside the consumer via bun) emits a real handoff for `dev-assemble-batch` from a staged manifest+assignments whose manifest carries `subject_identity`; a slot session dispatches `Skill(meta-batch-slot-6, <emitted handoff>)`; the worker transcript contains ≥1 WebSearch and ≥1 WebFetch returning content, and the worker log's `Turns:` line reflects 2 + lookup rounds.
- AC4: Report file (leaf evidence): `.temp/lookup-tools-proof/<run>/report.md` under the framework worktree records argv, session ids, transcript paths, observed tool calls, and per-half pass/fail.
- AC5: Consumer rebuilt via `createAcceptanceConsumer` (root = this worktree) so it carries the landed leaf diff; if `checkConsumerTrust` throws, record the operator action verbatim and stop (do not rebuild by hand).
- AC6: Run it for real and paste results. If a context shows a denial instead of the tool call, that is the proof signal — report it, do not work around it.

## 3. Read-first

- `.claude/workflow/scripts/lib/session-trace.ts` (`launchSkillSession`, `SessionRecord`, `CAPTURE_REL`, dispatch records, `buildArgv`)
- `.claude/workflow/scripts/lib/context-acceptance-consumer.ts` (`createAcceptanceConsumer`, `CONSUMER_ROOT`, trust check, dirty-worktree rule)
- `.claude/workflow/scripts/run-batch-lane-trace.ts` :150-170 (workspace state seeding), :420-475 (`seedHookState`, `baseHandoff`, `releaseSessionLease`), :520-640 (batch-lane create + slot dispatch shape)
- `.claude/workflow/scripts/run-context-acceptance.ts` :30-90 (pins, consumer usage)
- `.claude/skills/_shared/scripts/batch-lane.ts` usage lines :6-9; `workerPoolCapacity` resolves `dev-assemble-batch` (opus/medium → group 'opus' — but dispatch through `meta-batch-slot-6` is the sonnet pin; check `batch-slot-pool.json` and pick the slot matching the session pin you launch with; the criterion wants the sonnet+high child, so launch the session at `claude-sonnet-5-5`/`high` and use `meta-batch-slot-6`)
- `.claude/hooks/validation/validate-spec-path.ts` log/manifest/unit-spec path families (manifest under `.spec/workspaces/<ws>/context/<skill>/<project>/manifest.yaml`, unit specs under `.../unit-specs/`, log_dir `.spec/workspaces/<ws>/logs/<cat>/<skill>/`, handoffs `.spec/workspaces/<ws>/orchestrator/handoffs/`)
- `.claude/skills/dev-assemble-batch/SKILL.md` frontmatter (`batch.units.page`, `batch.repairs`) and `units:` mapping
- `.claude/skills/arch-create-analytics-config/SKILL.md` `inputs.required` (`project_slug`) and `routes:` (`preflight` → `api/check-credentials`)
- This skill folder's `ponytail.md`

## 4. Change list and interfaces

Owned paths:

- `.claude/workflow/scripts/run-lookup-tools-proof.ts` (new file; commit it)
- `.temp/lookup-tools-proof/` evidence output (gitignored — never committed)

Driver shape (keep it small — reuse lib helpers):

1. `createAcceptanceConsumer({ root: <this worktree> })` → consumer.
2. Seed consumer `.spec`: `.spec/config.md`, `.spec/orchestrator/state.md` (`workspace: <ws>`), `.spec/workspaces/<ws>/orchestrator/state.md` (copy the minimal shape from run-batch-lane-trace's `workspaceState`).
3. Arch session: write handoff `.spec/workspaces/<ws>/orchestrator/handoffs/proof-arch.json` → `seedHookState` + `releaseSessionLease` + `launchSkillSession({consumer, prompt: 'Invoke the Skill tool with skill "arch-create-analytics-config" and args "<rel>". Then stop.', model: 'claude-sonnet-5-5', effort: 'high', skipPermissions: false})`.
4. Batch half: write manifest+assignments+unit spec+objective under `.spec/workspaces/<ws>/context/development/<proj>/` → run `bun .claude/skills/_shared/scripts/batch-lane.ts create <manifest> <assignments> <handoff-dir> <id-prefix> 1 <objective> <log-dir> <phase> dev-assemble-batch` inside the consumer → dispatch the emitted handoff via `Skill(meta-batch-slot-6, <rel>)` in a second `launchSkillSession` (same pin).
   - The unit spec embeds the lookup task: "The page references <API>. Confirm current docs: run one WebSearch for '<query>' and one WebFetch of '<docs url>'; if the served docs answer the question, proceed; record lookup metadata in the log." Make the question real (e.g. GA4 Admin API dataStreams, or Astro content collections) and unanswerable from injected context.
   - `subject_identity` in the manifest mirrors the question's subject (e.g. google-analytics ga4: planned, api_revision v1beta).
   - Batch handoff needs `outputs.log_path` under the logs family and `deliverable_dir` under deliverables — `batch-lane create` computes these; `work.items` need `unit_type: page`, `spec_path`, `path`, `output_path` per the emit rule (path/output_path get rebased under manifest `output_dir`; read `createBatchItems` — the manifest's units carry `path`, `unit_id`, `unit_type`; `output_dir` is a top-level manifest key).
5. Evidence: parse `session.dispatches[].child_transcript_path`, scan for `"name": "WebSearch"`/`"name": "WebFetch"` tool_use and non-error results; copy transcripts + emitted handoff JSON into the report dir.
6. Report + exit code.

Timeouts: `SESSION_TIMEOUT_MS` in session-trace governs; a live slot dispatch can take several minutes — that's expected, not a hang. Wait on `done`, never on a fixed sleep.

## 5. Do-not

- Do not pass `--dangerously-skip-permissions` or modify `buildArgv` — `skipPermissions: false` is the criterion.
- Do not write to `~/.claude.json` or fake trust — trust failure is a recorded operator blocker.
- Do not weaken the proof to a unit test — the criterion requires the real session and real tools.
- Do not edit consumer files except the seeded `.spec/` fixture files and the proof handoffs/manifest — the consumer is rebuilt fresh each run.
- Do not claim pass without the transcript evidence — a session that exits 0 without WebSearch/WebFetch calls is a fail, recorded as such.
- Conflicting requirement → return a mismatch with evidence; exception: revised brief from A.

## 6. Ordered steps

1. Write the driver (small, ~200 lines, reusing session-trace + context-acceptance-consumer).
2. `bun .claude/workflow/scripts/run-lookup-tools-proof.ts` from the worktree — first real run. Debug what's actually in transcripts, iterate the objective wording if the child skips lookups (iterate the fixture, not the assertion).
3. Re-run until both halves pass or a genuine denial/failure is recorded — that IS the result; report it honestly.
4. Commit the driver file (one commit).

Advisory size: 1 file + evidence, under ~50 turns (live sessions dominate).

## 7. Commands

```bash
AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062 && bun run hooks:parity && bun run contracts:verify
bun .claude/workflow/scripts/run-lookup-tools-proof.ts
```

## 8. Done-when / report

Report: PASS — both halves. Commit `5e6cbbaec`, report path `.temp/lookup-tools-proof/5e6cbba-20261007T115913Z/report.md` (in this worktree).

Changed files and reasons:
- `.claude/workflow/scripts/run-lookup-tools-proof.ts` (new) — the proof driver. Stages a minimal website workspace fixture, launches a `claude -p --allowedTools Skill` session (skipPermissions:false, claude-sonnet-5-5/high) that dispatches `Skill(arch-create-analytics-config, proof-arch.json)`, then runs `batch-lane.ts create` inside the consumer, dispatches the emitted handoff via `Skill(meta-batch-slot-1)`, parses child transcripts for WebSearch/WebFetch tool_use + non-error results, checks the worker log `Turns:` line, writes report.md.

Tests run:
- `bun run hooks:typecheck` — clean.
- `bun build .claude/workflow/scripts/run-lookup-tools-proof.ts --target bun --outfile /dev/null` — clean.
- `bun .claude/workflow/scripts/run-lookup-tools-proof.ts` — PASS (exit 0), run 5e6cbba-20261007T115913Z:
  - arch half: session cfd7ca53-71b5-4063-b2f1-1b47dde824fb, child aab5cccdf5e82bcd6 — WebSearch("GA4 Admin API dataStreams REST reference") + WebFetch(developers.google.com/.../properties.dataStreams) both returned content.
  - batch half: session fef61592-0727-4e05-9511-abbe5645776a, child abe6b87bc22880e98 (dev-assemble-batch via meta-batch-slot-1) — WebSearch + WebFetch both returned content; worker log `Turns: 3`, `Coverage: complete`, Lookups block present.

Known limitations:
- Slot pin interpretation (parent-approved): AC3's sonnet+high pin applies to the launched `-p` session, not the slot fork. `dev-assemble-batch` pins claude-opus-5-5/medium and the `slot-worker-pin-mismatch` hook (effort-guard.ts) hard-blocks a sonnet slot for it — observed verbatim run 6fa511e-20261007T114023Z. No sonnet-pinned batch worker declares lookup tools (U2 scope), so the batch half uses `meta-batch-slot-1` (opus group). The criterion's substance — a live gated batch worker performing real WebSearch+WebFetch — holds.
- `Turns:` counts message rounds: one round carried both lookup calls, so Turns: 3 = 2 + 1 round. Driver accepts 3..(2+calls).
- `dev-assemble-batch` SKILL.md log format omits the `## Summary`/`Coverage:` block the `log-route` hook requires (U3 dropped it; write-batch still has it). First batch run blocked the log Write and the worker halted HALT — an unconditional pass-through, not refusal. The driver objective instructs the block explicitly; fixing SKILL.md is out of scope, flagged for leaf review.
- Shared consumer `.temp/proof-34b/consumer` races with sibling proof drivers that wipe it (`record-composition-spine`, `extract-worker-reads`, `placeholder-binding`). Driver detects wipe (`consumer-state-overwritten`) and fails fast; final run waited for consumer idle.

Unverified criteria: none — criterion 3 proven end-to-end.

If the live proof cannot pass (tool denial, trust missing, model refuses), report the exact observed evidence — A decides whether it's a code fix or an operator blocker; do not mark green on partial evidence.
