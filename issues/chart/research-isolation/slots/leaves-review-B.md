# Leaf review: research-worker-commands, slot B

2026-12-03, main 7277b65be1. Disagreements only. No contradiction found between the brief, the design and the Taken text. Every named file, function and test exists: `browser-policy-hooks.test.ts` (its `'Bash matcher registers the lease observer hook…'` test is the only exact-`Bash` matcher assertion under `hooks/tests/`), `business-read-guard.test.ts`, `worker-read-scope.test.ts`, `pretool-bash-lease.test.ts`, `run-satellite-live-replay.ts` with `buildResearchOutputs` and `buildOwnershipWhenAbsent`, `run-satellite-cadence-capture.ts`, `preWriteValidation` in `hooks/index.ts`, `WriteCaller` in `validate-orchestrator-work.ts`, `SkillDispatch.log_path` and `handoff_path` in `hook-state-core.ts`, and `framework:verify:cheap` in `package.json`.

The worker's other tools are already closed and need no home here: `pretool-agent.ts` refuses an `Agent` call the skill does not declare, and `pretool-personal-browser.ts` denies every `mcp__claude-in-chrome__*` call that carries `agent_id`.

## Defects

- D1. Done-criterion 3 cannot pass as worded. "Every command line … passes the hook as written", but the skill's commands carry placeholders such as `--network-config <network_config_path>`, and Taken item 2 refuses `<` and `>` outside quotes. `subroutines/finalize/build-pools-file.md` alone has 20 lines with such placeholders. Taken item 7 has the same wording. Fix: the criterion says each `<placeholder>` is replaced by one plain word before the command is judged, and the test does that substitution. `test/provider-paths.test.ts` `'every documented invocation of a skill script names the repo-root script path'` already extracts those command lines.
- D2. Done-criterion 3, the expired-window write can be refused by code the leaf says it leaves alone. `validate-orchestrator-work.ts` `validateWritePath` refuses a skill output path for a worker when `declaredOutputWindowKeysForPath` returns no live window. The design adds the new write rule and lists "Output-window semantics for other callers (unchanged)", but does not say that the new rule replaces this window check for a declaring skill's bound worker. If `log_path` or the `output_path` files count as skill output paths, a write after the one-hour expiry is still refused by the old branch and the criterion fails. I did not read `decideSkillOutputPath`, so which of the two paths it covers is unverified. Fix: the design states that for a declaring worker the new rule decides before the window branch, and names `validateWritePath` as the place.
- D3. Callers of the five scripts outside the named list have no owner. Taken item 3 says "Callers that pass outside paths change in the same leaf". The design owns the seven `tmpdir` test files in the skill and the two workflow drivers. 26 other `.ts` files outside the skill reference the scripts. Most import functions and are unaffected. These spawn a process, name the scripts and use temp folders, and I did not read how each passes its paths:
  - `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts`, `appended-page-records-e2e.test.ts`
  - `.claude/skills/arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts`
  - `.claude/skills/arch-define-entity/test/editorial-identity-e2e.fixtures.ts`
  - `.claude/skills/write-satellite-content/test/verify-network.test.ts`
  - `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-topic-facts.ts`

  Done-criterion 4 lists only the hook tests and the `arch-discover-providers` tests as staying green, so a break in these suites would land unseen. Fix: add to "Open for the plan" an enumeration of every CLI caller of the five scripts, and widen criterion 4 to the suites that call them.

## Checked, no defect

- `test-audit-satellite-network/test/dilutor-probe-identity.test.ts` runs `probe-source.ts --url`. No `file:` URL appears in it or in the skill's tests, so the scheme rule breaks no fixture I found.
- `hooks/tests/fixture-weave-recorder.test.ts` imports `buildProviders` as a function and does not pass through the argument parser.
