# Plan: execute-entry

Slot A synthesis, `debate: no`, planned directly from `brief.md` + `design.md` against the live checkout (d8815709c).

## Decisions

- **D1 — One receiving procedure: `apply/execute-run`.** New subroutine
  `.claude/skills/arch-create-analytics-config/subroutines/apply/execute-run.md`.
  The `execute` route lists exactly `[apply/execute-run]`. Its declared
  `inputs.required` are only dispatch-time values: `deliverable_dir`
  (`type: path`, matching the sibling-leaf direction in issue
  gate-path-binding), `analytics_config_path` (`type: path`),
  `project_slug` (`type: string`), `mode` (`type: string`, enum-ish
  `plan|apply`). It declares `offer_slug` optional for parity only. The
  internal procedures (`api/resolve-target`, `api/workspace-resolver`,
  `apply/execute-api-sequence`, `apply/declined-import`) keep their real
  required fields; values made inside the run are passed in-session, never
  dispatched. (Answers "receiving procedure's name and place".)

- **D2 — `deliverable_dir` and `project_slug` stay orchestrator-dispatch
  values.** The blueprint `inputs:` keep `{mode: apply,
  analytics_config_path}` unchanged. The "Context to pass" prose of the
  three website blueprints already says "`deliverable_dir` from Phase 4e";
  the orchestrator copies `outputs.deliverable_dir` into
  `inputs.deliverable_dir` and the project binding fills `project_slug`
  (`PROJECT_BOUND_KEYS` in `handoff-resolver.ts:104`). Adding them to the
  blueprint `inputs:` would make `handoff-resolver` require the orchestrator
  to substitute a phase-declared template, which it does not do. (Answers
  "how the deliverable directory reaches it".)

- **D3 — Apply check compares `measurement_id`; error name
  `DESIRED_STATE_MISMATCH`.** `apply/execute-run` loads
  `{deliverable_dir}/gtm-desired-state.json` (written by the plan phase's
  `write-deliverables` Step 3) and, on `decision == "apply-elected"`, its
  first check — before any credential, token or API step — is
  `desired_state.measurement_id ===
  branch.existing_targets.ga4_measurement_id`. Unequal values (including a
  null/empty artifact side) halt `HALT: DESIRED_STATE_MISMATCH:
  {deliverable_dir}/gtm-desired-state.json measurement_id
  {desired_state.measurement_id} != analytics-apply-branch.json
  existing_targets.ga4_measurement_id {artifact value}`. The GTM container
  side needs no compare: `resolve-target` derives `container_path` from the
  artifact's `gtm_container_public_id` by lookup, and the desired state only
  carries the container public id under
  `_metadata.import_requirements`, which is emitted only on the declined
  branch — comparing it would be empty-vs-empty on the apply branch.
  `measurement_id` is the one field both sides carry on the apply branch,
  and a wrong it is the exact same-plan violation the check exists for.
  (Answers "which fields and the mismatch error's name".)

- **D4 — `workspace-resolver.api_mode` comes from the branch artifact.**
  `api_mode = branch.api_mode`; `mode` is the dispatch input. On the apply
  branch the artifact records `api_mode: enabled` (preflight halts
  `MISSING_CREDENTIALS` otherwise). `execute-run` also passes
  `existing_targets` into `api/resolve-target`'s public-ID inputs.
  `target_mode`: pass `branch.target_mode` while `api/resolve-target` still
  declares it. Sister leaf `preflight-inputs` retires the field and its
  criterion 6 then refuses any procedure still naming it — whichever leaf
  merges second drops `target_mode` from the call. Neither leaf needs the
  other's result, per the design note. (Answers "where api_mode comes
  from".)

- **D5 — Unknown branch decisions halt `BRANCH_DECISION_UNSUPPORTED`.**
  `decision` other than `apply-elected` or `declined` (incl.
  `offer-import`, which only the landing route produces) halts
  `HALT: BRANCH_DECISION_UNSUPPORTED: analytics-apply-branch.json decision
  {value}`. (Answers "other decision".)

- **D6 — Live seeds.** Criterion 2 seeds
  `test/fixtures/declined-import/clarity-disabled/` (a complete
  branch-artifact + analytics-config pair whose `existing_targets` carry
  real-shape public IDs; goals are `form_submission` so the in-session
  goal-to-gtm rebuild is exercised). Criterion 3 seeds a modified
  `apply-elected` artifact (built in-test from the
  `gtm-import/apply-elected-gtm-pass` fixture shape plus
  `existing_targets`) and a `gtm-desired-state.json` whose
  `measurement_id` differs from `existing_targets.ga4_measurement_id`.
  (Answers "which fixtures".)

