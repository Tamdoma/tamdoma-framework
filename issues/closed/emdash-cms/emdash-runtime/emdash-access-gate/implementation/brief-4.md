# Brief-4: run-access-gate CLI, close test, typecheck entry

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-access-gate-u4 (spawn cwd; commit only this chunk there).

## 1. Goal

Wire the library to operators and recovery. Plan D7, N2, N3, N6, N7, step 4 plus the CLI half of step 5 and step 7.

## 2. Numbered acceptance criteria

1. `scripts/run-access-gate.ts` parses `check --plan worker|paths --admin-email-env <NAME> [--allow <p>...] [--bypass <p>...] --project-root <r> --project-config <c> --registry <g>` and `close --project-config <c> --registry <g>` by hand (no new deps). Missing or malformed args print usage on stderr and exit 1.
2. `check` loads registry plus project config (js-yaml `load` plus `validateForHalt` against `deploy-accounts.schema.json` / `project-deploy.schema.json`, INVALID_CONFIG on failure), resolves `--project-config` against `--project-root` (N3), reads the admin email from the named env, and halts on an empty value before any network call. It resolves the account via existing `resolveAccount` only.
3. `check --plan worker` resolves the tag with local `resolveWorkerTag` (listWorkerScripts match on config worker.name, INVALID_CONFIG when absent), builds `workerGatePlan(tag, email, config.worker.workers_dev_url)`, and runs open, prove, close in one process. `check --plan paths` requires at least one `--allow`, builds `pathFreezePlan(canonical_host, allows, bypasses, email, config)`, and runs the same flow. Stdout prints only the record path plus proved/closed summary.
4. `close` reads the gate record, closes it with the CF API token (never gate credentials), and proves absence by list. `DeployHalt` anywhere prints redacted `CODE: message` on stderr and exits 1.
5. The module exports deps-injectable `runCheck`/`runClose` (client factory plus fetch) used by tests; the argv main is a thin wrapper.
6. Appended test in `test/access-gate.test.ts`: `runAccessGate close` against a written open record with a fake client deletes the recorded IDs, proves absence by list, sets `closed_at`, and uses no credentials; plus a `runCheck` test proving an empty `--admin-email-env` value halts before any fetch call (zero fetch calls asserted).
7. `package.json` `skills:typecheck` lists `access-gate.ts`, `run-access-gate.ts`, and `test/access-gate.test.ts`; the typecheck output has zero matches for those files.
8. Full skill suite green: `bun test ./.claude/skills/dev-cf-workers-deploy/test/`.

## 3. Read-first list

- Leaf plan.md D7, N2, N3, N6, N7
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/access-gate.ts` (post-brief-3)
- `.claude/skills/dev-cf-workers-deploy/scripts/run-bring-up.ts` plus `deploy-core.ts` `readRegistry`/`readProjectConfig` near lines 689-702 (the yaml-load-plus-validate pattern to copy; do not import deploy-core)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/env-resolver.ts` (`resolveAccount`)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/json-schema.ts` (`validateForHalt`)
- `.claude/skills/_shared/scripts/check-font-delivery.ts` argv parsing near line 211 (pattern to copy)
- This skill folder's `ponytail.md`
- Open the index only for a gap in this list.

## 4. Change list and needed interfaces

Owns: `scripts/run-access-gate.ts` (new), appended tests in `test/access-gate.test.ts`, the `skills:typecheck` line in `package.json`. Prerequisite: brief-3 landed (library plus test file to extend). No shared test resource.

`runCheck(options: {plan, adminEmailEnv, allow: string[], bypass: string[], projectRoot, projectConfigPath, registryPath}, deps?: {createClient?, fetch?})` and `runClose(options: {projectConfigPath, registryPath}, deps?: {createClient?})` return `{recordPath, record}`. Record path is `<dirname(resolved project-config)>/access-gate.json`. Registry/config YAML loaded with js-yaml `load` (already a dependency) and validated with `validateForHalt`; `readSecret`-style empty check on the admin email value halts before client creation.

## 5. Do-not, reasons and exceptions

- Do not edit access-gate.ts, cf-rest, halt-codes, SKILL.md, or other test files. Landed units own them. Exception: none, return a mismatch with evidence instead.
- Do not print, log, or return credentials; stdout carries only the record path plus summary. The standing secrecy rule. Exception: none.
- Do not add registry `emdash`-block reads or new deploy actions. The CLI resolves only account plus token. Exception: a revised brief from A.
- Restated: scope stays in the three owned paths because the library is landed, secrecy stays absolute because CLI output lands in operator terminals, and any conflict returns as mismatch unless A revises this brief.

## 6. Ordered steps

1. Close/check tests first (AC6): append the tests, run the file, keep the red output (missing-module failure).
2. CLI core (AC1-AC5): implement parsing, loaders, runCheck, runClose, thin main; test file green.
3. package.json (AC7): append the three files to `skills:typecheck`; assert zero typecheck matches for them.
4. Targeted runs: AC8 full skill suite.
5. Run section 7, commit only this chunk.

Advisory size: about 3 files and under 14 turns. Work clearly beyond it returns a mismatch with evidence.

## 7. Commands

Run once after `bun install`:

```bash
export AKROGON_BASE=384c2599f50283875587ec62d9128e34dddadc17
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

This is the only suite. A runs the full suite separately.

## 8. Done-when, evidence and report

Done when criteria 1-8 hold with pasted red then green results, changed tests pass, and exactly the owned paths are committed. No end-to-end artifact. Name limits and unverified criteria explicitly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
