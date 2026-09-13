# Leaf Log: agent-lane-removal

## Summary

The Agent lane is fully removed. Brief-1 deleted the hook files, settings.json matchers, spawn ledger, and engine/normalize Agent branches. Brief-2 rewrote the test surface and flipped the scanner sentence plus 6 SKILL.md carriers. Brief-3 (this unit) finished the non-code surface: `reentry_reference` removed from schema, skill, and docs; the 4 remaining sentence carriers flipped; the stale-scanner note removed; `skill.schema.yaml` lane description updated; all D11 doc prose retargeted to the Skill lane; checksums regenerated.

## Per-file test disposition (verbatim from implementation-report-2.md, plan L5)

### Deleted (8 test files + 7 fixtures, criterion 1)
- `.claude/hooks/tests/agent-lane-scope-tripwires.test.ts` — deleted
- `.claude/hooks/tests/pretool-agent.test.ts` — deleted
- `.claude/hooks/tests/spawn-gate.test.ts` — deleted
- `.claude/hooks/tests/library-injection.test.ts` — deleted
- `.claude/hooks/tests/subagentstart-libraries.test.ts` — deleted
- `.claude/hooks/tests/spawn-authorization-controls.test.ts` — deleted
- `.claude/hooks/tests/validate-mode-source.test.ts` — deleted
- `.claude/hooks/tests/normalize-agent-canonicalization.test.ts` — deleted
- `.claude/hooks/tests/harness/fixtures/pretool-agent-baseline.json` — deleted
- `.claude/hooks/tests/harness/fixtures/pretool-agent-contract-block-no-emit.json` — deleted
- `.claude/hooks/tests/harness/fixtures/pretool-agent-contract-canonical.json` — deleted
- `.claude/hooks/tests/harness/fixtures/pretool-agent-contract-subagent-bypass.json` — deleted
- `.claude/hooks/tests/harness/fixtures/posttool-agent-baseline.json` — deleted
- `.claude/hooks/tests/harness/fixtures/posttool-agent-contract-halt-rearm.json` — deleted
- `.claude/hooks/tests/harness/fixtures/posttool-agent-contract-pending-log.json` — deleted

### Rewritten (per plan D13)
- `declared-output-window.test.ts` — pretool-agent→pretool-skill (`tool_input.skill`/`args` shape), posttool-agent→posttool-skill; dropped `issueIntentGate`/`confirmIntentGate`/`authorizeAdapterDispatch` (Skill lane needs no spawn authorization); "blocked dispatch" case re-pointed to a schema-invalid handoff (missing required `scope` input) since `user_confirmation.proceed:false` does not block Skill dispatch; persistence-failure diagnostic assertion → `[pretool-skill]`; async-launch test now writes the handoff file so `setPendingLogRead` fires.
- `hook-state.test.ts` — dropped the `parallel-tracker` describe (5 tests); rewrote the posttool-agent workspace test as posttool-skill: writes a blueprint-mode handoff JSON, invokes `posttool-skill.ts` with `tool_input:{skill,args}`, asserts workspace hook-state creation + auto-advance to `approval` + untouched root sentinel.
- `hook-syntax.test.ts` — dropped `validate-mode-source.ts`, `pretool-agent.ts`, `posttool-agent.ts` from `CRITICAL_HOOKS` and `ENTRYPOINT_HOOKS`.
- `hook-runtime-overhead.test.ts` — dropped the `pretool-agent` SUBAGENT_ALLOWLIST assertion and the whole `posttool-agent early exit` drain test; drain-helper source assertion now iterates `posttool-skill.ts` only; removed now-unused `spawnSync`/`os` imports.
- `frontmatter-fence-closure.test.ts` — posttool source assertion retargeted to `posttool-skill.ts`: asserts `phaseSnapshot: phaseRead.snapshot` + `phaseStateContent: phaseRead.content` reuse (posttool-skill derives mode from `handoff.mode`, not `normalizeProgressionMode`).
- `phase-actor.test.ts` — dropped the posttool-agent `readEffectivePhaseSnapshot()` count assertion; posttool-skill count kept.
- `rule-pipeline-order.test.ts` — expected rule list minus `library-injection`/`mode-drift`/`haiku-model-guard`/`spawn-gate`; dropped `setSpawnOverride`/`clearSpawnOverride`; `getApplicableRules('Agent')`→`('Skill')`; both invocations `tool:'Agent'`→`'Skill'`; expected notices minus `library-injected`.
- `gates.test.ts` — dropped all `spawn_gate` cases; generic consumed/TTL machinery tests re-pointed to `parallel_override` (the surviving consumed gate); legacy-migration spawn_gate cases dropped, generic `fromLegacyFormat`/`toLegacyFormat` kept on `parallel_override`.
- `handoff.test.ts` — kept unchanged; `.libraries.md` non-match assertion intact (L4 regression guard).
- `write-lane-reachability.test.ts` — sidecar lane test now asserts `.libraries.md` paths are BLOCKED (sidecar lane deleted in `validate-spec-path.ts`); dropped `pretool-agent` from the malformed-stdin script list and from the resolution-failure cases (pretool-skill exits 0 on empty registry — cannot substitute); PROCEED prompt → `PARALLEL OVERRIDE: ALLOW_SEQUENTIAL` asserting `PARALLEL OVERRIDE accepted` (surviving control token).
- `validate-handoff-schema.test.ts` — dropped `libraryInjectionRule` require + the `national brand IA … conditional library injection` test + `recordProvisionalSpawnAdmission`/`finalizeProvisionalSpawnAdmission` imports and calls; `ParkDispatchRole`/`PARK_DISPATCH_ROLES` → `armed_gate` only (reentry_reference park case removed).
- `userprompt-controls.test.ts` — kept unchanged (task-notification only; the `'PROCEED'` string there is a plain-prompt null case, not a spawn-control test).
- `verification-gates.test.ts` — `Agent tool is blocked when gate is pending` → `Skill tool …` with `tool:'Skill'` (unnamed-invocation block case preserved).
- `registry-path-normalization.test.ts` — `normalizeInvocation('Agent', {prompt…})` → `('Skill', {skill, args})`; `diagnosticInvocation` tool → `'Skill'`; assertion strings updated.
- `scan-skill-shape.test.ts` — `laneSentence` → contract-doc Skill-lane sentence (verbatim).
- `run-hook.ts` — comment examples `pretool-agent.js`/`Agent` → `pretool-skill.ts`/`Skill` (2 spots).

