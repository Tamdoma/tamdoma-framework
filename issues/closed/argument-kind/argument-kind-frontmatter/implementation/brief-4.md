# Brief 4: test fixtures and new coverage

## 1. Goal

Add `argument-kind` to every SKILL.md fixture writer and add the new coverage for the parsed-kind contract (plan D12).

## 2. Numbered acceptance criteria

1. Every test fixture that writes a `.claude/skills/*/SKILL.md` file declares `argument-kind` (`handoff` for handoff-shaped fixtures, `positional` where the fixture is positional-shaped). Exception: `write-lane-reachability.test.ts`'s malformed-YAML fixture stays unchanged — it exercises the registry fallback path.
2. `skill-registry.test.ts` covers: a skill with `argument-kind: handoff` parses to `'handoff'`; `positional` parses to `'positional'`; missing or invalid values produce `argumentKind === null`.
3. `skill-invocation-guard.test.ts` (or the parity fixture) covers: a positional skill invocation without args is allowed (no `handoff-missing`); a registered skill with invalid `argument-kind` blocks with `argument-kind-invalid`.
4. `pretool-skill-baseline.json` gains one positional case: `admin-project-init` with no `args`, expected exit 0.
5. `bun test ./.claude/hooks/tests/skill-registry.test.ts ./.claude/hooks/tests/skill-invocation-guard.test.ts ./.claude/hooks/tests/posttool-skill.test.ts` green, plus the changed-test command.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/argument-kind/argument-kind-frontmatter/plan.md` (D12)
- `.claude/hooks/tests/skill-registry.test.ts` — `writeSkill` helper :51, late-skill probe :82.
- `.claude/hooks/tests/skill-invocation-guard.test.ts` — `makeInvocation` :40, real-tree copy :9-14.
- `.claude/hooks/tests/harness/fixtures/pretool-skill-baseline.json` — case shape.
- `.claude/hooks/tests/write-lane-reachability.test.ts` :331 — the exempt malformed fixture.
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Fixture writers needing `argument-kind` added to their SKILL.md frontmatter (verify each by reading the write site; most are `handoff`):

- `skill-registry.test.ts` — `writeSkill` helper and the late-skill probe string (:82)
- `registry-path-normalization.test.ts` :85
- `rule-pipeline-order.test.ts` :103
- `pretool-skill.test.ts` :45
- `posttool-skill.test.ts` :48
- `ensure-spec-exists.test.ts` :179
- `hook-state.test.ts` :1204
- `manifest-enforcement.test.ts` :87, :264
- `shared-promotion.test.ts` :198
- `validate-handoff-schema.test.ts` :3273 (ROUTE_FIXTURE)
- `validate-log-route.test.ts` :18 (all `writeSkill` calls)
- `validate-orchestrator-work.test.ts` :111
- `validate-phase-sequence.test.ts` :200
- `validate-spec-path.test.ts` :106
- `declared-output-window.test.ts` :34, :50, :66
- `producer-consumer-bindings.test.ts` (MALFORMED_PRODUCER fixture ~:258)
- `phase-actor.test.ts` :604
- `validate-parallel-execution.test.ts` :140 and any other SKILL.md writes
- `parallel-execution-mandate.test.ts` — check for fixture writers (most reads are live skills)
- `frontmatter-fence-closure.test.ts`, `browser-core-install.test.ts`, `orchestrator-wrapper.test.ts`, `fork-probe.test.ts`, `context-embed.test.ts`, `scan-context-loading.ts`, `scan-skill-shape.test.ts`, `contracts-verify.test.ts` — grep each for SKILL.md writes; add the field where a fixture is registered-scanned (scan-skill-shape and contracts-verify fixtures are scanner input, not registry input — add only if the file is parsed by the skill registry; when in doubt, add it, it is harmless).

New coverage:

- `skill-registry.test.ts`: extend `writeSkill` to accept the kind (default `handoff`), add fixture skills `test-kind-positional` (`argument-kind: positional`), `test-kind-missing` (no key), `test-kind-invalid` (`argument-kind: bogus`); extend the probe to report `argumentKind` for each and assert `'positional'`, `null`, `null`.
- `skill-invocation-guard.test.ts`: add a test invoking `admin-project-init` (positional, real tree) with no `handoffPath`/`handoff` asserting `result.allowed === true`; add a fixture skill `test-kind-invalid` written into the temp tree with `argument-kind: bogus` asserting `argument-kind-invalid` block. (The temp tree copies real `.claude/skills`, so `admin-project-init` resolves.)
- `pretool-skill-baseline.json`: append a case `allowed_positional_no_args` — `{"tool_name":"Skill","tool_input":{"skill":"admin-project-init"}}`, expected `exitCode: 0`.

## 5. Do-not, reasons and exceptions

- Do not change the malformed-YAML fixture in `write-lane-reachability.test.ts` — it must stay broken YAML to exercise the fallback.
- Do not weaken existing assertions — add coverage, don't relax it.
- Do not edit hook code, SKILL.md skills, docs, or checksums — other units own them.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

Restated: fixtures gain the field, coverage is additive, the malformed fixture stays malformed; conflicts come back as a mismatch.

## 6. Ordered steps

1. Grep all test files for SKILL.md writes; add `argument-kind` to each fixture (list in section 4).
2. Extend `skill-registry.test.ts` fixtures + probe + assertions.
3. Extend `skill-invocation-guard.test.ts` with the two new tests.
4. Append the parity fixture case.
5. Run the commands in section 7.

Advisory size: ~20 files, under 50 turns.

## 7. Commands

```bash
cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/argument-kind-frontmatter
export AKROGON_BASE=3f7b9b6eab1661b2a842b57060cb9ba8c6fa2b65
bun run hooks:parity && bun run contracts:verify
bun test ./.claude/hooks/tests/skill-registry.test.ts ./.claude/hooks/tests/skill-invocation-guard.test.ts ./.claude/hooks/tests/posttool-skill.test.ts ./.claude/hooks/tests/validate-log-route.test.ts ./.claude/hooks/tests/declared-output-window.test.ts
```

## 8. Done-when, evidence and report

All fixtures carry the field, new coverage green, parity/contracts green.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
