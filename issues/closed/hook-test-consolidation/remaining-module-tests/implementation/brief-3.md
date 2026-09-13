# Brief 3 — audit/rename inputs a–p

## 1. Goal

For each input file below, determine the exercised hook source module from its imports/`require`/spawn targets, then apply plan D2: rename to `<module>.test.ts` if it exercises exactly one hook source and isn't already so named; fold into an existing `<module>.test.ts` if one exists for that module; keep the name if it exercises no hook source (skill scripts, markdown/contract scans, shell scripts, repo-wide guards). Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/remaining-module-tests`. Paths relative to `.claude/hooks/tests/`.

## 2. Acceptance criteria

1. Each file below ends as `<module>.test.ts` (renamed or folded) or keeps its name with a one-line justification (no hook source exercised):
   - `agent-lane-scope-tripwires.test.ts` — likely keep (repo scan / allowlist guard); verify
   - `analytics-config-contracts.test.ts` — keep (skill script `gtm-import-rules.js` + markdown)
   - `batch-scripts.test.ts` — keep (shell scripts)
   - `blueprint-call-refs.test.ts`, `blueprint-checkpoint-cadence.test.ts`, `blueprint-extension-points.test.ts`, `blueprint-pack-refs.test.ts` — check imports; likely keep (contract scans) or rename to exercised module
   - `browser-packs-phase-field.test.ts`, `browser-path-policy.test.ts` — check imports; rename if they exercise a hook module
   - `checkpoint-gate.test.ts`, `content-path-matching.test.ts`, `contracts-verify.test.ts`, `enforcement-parity.test.ts`, `extension-selection-flow.test.ts` (keep — skill markdown), `extension-verify-gates.test.ts`, `fork-probe.test.ts` (keep — shell script), `frontmatter-fence-closure.test.ts`, `gates.test.ts`, `git-executor.test.ts`, `git-messages.test.ts`, `git-ops.test.ts`, `hash-canonical.test.ts`, `hook-runtime-overhead.test.ts`, `hooks-selftest-hermeticity.test.ts` (keep — repo guard), `hook-syntax.test.ts` (keep — repo-wide syntax scan), `inject-context.test.ts` (keep — skill script), `integration-write-non-canonical.test.ts`, `log-route.test.ts`, `merge-docs-scripts.test.ts`, `migrate-mode-source.test.ts`, `migrate-patch-archive.test.ts`, `normalize-agent-canonicalization.test.ts`, `page-assembly-fidelity-carrier.test.ts` (keep — contract/prose), `parallel-execution-mandate.test.ts`, `parallel-tracker.test.ts`, `parallel-with-phase-flow.test.ts` (keep — cross-module integration), `phase-decomposition-rules.test.ts`, `phase-precondition.test.ts`, `producer-consumer-bindings.test.ts`
2. Every assertion preserved; no input name remains that exercises a hook source under a non-module name.
3. Same hygiene rules: bun:test, `cwd` on spawns, explicit timeouts on spawn-heavy files, `resetHookState()` where applicable, no deleted-harness imports, no `process.exit`, no checkout-cwd hook spawns.
4. When two files in this set share an owner, fold the second into the first (second-ships-folds within leaf).

## 3. Read-first list

- `issues/open/hook-test-consolidation/remaining-module-tests/plan.md` (D2, D5, D6, keep-name list)
- The input files themselves; `ls .claude/hooks/{pretool,posttool,subagentstart,userprompt,validation,infrastructure,scripts}` for module names
- `.claude/hooks/tests/harness/index.ts`, `harness/run-hook.ts`
- `ponytail.md` in the implement-issue skill folder

## 4. Change list and needed interfaces

Same as brief-1 section 4.

## 5. Do-not

Same as brief-1 section 5: no source changes, no dropped assertions, no sibling files, no banned patterns; mismatch → return evidence.

## 6. Ordered steps

For each file: grep its imports/spawn targets → decide owner per D2 → rename/fold/keep → `bun test` green → next. Advisory: ~40 files, under 100 turns. If the audit shows a file's exercised module differs from the plan's keep/rename call, follow the evidence and note it in the report.

## 7. Commands

`AKROGON_BASE=28912c0b5667bacf608c9508f457f84ac468c775` then `bun run hooks:parity && bun run contracts:verify` at the end. Per-file: `bun test .claude/hooks/tests/<file>`.

## 8. Done-when, evidence and report

Every listed file resolved (renamed/folded/kept with reason), all green.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