### Scanner (D10 code part)
- `.claude/hooks/scripts/scan-skill-shape.ts` — `CROSS_SKILL_LANE_SENTENCE` → `Cross to that skill through the canonical lane: draft the handoff with \`.claude/hooks/infrastructure/handoff-resolver.ts\` and invoke through the \`Skill\` tool with the handoff path as the argument.` (verbatim from `skill-shape-contract.md`).

### Pulled forward from brief-3 (B ruling, O1 — atomic flip, red-by-design tree rejected)
- `.claude/skills/admin-factory-update/SKILL.md`
- `.claude/skills/admin-satellite-decommission/SKILL.md`
- `.claude/skills/admin-satellite-decommission-abort/SKILL.md`
- `.claude/skills/admin-satellite-decommission-stage2/SKILL.md`
- `.claude/skills/admin-satellite-publish-cadence/SKILL.md`
- `.claude/skills/admin-satellite-status/SKILL.md`
  — each: old Agent-lane sentence → new Skill-lane sentence (one occurrence each, verbatim swap). Brief-3 keeps `_template`, `meta-create-skill` kit files, contract note, `skill.schema.yaml`.

## .claude/agents/ retention rationale (D12)

Retained. `check-skill-deps-sync.ts` scans `.claude/agents/` (`AGENTS_DIR = resolveInClaude('agents')`), `validate-yaml-frontmatter.ts` maps `agent.md` → `agent.schema.yaml`, and `workspaces/global/blueprints/_template.md` + `creating-agents.md` reference it — a non-skill use exists.

## Agent-only docs sweep

none (orchestrator-docs-skill-lane recorded zero Agent-only docs; no doc deleted)

## Merge-recipe coverage counts

- Baseline on base commit: 9 failing fixtures
- Post-change: 9 failing fixtures

Command: `bun run docs:check-merge-recipe-coverage 2>&1 | grep -c '"passed": false'` → 9

## Check results

- `grep -rn 'reentry_reference' .claude/ docs/` → no output (exit 1)
- `grep -rn 'parallel_phase_tracker\|\.libraries\.md\|spawn-gate\|library-injection\|SubagentStart' .claude/hooks .claude/workflow .claude/skills .claude/settings.json` → only the two L4/L5-sanctioned test literals (`handoff.test.ts` non-match regression guard, `write-lane-reachability.test.ts` blocked-path assertions); no live references
- `bun .claude/hooks/scripts/scan-skill-shape.ts` → compliant=78 failures=0, no `cross_skill_lane` findings
- `bun run hooks:typecheck` → exit 0
- `bun run hooks:selftest` → 1308 pass, 0 fail across 88 files
- `AKROGON_BASE=7ea1523ee72e1c01cf3346fb73c6fa7ec8c9f1f4 bun run hooks:parity` → 13 pass, 0 fail
- `bun run contracts:verify` → contracts: ok (pre-existing `outputs_written` warnings in test-audit-backlink-portfolio subroutines)
- `bun .claude/hooks/scripts/generate-checksums.ts` → wrote 195 checksums

## Open limitations (verbatim from plan)

- L1: `reentry_reference` removal means a workspace parked with an already-run handoff can only resume through `armed_gate`/`empty`; the resume docs state the two surviving roles. If a later leaf wants reentry provenance it must carry its own evidence mechanism.
- L2: `userprompt-controls.ts` keeps the `<task-notification>` batch-completion handler (Skill-lane batch workers still emit it); only the spawn-confirmation handlers are removed.
- L3: `NormalizedInvocation.skillNameFromText`/`taskPrompt`/`subagentType`/`model` remain on the type, populated only for Skill/Write/Edit/Bash; removing the fields would churn ~11 test files for no behavioral gain.
- L4: `handoff.test.ts` keeps its `.libraries.md` non-match assertion as a regression guard even though the sidecar lane is gone.
- L5: The brief's "22 test files" counts 25 paths under the ledger vocabulary (7 JSON fixtures + `run-hook.ts` + `validate-mode-source.test.ts` + `normalize-agent-canonicalization.test.ts` beyond the 20 named by the narrower grep); the leaf log records the disposition of every file in both counts so the criterion is auditable either way.