- **D7 — Live-run machinery: replay-consumer pattern, direct handoffs.**
  New `.claude/workflow/scripts/run-execute-branch-live.ts` builds one
  `createReplayConsumer` per case under
  `$TMPDIR/execute-branch-live/<HEAD>/<case>/consumer`, seeds a
  minimal one-phase blueprint (`phases: [analytics-apply-execute, route:
  execute, inputs: {mode: apply, analytics_config_path: <seeded file>}]`)
  plus `.spec/config.md`, `.spec/orchestrator/state.md`,
  `git-config.yaml`, `.spec/shared/business/` (precedent:
  `run-gate-receipts-live.ts` seed functions), writes the handoff at
  `/.spec/orchestrator/handoffs/analytics-apply-execute.json` with
  `mode: 'direct'`, `route: 'execute'`, and launches
  `launchSkillSession({prompt: skillPrompt('arch-create-analytics-config',
  handoffPath), skipPermissions: false, env: {GOOGLE_OAUTH_*: <per case>}})`.
  `mode: 'direct'` + `route: 'execute'` exercises the same route
  resolution and manifest union without needing the phase sequence the
  criterion does not name; the seeded blueprint phase exists to keep the
  seeded state honest. Every case sets `GOOGLE_OAUTH_CLIENT_ID`,
  `GOOGLE_OAUTH_CLIENT_SECRET`, `GOOGLE_OAUTH_REFRESH_TOKEN` explicitly
  (placeholders) in `launch.env`, which `runSession` merges over
  `process.env` after `createReplayConsumer` strips the API-key vars — no
  real credential reaches the session. Plain code judges: criterion 2 by
  the real `verify-analytics-apply.js --deliverable-dir` exit 0 plus
  `gtm-container-import.json` presence; criterion 3 by
  `DESIRED_STATE_MISMATCH` present in the child transcript; both by
  scanning `dispatch.child_transcript_path` for tool-call inputs matching
  `/https?:\/\/[a-z0-9.-]*googleapis\.com/` (none) and for
  `AskUserQuestion` (none). Evidence (child transcripts + produced
  deliverable files + a `receipt.json` per case naming argv, session_id,
  seeded files, judged results) is written under
  `.claude/workflow/scripts/fixtures/execute-branch/` so the proof is
  preserved in-tree (gate-run-receipts precedent).

- **D8 — `outputs.json` is written by `apply/execute-run` on the apply
  branch.** Route `execute` no longer reaches `output/write-deliverables`
  (Phase 6) and the `analytics-apply-output` gate requires
  `outputs.json` with a published version on `apply-elected`. The
  procedure writes it from `kit/templates/outputs.json.j2` after
  `execute-api-sequence` returns `created_resources` +
  `published_version`. Rerun behavior is unchanged: `resolve-target`'s
  `ALREADY_CONFIGURED` guard plus create-or-skip idempotency keep a
  partial-apply rerun resuming against the same workspace.

- **D9 — SKILL.md edits.** `routes.execute: [apply/execute-run]`;
  `context_loading.targets.subroutines` gains
  `apply/execute-run: {libraries: [libraries/goal-event-mapping.md]}`
  (the decline arm runs `declined-import`, which rebuilds via
  `_shared/mapping/goal-to-gtm`); the catalog gains a row for
  `apply/execute-run` and Phase 5 text is rewritten to name the receiving
  procedure. `declined-import`'s catalog row and `When to Use` are
  reworded to "called by `apply/execute-run` on the declined branch" —
  it is no longer a route entry but stays a callable step.

- **D10 — Test changes.** `.claude/hooks/tests/analytics-config-contracts.test.ts`
  gains the criterion-1 handoff validation case and its route assertions
  flip: `executeEntries` must equal `['apply/execute-run']` and
  `FORBIDDEN_EXECUTE_TARGETS` keeps `api/resolve-target`,
  `api/fetch-docs`, `output/write-deliverables` out of the *route*
  (`apply/declined-import` moves from the must-include list to the
  must-not-resolve list, since `execute-run` calls it internally).
  `.claude/hooks/tests/context-loading-coverage.md` regenerates via
  `bun .claude/hooks/tests/scan-context-loading.ts` (asserted by
  `hooks:verify-libraries --check`).

## Read-first paths

- `.claude/skills/arch-create-analytics-config/SKILL.md` — routes map,
  context_loading, catalog, Phase 5
