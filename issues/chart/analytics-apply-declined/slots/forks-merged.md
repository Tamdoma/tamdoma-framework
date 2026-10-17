# Analytics apply forks, merged view (A, B, C), 2026-10-16 at 38985e4ad

Sources: [forks-B](forks-B.md), [forks-C](forks-C.md), A's own code read (spot-checked). Tags name the slots whose notes hold the line. Skill paths start at `.claude/skills/arch-create-analytics-config/` unless stated.

## Fork 1: Election home

### Findings
- F1. A forked skill cannot ask the operator. Claude Code removes `AskUserQuestion` from every subagent "even when listed in the tools field" (code.claude.com/docs/en/sub-agents, "Available tools", read 2026-10-16) (A). `subroutines/api/check-credentials.md:224-232` still calls it inside a `context: fork` skill (`SKILL.md:19-20`) (A,B,C). The same latent defect may exist in `dev-cf-domain-purchase` and `dev-cf-workers-setup`, which list the tool (A; not traced, out of this chart).
- F2. Today credentials present means apply is elected with no question (`check-credentials.md:216-220`); the recorded `analytics_apply.decision` is read only when credentials are missing (`:222-224`) (A,B).
- F3. A forked skill can already write a business file its handoff declares: `business-write-gate.ts:320` with `hook-state-tracking.ts:53-75,1094-1096`. Orchestrator writes (no agent id) never qualify (A,B,C).
- F4. The site build reads the public IDs from the business file at development time and halts without them (`dev-build-astro/subroutines/analytics/apply-config.md:132-142`), long before analytics apply runs after deployment bring-up (blueprint `local-business-website.md:135,234-241`) (A,B). Readers of the file: B's inventory table in forks-B.md (16 rows) (B; C lists the same core readers).
- F5. Preflight already writes the per-run branch artifact `analytics-apply-branch.json` that execute and both gates read (`check-credentials.md:254-280`, `verify-analytics-apply.js:77,84`, `verify-gtm-import.js:724,744`) (B,C).

### Options
- O1 (B): the orchestrator asks the operator before each analytics apply and passes the election in the preflight handoff. The election is authority for that run only and lands in the branch artifact. The business file keeps only public IDs, written by info-gathering's existing writer before the build, and loses `analytics_apply.decision`. An explicit decline wins even when credentials exist. Change of mind is a new election and a new preflight. Model-assisted conversation plus deterministic checks; estimate 1-3 minutes of operator time per apply run, model cost unrecorded.
- O2 (C): the orchestrator asks at the deployment-prep checkpoint only when no decision is recorded. The handoff carries the election and IDs, and the preflight fork writes both into the business file through F3's declared-output path, then writes the branch artifact. Recorded file decision wins over the handoff, then credentials elect apply as today. Zero reader changes; a hand-written file keeps working. Same mechanism costs, asked once ever.
- Rejected by all: the fork asks (F1) (A,B,C); widening the business write gate to analytics phases (reopens the closed business-write boundary, and permission does not supply the missing answer) (A,B,C); IDs only in handoffs, never persisted (several later readers need them at different times) (B,C).

### Differences
- D1. Election lifetime: per run in the handoff and branch artifact (B) or stored in the business file (C). B: a stored preference is not authority for a later API run, and three writable election records compete. C: one home every reader already reads, no precedence rule, no repeat question. A agrees with B: a stored "declined" silently keeps declining on every later run, and today credentials silently elect apply (F2); the operator's choice should be explicit per apply run.
- D2. When IDs arrive: info-gathering's writer before the build (B) or the preflight fork after deploy (C). A agrees with B on F4: an ID written at preflight arrives after the build that needed it.
- D3. Asking moment: before the apply phase (B) or at the deployment-prep checkpoint (C). Both are the orchestrator, never the fork.

### Pitfalls
- Decline with valid credentials must not call the API; apply with missing credentials stops before any mutation (B).
- Two runs racing the shared business file (C): removed under O1 because preflight no longer writes it.
- A missing public ID found at apply time: the orchestrator re-enters the existing info-gathering writer; B asks whether that re-entry path exists (B, open question).

## Fork 2: Execute inputs

### Findings
- F6. Route `execute` lists only `apply/execute-api-sequence` and `apply/declined-import` (`SKILL.md:175-177`), while the body's Phase 5 runs `api/resolve-target`, `api/workspace-resolver`, then `execute-api-sequence` (`SKILL.md:361-375`). Route and body disagree (A,B,C).
- F7. `execute-api-sequence.md:8-18` requires `desired_state`, `workspace_path` and `container_path`, all made inside the run; its skip on `api_mode=disabled` (`:56-64`) runs after admission, too late (A,B,C). The validator unions every routed subroutine's required inputs (`validate-handoff-schema.ts:1319-1339`) (A,B,C).
- F8. `api/workspace-resolver.md:8-18` itself requires `container_path` and `api_mode`, also made inside the run (A).
- F9. `gtm-desired-state.json` is already written by the plan route (`subroutines/planning/generate-desired-state.md:130,163`) (C); declined-import rebuilds it from config (`declined-import.md:99`) (B).

