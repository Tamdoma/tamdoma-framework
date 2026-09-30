# Admission round, slot B

This round settles how #106 admits an update while a workspace waits for the user. The current code proves a model-initiated Skill call is blocked. It does not prove that today's typed slash command is blocked. Keep the snapshot runner outside the spec tree and keep this chart scoped to #106.

### 1 · Should the update have a narrow gate exemption, temporarily park the workspace, or require no change?

The report prefers literal park and restore (`INTAKE.md:39-45`). My recommendation differs because the current updater needs no workspace permission, and parking changes the context used by other permissions.

The inspected paths are:

| Invocation | Reaches user-phase-gate? | Evidence |
| --- | --- | --- |
| Typed `/admin-factory-update --check` | Direct expansion bypasses PreToolUse Skill under current Claude Code documentation. A later model Skill call would still cross the gate. Installed-version behavior needs a live probe. | [Claude Code hooks reference, UserPromptExpansion](https://code.claude.com/docs/en/hooks#userpromptexpansion). Project settings register UserPromptSubmit at `.claude/settings.json:47-56` and PreToolUse Skill at `:80-87`, with no UserPromptExpansion registration. |
| Model calls `Skill` with `skill: admin-factory-update` | Yes. The known-skill path normalizes the invocation and runs enforcement. User actor blocks regardless of identity. `lane: script` does not exempt it. | `.claude/hooks/pretool/pretool-skill.ts:383-410`, `:323-330`; `.claude/hooks/infrastructure/enforcement/rules/user-phase-gate.ts:23-48`; `.claude/skills/admin-factory-update/SKILL.md:6-9`. Positional arguments bypass handoff-schema only (`.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts:36-39`). |
| Bash executes the fetchmerge shim | No Skill call inside the shim. It directly spawns Bun running the snapshot updater. Loading a legacy skill through the Skill tool first would still hit the gate. | `.claude/skills/admin-fetchmerge/scripts/run-root-artifact-merge.ts:7-10`. Current update instructions prohibit another update-skill step (`.claude/skills/admin-factory-update/SKILL.md:14`). |
| Bash executes `bun run framework:update --check` from project root | No user-actor admission rule for this command. Bash still runs ordinary enforcement and spec-mutation/scaffolding checks. | `.claude/settings.json:100-107`; `.claude/hooks/pretool/pretool-bash-astro-init.ts:145-170`; `.claude/hooks/validation/classify-spec-bash-mutation.ts:1035-1044`. The user gate applies only to Skill (`user-phase-gate.ts:23-25`). |

UserPromptSubmit dispatches control tokens, checkpoint actions, completion notices and resume handling, then allows an ordinary prompt. It does not run a general phase-actor admission gate (`.claude/hooks/userprompt/userprompt-controls.ts:288-296,308-322`). Other actor checks protect business Write/Edit (`.claude/settings.json:60-74`; `.claude/hooks/index.ts:147`; `.claude/hooks/validation/validate-orchestrator-work.ts:120-127`) and exclude user/system phases from completion commit positioning (`.claude/settings.json:122-126`; `.claude/hooks/posttool/skill-completion.ts:438-451`). Those are not an additional Bash update gate. Bash rules also cover browser paths, canonical integration writes and variant-worker tool restrictions, not a general user-phase prohibition (`.claude/hooks/infrastructure/enforcement/rules/browser-path-policy.ts:12-25`; `integration-write-non-canonical.ts:232-243`; `variant-builder-no-browser.ts:54-69`). This finding assumes a normal operator session, not a restricted variant worker.

Research: operator + better-than-training · named intake, current hook/skill code and Anthropic's hooks reference, read 2026-09-30 · invocation paths differ; the runner's spec lock remains binding (`issues/closed/framework-update-snapshot/snapshot-updater/design.md:9`; `issues/closed/update-ownership/file-ownership/design.md:17-20`) · this favors changing the admission rule rather than workspace state.

- **1a (recommended)** Exempt only the canonical `admin-factory-update` identity from the user-actor block in this rule. Keep invalid-selection handling before the exemption and keep every other enforcement rule. Selection and phase stay unchanged throughout the update. This resolves the definite Skill-tool failure without a restoration lifecycle. It replaces the report's literal parking preference with the same preserved-state outcome and requires that explicit operator choice.
- **1b** Park and restore through orchestration outside the snapshot runner. Preserve the exact prior selection and workspace phase. Cost: identify who parks before Skill admission and who restores after the actual Bun process ends, including interruption, crashes and concurrent workspace changes. Ordinary PostToolUse Skill is insufficient evidence that the subsequently instructed Bash updater finished. This needs a further lifecycle decision before a leaf is ready.
- **1c** Make no change if the live typed probe succeeds and the operator explicitly accepts typed/direct execution as the supported route. Cost: model-initiated update Skill calls remain blocked. “The runner never touches spec” alone cannot justify this choice because the block happens before it runs.

Pitfalls: Do not exempt every script-lane or admin skill. Do not bypass the whole pretool adapter. Parking changes the shared root selection used by workspace resolution (`.claude/hooks/infrastructure/paths.ts:159-184`) and can disable protections beyond this update. The historical nested-call explanation in `INTAKE.md:51` remains an inference, not a captured runtime trace.

### 2 · Should we first measure the actual typed command on a disposable Stopsol copy?

The cheapest sufficient probe is one interactive typed command with the real consumer state and installed Claude Code. A direct Bun run or synthetic hook input cannot prove how typed slash dispatch works.

Research: operator + better-than-training · `INTAKE.md:21,33-45,51`, `.claude/skills/admin-factory-update/SKILL.md:26`, [Anthropic's hook lifecycle](https://code.claude.com/docs/en/hooks#hook-lifecycle), read 2026-09-30 · `--check` fetches but does not apply updates · use a throwaway checkout and trace the actual invocation. This proposal has not been run.

- **2a (recommended)** Time-box to about 5-10 minutes. Copy `/home/ivan/Work/personal/Stopsol` into a disposable directory with independent Git metadata, its actual framework files, effective project hook settings, and ignored/untracked spec runtime state. A plain clone is insufficient for that state. Ensure `website` resolves to `info-gathering`, index 1, user actor. Record framework SHA, Claude Code version, selected state and effective hook sources. Use the operator's existing Claude login and Git read identity, without copying credentials or changing global settings. In a fresh interactive session, literally type `/admin-factory-update --check`. Capture runtime debug/transcript evidence of expansion, every Skill call, Bash command, hook decision and updater result. If built-in tracing omits an event, add a pass-through event recorder only in the disposable copy. Record recorder changes and remove the sandbox afterward.
- **2b** Choose the admission policy now from the proven code path, leaving the typed-runtime result unresolved until operation proof before handoff. This saves immediate probe time but does not establish that the current release reproduces the reported typed failure.

The result is decisive only when the trace shows either the exact `user-phase-gate` denial and triggering Skill identity, or the exact updater Bash command reaching its real `--check` result without that denial. Auth, network, lease, checkpoint or updater refusal is recorded separately and is not proof of a user-phase block. Capture root selection, workspace phase/index and state-file bytes before and after, plus source-copy isolation. Hooks may write their own lease/session metadata, so do not treat every spec timestamp change as phase advancement. If the first run blocks, repeat the same probe after the chosen repair.

Pitfalls: Do not run this against the original Stopsol repository. `--check` still fetches. Do not substitute `claude -p` for a typed interactive slash without proving equivalent dispatch. A clean synthetic fixture can test a gate rule but cannot reproduce consumer-specific settings. The operator owns the interactive session and existing login prerequisite.

### 3 · Should #109 join this chart through one shared permission mechanism?

#109 requires agents to be denied business-data writes by default in every phase and granted access only by explicit operator instruction during info-gathering (`issues/seeds/109-operator-authorized-business-data-writes.md:27-28`). That is broader than today's rule, which allows non-user or unavailable actor resolution (`.claude/hooks/validation/validate-orchestrator-work.ts:124-125`). A shared parking workaround would not establish the requested default-deny policy.

Research: operator + better-than-training · #106 scope at `issues/chart/update-phase-gate/INTAKE.md:3-4`, supplied split carry “1a”, #109 requirement at `issues/seeds/109-operator-authorized-business-data-writes.md:28`, and current business validator, read 2026-09-30 · the two reports share a workaround but require different permissions · keep the independently deliverable outcomes separate.

- **3a (recommended)** Keep #109 separate and unimported here. #106 gets an update-specific admission decision. #109 gets its own default-deny and explicit authorization decisions. Cost: a separate chart round, and no business-write relief from this update fix.
- **3b** Explicitly reopen the #106-only split and import #109 to design one shared grant or parking mechanism. Cost: define grant authority, operation/path scope, lifetime, cleanup, concurrency and default denial in all phases. A generic “parked means permitted” state is insufficient. This expands delivery and delays the smaller update repair.

Pitfalls: A Skill exemption grants no business Write/Edit authority. Conversely, global parking during an update must not be presented as safe authorization for unrelated business edits. Shared code should follow settled permission contracts, not force them into one contract.

### 4 · Are these the required completion checks?

Research: better-than-training · existing fixture owner `.claude/hooks/tests/user-phase-gate.test.ts:85-98,145-155,181-218`, hook registrations above and updater fixture command at `package.json:65`, read 2026-09-30 · several existing tests infer what the gate would do from actor resolution rather than invoking the rule · test the real admission result for the new exception.

- **4a (recommended)** Require the following outcome checks for 1a, using the current temporary-project harness and only the relevant suites.
- **4b** If choosing 1b, require the same update/protection outcomes plus restoration on success, refusal, error and interruption, safe concurrent-selection handling and recovery after process death. The owning orchestration mechanism must be settled first. A happy-path restoration test is insufficient.

| Required outcome for 1a | Cheapest proof |
| --- | --- |
| Update Skill admission no longer emits user-phase-gate at info-gathering. | Invoke the actual exported rule and enforcement pipeline with a normalized update Skill invocation in the existing workspace fixture. Observe the decision, not source-string matching. |
| Other Skill calls remain blocked. | Same fixture, ordinary framework Skill and another script skill, assert user-phase-gate remains. |
| Invalid selection still blocks, and other independent blocks remain effective. | Broken-extension fixture against the update rule/pipeline; one existing applicable checkpoint-stopped fixture with the update identity. The latter remains a legitimate independent refusal (`checkpoint-gate.ts:60-65`). |
| Business writes still fail during user phase. | Existing validator fixture for Write and an Edit case through the registered adapter. #109's all-phase default-deny change is outside this leaf. |
| Typed invocation reaches the updater without this gate, and state stays selected at the same phase. | The disposable interactive probe in question 2, comparing selection/phase/index and state bytes. Preserve any baseline hook-only state changes in the evidence. |
| Direct Bash and shim remain free of a user-phase admission block. | Feed their actual commands through the Bash adapter in the user-phase temporary fixture; no live network required for adapter admission. |
| Snapshot runner keeps its spec boundary and ordinary updater behavior. | No runner change for 1a. Run `bun run test:factory-update`; retain existing protected-spec fixture outcomes. Run `bun test .claude/hooks/tests/user-phase-gate.test.ts .claude/hooks/tests/rule-pipeline-order.test.ts` after adding the behavioral cases. |

Pitfalls: A gate unit test proves the exception, not slash dispatch. A `--check` runtime probe proves admission and preview only, not apply or overwrite. No successful update is promised while an independent stop remains active.

Reply `1a 2a 3a 4a`, or give numbered free-text answers.

## Challenge check

The strongest objection to 1a is the operator's explicit preference for parking. That preference must be changed by an answer, not silently interpreted away. The strongest objection to 1c is the definite model Skill block. The probe may clear the typed-command allegation while leaving that block intact. No peer Findings or other slot output was read. No live probe was run. The recommendation is a narrow admission exception with unchanged workspace state, a proposed real typed-command measurement, and a separate #109 chart.
