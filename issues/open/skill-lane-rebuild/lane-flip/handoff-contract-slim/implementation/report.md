# Implementation report: handoff-contract-slim

Three sequential workers (briefs 1–3); B ran the full suite and final verification.

## Acceptance criteria results

1. Envelope rejection: `handoff-subroutines-removed`, `handoff-libraries-removed`, `handoff-deliverable-path-removed` verified firing via direct `validateHandoffSchema` calls (report-1); `orchestrator/handoff-schema.md` rewritten to the slim envelope.
2. Mirror rules deleted; `phase-route-unknown` fires listing declared route names.
3. Name-first phase binding: `phase-not-in-blueprint`, `phase-scope-mismatch` (carried differs or ambiguous omission), `skill-not-allowed-in-phase`; omitted scope derives on unique match — mirrors `inject-context.ts`.
4. `deliverable_dir` satisfies `outputs_written` candidates via equals-or-inside; `handoff_output_mode` machinery deleted (`validate-subroutine-output-posture.ts` gone, frontmatter removed from 6 files); `output-type: log` needs only `log_path`.
5. `pretool-skill` mkdirs `deliverable_dir` + `dirname(log_path)` before `runEnforcement`; `deliverable_dir`-scoped required inputs take the forward-path branch.
6. `exitBlock(formatResult(result))` in `pretool-skill.ts`, `pretool-agent.ts`, `pretool-bash-astro-init.ts`; `emit` truncation unchanged.
7. `.claude/hooks/scripts/validate-handoff.ts` prints all errors, exit 1 on any, `VALID`/0 clean — demonstrated on valid + invalid handoffs.
8. All deleted-field readers rewired to `resolveRouteEntries`/`resolveHandoffRouteEntries` or deleted (rules, `shared-promotion`, `handoff-resolver`, `posttool-skill`, `deliverable-verification`, `declared-output-window`, `validate-phase-sequence`, `extension-registry.coercePhase`).
9. `ParsedPhase.route` parsed; `subroutines` dropped; `blueprint.schema.yaml` `subroutines`→`route`; `local-business-website.md` blueprint converted (schema enforcement required it).
10. Done (criterion 4).
11. ~35 test/fixture files reworked; new coverage for every error name, removed-rule absence, log-only skills, F18 parity, dir creation (`test-handoff-schema-subroutine-contracts.ts` 83/83).
12. Full suite green — evidence below.

## Command evidence (B, final)

- `bun run hooks:selftest` → exit 0 (all files pass)
- `bun run hooks:parity` → 34 passed, 0 failed
- `bun run contracts:verify` → ok (warnings only: pre-existing malformed `outputs_written` entries in test-audit-backlink-portfolio)
- `bun run hooks:typecheck` → clean except one pre-existing unrelated error in `issues/.scripts/lifecycle/run-status-boundaries.ts` (verified on clean tree)

## Incident

`test-checkpoint-gate-integration.ts` ran the real posttool-agent hook against the live worktree three times, committing in-flight work into phantom merge commits. Recovered via revert `74992c5f9` + respawned worker; lesson recorded in `learnings/LESSONS.md`. Operator is fixing the test on main.

## Known limitations

- Direct-mode connector handoffs resolve `default`; `pull`/`resolve`/`register-site-host`/`open-site-round`/`verify-closures` lose Lens write authorization until a blueprint phase names their route (plan D10).
- Blueprint `subroutines:` lists remain dead syntax elsewhere; conversion is blueprint-phase-split's job.
- `deliverable_dir`-only widens write authority to recursive-dir (accepted in design).

Changed files and reasons: see report-1.md (13 files, contract core), report-2.md (~16 files, consumers/hooks/preflight), report-3.md (31 files, fixtures/tests/docs) + commits `74992c5f9`, `6475ac108`.
Tests run: commands above, all green.
Known limitations: listed above.
Unverified criteria: none.