### Options
- O1 (B): the execute route names one receiving procedure whose contract lists only values that exist at dispatch (deliverable dir, analytics config, project slug). It loads the branch artifact and `gtm-desired-state.json`, checks every outside input before any API call, then calls resolve-target, workspace-resolver and execute-api-sequence (apply) or declined-import (declined) in order. Internal procedures keep their real required fields. Deterministic contract and checks; under 0.1 minute added, estimate.
- O2 (C): the route lists all four procedures, the produced keys come off execute-api-sequence's required inputs, and desired state is read from the file.
- Rejected by all: placeholder strings or optional internal inputs (B,C); keeping desired state inline (two copies that can disagree) (C,B); separate dispatches per step (B); waiting on new-rules-pilot (conditional, and it does not fix the route) (B,C).

### Agreements
- Desired state is read from the deliverable file; values made during the run are never dispatch inputs; the fix works under today's validator and under thin admission (A,B,C).

### Differences
- D4. One receiving procedure (B) or four listed procedures (C). A agrees with B on F8: listing workspace-resolver re-adds its required `container_path` and `api_mode` to the union, so O2 also has to strip that contract (B's rejected 2c) or it fails the same way.

### Pitfalls
- Stale desired state after a plan rerun: execute compares the branch artifact and the desired-state file in one step and stops named when they disagree (C).
- A rerun after a partial apply resolves the same workspace, never a second (C, `execute-api-sequence.md:449`).
- Decline makes zero API calls; branch selection precedes target resolution (B).
- Open: is the desired state complete before GA4 measurement-ID resolution on greenfield (B), and does resolve-target run for greenfield too (C)? Plan-level, traced by the leaf.

## Fork 3: Gate arg binding

### Findings
- F10. `resolveGateArg` (`.claude/hooks/posttool/skill-completion.ts:1053-1076`) returns `log_path`, `deliverable_dir` and every input placeholder raw; `dist_root` alone has a resolver (A,B,C). The seed's `resolveTemplateValue` was renamed in c76281cc8 (A).
- F11. Nine path placeholders across five `verification-gates.json` files, 38 entries; `project_path` 35 uses and `analytics_config_path` 6 also arrive raw (A,B,C). `dev-build-astro/scripts/verify-analytics-id.js:117` checks existence of the raw value (A), so the bug class is wider than the two reported keys.
- F12. Spawn cwd is the repo root (`skill-completion.ts:1458-1475`), so relative values already work; only the leading-slash repo form breaks (B,C). No inspected gate script relies on the raw form (B).

### Agreements
- Resolve once in the binder with the shared `resolveRepoPathField` (`_shared/libraries/repo-paths/index.ts:178`), never per script; `dist_root` keeps its own resolver; plain values stay unchanged; never guess by a leading slash (A,B,C). Deterministic, no model cost, under 0.1 minute, estimate.

### Differences
- D5. How the binder knows a value is a path: the input's declared type in the receiving procedure's contract, with mis-typed declarations corrected (B), or a fixed list of the nine key names in the binder (C). A agrees with B: a new gate key declared as a path is covered automatically, while a forgotten list entry recreates #181 with the same "file not found" symptom. B notes completion may need that type metadata passed into the binding (plan-level).

### Pitfalls
- Suffixed placeholders such as `${deliverable_dir}/tokens.yaml` resolve before suffixing (B) or after (C); both must be covered by a case.
- Literal project-relative filenames in argv stay untouched (B).
- C asks whether another binder outside `skill-completion.ts` substitutes handoff paths into argv; A found none in this read (open).

## After rebuttals (2026-10-16)
Rebuttals: [B](forks-rebuttal-B.md), [C](forks-rebuttal-C.md).
- D1 resolved (A,B,C): the election is per apply run, carried in that run's handoff and recorded in its branch artifact; the business file loses `analytics_apply.decision`. C's deciding case: the election authorizes changes to an outside account on this run, while everything else in the file is a fact, and today's stored value is read only when credentials are missing (F2).
- D2 resolved (A,B,C): IDs arrive through info-gathering's writer before the build (F4); preflight writes no business file, so F3's declared-output path has no job here.
- D3 resolved (A,B,C): the orchestrator asks before the preflight dispatch of the pending apply run; the exact checkpoint is flexible within that run (B). C: the question belongs at apply time, when the credential situation is known.
- D4 resolved (A,B,C): one receiving procedure. Corrections (B): desired state comes from the earlier plan dispatch and `api_mode` from preflight; the blocking in-run value is workspace-resolver's `container_path`. The procedure loads the branch artifact first and checks only the selected branch's outside inputs before any change: apply loads the planned desired state, decline checks its config and public IDs and rebuilds the import state as today (`declined-import.md:68,87,99`).
- D5 resolved (A,B,C): the binder reads each placeholder's declared type. Condition (C): an undeclared key or a missing type fails the binding, like `GATE_INPUT_UNBOUND`, never raw substitution.
- F12 reworded (B): repo cwd does not repair `/.spec` values; inspected scripts accept filesystem paths and none requires the raw spelling; some resolve relative to `project_path` (`dev-build-astro/scripts/verify-csp-freshness.ts:185`).