- `.claude/skills/arch-create-analytics-config/subroutines/apply/declined-import.md` — decline arm contract (unchanged)
- `.claude/skills/arch-create-analytics-config/subroutines/apply/execute-api-sequence.md` — apply arm call contract
- `.claude/skills/arch-create-analytics-config/subroutines/api/resolve-target.md` — inputs/outputs (merge-order note on `target_mode`)
- `.claude/skills/arch-create-analytics-config/subroutines/api/workspace-resolver.md` — inputs
- `.claude/skills/arch-create-analytics-config/kit/templates/outputs.json.j2` — outputs.json shape the gate reads
- `.claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js` — the gate, unchanged
- `.claude/hooks/validation/validate-handoff-schema.ts` `resolveEffectiveInputManifest` (:1319) — the union that causes the bug
- `.claude/hooks/tests/analytics-config-contracts.test.ts` — contract test to extend/flip
- `.claude/workflow/scripts/lib/session-trace.ts` — `launchSkillSession`, `skillPrompt` shape, `child_transcript_path`
- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` — `createReplayConsumer` (refuses dirty tree; commits first)
- `.claude/workflow/scripts/run-gate-receipts-live.ts` — seeding + launch precedent
- `.claude/skills/arch-create-analytics-config/test/fixtures/declined-import/clarity-disabled/` — criterion-2 seed
- `.claude/workspaces/website/blueprints/local-business-website.md` (and the `ecommerce`, `national` twins) — `analytics-apply-execute` phase + prose
- `learnings/LESSONS.md` — `bun test` needs `./` prefix on paths

## Needed interfaces

- `apply/execute-run` frontmatter `inputs`: `deliverable_dir (path)`,
  `analytics_config_path (path)`, `project_slug (string)`, `mode (string)`;
  `outputs_written`: `[deliverable_dir]/gtm-container-import.json`,
  `[deliverable_dir]/outputs.json`, `[deliverable_dir]/api-log.md`.
- Handoff shape the validator accepts (criterion 1):
  `inputs.{mode:'apply', analytics_config_path, deliverable_dir,
  project_slug}`, `verified_inputs: [analytics_config_path,
  deliverable_dir]`, `outputs.{log_path, deliverable_dir}` under `/.spec/`,
  `mode:'blueprint'` + `blueprint`/`phase`/`scope:'execute'`.

## File/criterion checklist

### Wave 1 (2 units, disjoint paths)

- **U1 — Receiving procedure + skill wiring.**
  Owns: `.claude/skills/arch-create-analytics-config/SKILL.md`,
  `.claude/skills/arch-create-analytics-config/subroutines/apply/execute-run.md` (new),
  `.claude/skills/arch-create-analytics-config/subroutines/apply/declined-import.md` (reword `When to Use`),
  `.claude/hooks/tests/analytics-config-contracts.test.ts` (route assertion flips only — the criterion-1 test is committed already at planning),
  `.claude/hooks/tests/context-loading-coverage.md` (regenerate).
  Criterion: 1. `bun test ./.claude/hooks/tests/analytics-config-contracts.test.ts` green.

- **U2 — Website blueprint prose.**
  Owns: `.claude/workspaces/website/blueprints/local-business-website.md`,
  `.claude/workspaces/website/blueprints/national-brand-website.md`,
  `.claude/workspaces/website/blueprints/ecommerce-website.md`
  (`analytics-apply-execute` purpose/"What the skill does" sections describe
  executing the recorded branch — decline writes the import, apply runs
  resolve→workspace→sequence; phase `inputs:` unchanged).
  Criterion: none directly (doc accuracy for the same route).

### Wave 2 (1 unit, needs U1 landed)

- **U3 — Live-run proof runner + evidence.**
  Owns: `.claude/workflow/scripts/run-execute-branch-live.ts` (new),
  `.claude/workflow/scripts/fixtures/execute-branch/` (new, receipt files).
  Depends on U1: the consumer archives HEAD, so the new procedure must be
  committed first.
  Criteria: 2, 3. `bun .claude/workflow/scripts/run-execute-branch-live.ts`
  exits 0 with both receipts judged green.

### Merge-order notes (no waves)

- `resolve-target.md` is shared with `preflight-inputs` (greenfield
  retirement). Second merger keeps both changes per the design note.
- `declined-import.md` frontmatter `deliverable_dir` type (`string` →
  `path`) is `declared-type-binding`'s owned line; this leaf adds nothing
  there, and `execute-run` declares `path` from birth.

## Doc line

Affected docs: `.claude/hooks/tests/context-loading-coverage.md`
(regenerated catalog), the three website blueprints (prose accuracy),
`.claude/skills/arch-create-analytics-config/SKILL.md` (route + catalog).
No `learnings/` addition warranted.

## Verification (criterion → observation)

1. **C1 — validator accepts the execute handoff.** New test in
   `analytics-config-contracts.test.ts` builds the handoff from each
   website blueprint's parsed `analytics-apply-execute` phase +
   `deliverable_dir`/`project_slug`, calls `validateHandoffSchema` with an
   injected `resolveEffectivePhases` returning the real parsed phases.
   Boundary: `validate-handoff-schema.ts` itself. Before: rejects naming
   missing `desired_state`/`workspace_path`/`container_path` (union of
   `execute-api-sequence` + `declined-import` required inputs) — this is
   the #180 bug. Command: `bun test
   ./.claude/hooks/tests/analytics-config-contracts.test.ts`. Size:
   seconds. Rerun trigger: any route/manifest change.

2. **C2 — real declined session.** `run-execute-branch-live.ts` declined
   case: seeded `clarity-disabled` pair in a fresh consumer →
   `verify-analytics-apply.js --deliverable-dir` exit 0,
   `gtm-container-import.json` exists, transcript holds no
   `googleapis.com` tool-input URL and no `AskUserQuestion`. Boundary:
   real `claude -p` forked skill execution + the real gate script. Product
   failure caught: the old route could never dispatch this handoff, and a
   decline path that accidentally touched the API would surface a Google
   URL or a missing import file. Command: `bun
   .claude/workflow/scripts/run-execute-branch-live.ts`. Size: minutes
   (one ~minutes-scale `claude -p` session + consumer build).
   Rerun trigger: `subroutines/apply/execute-run.md`,
   `apply/declined-import.md`, `SKILL.md` routes or
   `verify-analytics-apply.js` changes.

3. **C3 — real apply-elected mismatch session.** Same runner, apply
   case: seeded `apply-elected` artifact + disagreeing
   `gtm-desired-state.json`, `GOOGLE_OAUTH_*` placeholders → transcript
   contains `DESIRED_STATE_MISMATCH`, no `googleapis.com` tool-input URL.
   Boundary: same live session; failure caught: an apply run that reached
   `resolve-target` on a stale plan would make a Google call, which the
   URL scan sees. Same command/size/rerun trigger.

4. **Repo check.** `checks.cheap` (`bun run framework:verify:cheap`
   inside `akrogon run-check` via the configured command) — covers
   `skills:scan`, `sections:scan`, `hooks:verify-libraries` coverage
   drift, typecheck, and the contract test files. Size: minutes.

Not covered by design: the apply path past the mismatch check
(resolve-target → workspace-resolver → execute-api-sequence against a
real container) needs Google writes and a live-change grant this chart
does not record — the report names it unproven.

## Credential check

`akrogon status execute-entry` shows no `Missing:` lines and
`env_names: []`; live sessions set all three `GOOGLE_OAUTH_*` to
placeholders via `launch.env`, so no credential blocks any criterion.

## Criterion-test status

- C1 test written at plan.synthesis in
  `analytics-config-contracts.test.ts`, shown red on the base (union
  still demands `desired_state` etc.) — failing output recorded below.
- C2/C3: no existing test or check proves them; the planned proof is the
  new `run-execute-branch-live.ts`, whose machinery
  (`createReplayConsumer`, `launchSkillSession`, trap preload,
  `verify-analytics-apply.js`) all exists at `AKROGON_BASE`. It is
  written in implementation U3 and run then; its red form on the base is
  inherent (the execute-route handoff is refused by pretool validation,
  so the dispatch never starts — recorded if the implementer runs it
  pre-fix, otherwise the committed receipts are the green form).

### C1 red output (base, before fix)

`check c1-execute-handoff: 1` — `bun test
./.claude/hooks/tests/analytics-config-contracts.test.ts` on d8815709c:

```
error: .claude/workspaces/website/blueprints/local-business-website.md execute handoff errors:
["Missing required input: desired_state (GTM payloads from generate-desired-state (variables, triggers, tags, conversions))",
 "Missing required input: workspace_path (GTM workspace path from workspace-resolver)",
 "Missing required input: container_path (GTM container path from container creation)"]
```

Other 4 tests in the file pass. Log:
`implementation/check-c1-execute-handoff-1792251937705-1145692.log`.
