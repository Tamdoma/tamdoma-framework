# Brief 2: consumers and hooks (D2 consumers, D7, D8, D9, D10, D11)

## 1. Goal

Rewire every reader of the deleted handoff/phase fields to `resolveRouteEntries`, land dispatch-time dir creation, full block messages, and the preflight script. Plan D2 (consumers), D7, D8, D9, D10, D11.

## 2. Acceptance criteria

1. `resolveRouteEntries` (from brief-1, `subroutine-registry.ts`) replaces `getCanonicalSubroutines` in: `enforcement/rules/parallel-execution.ts`, `manifest-enforcement.ts`, `context-embed.ts`, `phase-sequence.ts`, `library-injection.ts`, `integration-write-non-canonical.ts`, `infrastructure/shared-promotion.ts`, `validation/validate-parallel-execution.ts` (`inferPhaseDefaultSubroutines` → route resolution via phase record), `validation/validate-phase-sequence.ts` (drop `request.subroutine` + `warnUnknownSubroutine`).
   - Rules needing the phase record get it from `readEffectivePhases`/`parseEffectivePhases` matching `handoff.phase` (+scope), same lookup the validator uses; direct mode → `resolveRouteEntries(skill, null)` → `default`.
   - `library-injection.ts` `selectedLoadSet`: entries come from the resolved route; `handoff.libraries.force_load` path deleted (field rejected upstream).
   - `integration-write-non-canonical.ts`: ownership check uses resolved route entries. Direct-mode connector handoffs resolve `default` — `pull`/`resolve`/`register-site-host`/`open-site-round`/`verify-closures` lose authorization (recorded limitation, plan D10).
   - `shared-promotion.resolveEffectiveOwnership`: entries from route; `handoff.outputs.ownership` branch deleted (field dropped in brief-1); resolution = subroutine contract → skill manifest `output_scope` → `workspace` default.
   - `extension-registry.ts` `coercePhase` (brief-1 flag): still parses `subroutines` and drops `route` for extension-contributed phases — swap to parse `route` like `phase-actor.ts` does.
2. `pretool-skill.ts`: after `normalizeInvocation`, before `runEnforcement`, when `invocation.handoff` parses — `fs.mkdirSync(resolveRepoPathField(outputs.deliverable_dir), {recursive:true})` and same for `dirname(outputs.log_path)`. Creation failures warn, not block (dir may already exist or be created by the skill).
3. `exitBlock(formatResult(result))` replaces bare `exitBlock()` after `runEnforcement` in `pretool-skill.ts`, `pretool-agent.ts`, `pretool-bash-astro-init.ts`. `emit` truncation unchanged.
4. New `.claude/hooks/scripts/validate-handoff.ts`: `bun .claude/hooks/scripts/validate-handoff.ts <skill> <handoff-path>` → prints every validation error, exit 1 on any, `VALID` + exit 0 when clean.
5. `handoff-resolver.ts`: drop `--subroutines` flag, `libraries` handling, `deliverable_path` drafting; drafts never write the three removed fields.
6. `posttool-skill.ts`, `deliverable-verification.ts`, `declared-output-window.ts`: `deliverable_path` reads removed; `run_path` staging rule in `declared-output-window.ts` deleted (cannot fire without `deliverable_path`).

## 3. Read-first list

- `../plan.md` D7–D11; `brief-1.md` report (resolver signature)
- `.claude/hooks/infrastructure/enforcement/rules/*.ts` listed above
- `.claude/hooks/infrastructure/{shared-promotion,handoff-resolver,deliverable-verification}.ts`
- `.claude/hooks/pretool/{pretool-skill,pretool-agent,pretool-bash-astro-init,declared-output-window}.ts`
- `.claude/hooks/posttool/posttool-skill.ts`
- `.claude/hooks/infrastructure/enforcement/engine.ts` (`formatResult` export)
- `.claude/hooks/validation/{validate-parallel-execution,validate-phase-sequence}.ts`
- Client-repo reference: `/home/ivan/Work/personal/Net Reach Consulting/D & R Maintenance & Office Cleaning/.claude/hooks/scripts/validate-handoff.ts`
- ponytail.md in the implement-issue skill folder

## 4. Change list and needed interfaces

`resolveRouteEntries(skillName: string, phase: ParsedPhase | null): { route: string; entries: string[] }` from brief-1. `formatResult(result: EnforcementResult): string` from `engine.ts`. `resolveRepoPathField` from `infrastructure/paths`.

## 5. Do-not

- Do not edit `validate-handoff-schema.ts`, types, `phase-actor`, `subroutine-registry` internals — brief-1 owns; if the resolver signature is wrong, return a mismatch.
- Do not delete `pretool-agent.ts`/`posttool-agent.ts` (agent-lane-removal).
- Do not touch `.claude/hooks/tests/test-*.ts` or skill fixtures — brief-3.
- Do not add `route` to the handoff envelope.
- Mismatch → return evidence to B.

Reasons: sequential workers share one worktree; overlapping edits collide. Exception: revised brief from B.

## 6. Ordered steps

1. `subroutine-registry` consumers in rules + `shared-promotion` + `validate-parallel-execution` + `validate-phase-sequence`. Criteria 1.
2. `pretool-skill.ts` dir creation + `exitBlock(formatResult)` ×3 hooks. Criteria 2–3.
3. `validate-handoff.ts` script; run it against a valid and an invalid handoff. Criterion 4.
4. `handoff-resolver.ts`, `posttool-skill.ts`, `deliverable-verification.ts`, `declared-output-window.ts`. Criteria 5–6.

Advisory size: ~14 files, under 70 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=a0a87fb8f3b5ea84efe91636503cd30ae62b98de`. Also run `bun run hooks:typecheck` — must be green after this brief.

## 8. Done-when, evidence and report

Criteria 1–6 verified; typecheck green; preflight script demonstrated on one valid + one invalid handoff (paste output). Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
