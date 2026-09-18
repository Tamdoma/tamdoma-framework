# Plan: argument-kind-frontmatter

Debate off (`debate: "no"`); synthesized directly from brief.md and design.md. The taken design (argument-kind-contract.md) is binding: one static `argument-kind` fact parsed once at the registry, applied at every layer; no file-existence inference, no `|| true`, no extra shell lines.

## Read first

- `issues/chart/skill-lane-argument-kind/INTAKE.md` — L0–L4 layer inventory and the 24-skill survey behind this leaf.
- `issues/chart/skill-lane-argument-kind/forks/argument-kind-contract.md` — taken design, including the minimal admin-activate-workspace diff shape.
- `issues/chart/skill-lane-argument-kind/forks/form-substitution.md` — verification belongs to this leaf; helper-script tests cannot prove host substitution.
- `issues/chart/skill-fork-lifecycle/forks/argument-kind-lock.md` — this leaf owns completion for #6/#10/#11.
- `learnings/history/2026-09-13-arguments-brace-form-not-substituted.md` — `!` lines substitute only bare `$ARGUMENTS`; the braced form cats the repo root.
- `learnings/history/2026-09-13-leaf-artifacts-authoritative-checkout.md` — write implementation artifacts to the registered checkout's issues tree, never the worktree's.
- `learnings/history/2026-09-13-checksums-after-post-generation-edits.md` — checksum regeneration is the last write to `.claude/hooks/`.
- `learnings/history/2026-09-13-bun-test-path-needs-dot-slash.md` — `bun test ./<path>` with the `./` prefix.
- `.claude/hooks/infrastructure/skill-registry.ts` — `SkillInfo` (:17), `skillInfoFromFrontmatter` (:177), YAML-fallback path (:207), `runSelfTest` (:373).
- `.claude/skills/_shared/scripts/inject-context.ts` — handoff read at :67-68, `section()` helper, final `sections.join` at :186.
- `.claude/hooks/infrastructure/enforcement/normalize.ts` — Skill case :64-74.
- `.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts` — Skill block :33-46.
- `.claude/hooks/posttool/posttool-skill.ts` — `argsPath` :480, `parseHandoff` :487, `closeSkillDeclaredOutputWindow` :489, completion call :513.
- `.claude/skills/_template/SKILL.md` — `!` lines :137,140.
- `.claude/workflow/orchestrator/invoke-contract.md` (:124,:128), `.claude/workflow/skill-shape-contract.md` (:79), `.claude/workflow/orchestrator.md` (:9), `.claude/workflow/orchestrator/handoff-schema.md` (:100).
- `.claude/schemas/skill.schema.yaml` — `required_fields` and `fields`.
- `.claude/hooks/tests/skill-registry.test.ts`, `inject-context.test.ts`, `skill-invocation-guard.test.ts`, `harness/fixtures/pretool-skill-baseline.json`.

## Interfaces

- Frontmatter key `argument-kind` with values `positional` or `handoff`, required on every registered skill.
- `SkillInfo.argumentKind: 'positional' | 'handoff' | null` — null marks a registry error (missing/invalid value or YAML-fallback parse).
- Handoff-skill `!` line, the only `!` line in the file:
  `` !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" <skill-name> "$ARGUMENTS"` ``
- inject-context stdout: `## Handoff` section (raw handoff text) first, then the existing Principles/Quick reference/Contracts/Library/Subroutine sections joined by `\n---\n\n`.
- New block code `argument-kind-invalid` in the handoff-schema rule for a registered skill whose parsed kind is neither value.

## Decisions

- D1 — Registry parse. `SkillInfo` gains `argumentKind: 'positional' | 'handoff' | null`. `skillInfoFromFrontmatter` parses `fm['argument-kind']`; a missing or invalid value emits `emit('WARN', 'registry-argument-kind-invalid', ...)` naming the skill and stores `null`. The YAML-fallback object also sets `argumentKind: null`. `runSelfTest` gains an `argument_kind_coverage` check that fails when any registered skill has `argumentKind === null`, so a bad value is a hard error without needing an invocation.
- D2 — Classification (verified against each skill's Input section): 22 positional, 58 handoff. Positional skills take a name, flags, or nothing — never handoff JSON:
  `admin-activate-partner`, `admin-activate-workspace`, `admin-factory-update`, `admin-fetchmerge`, `admin-pre-update-check`, `admin-project-init`, `admin-project-status`, `admin-satellite-approve`, `admin-satellite-decommission`, `admin-satellite-decommission-abort`, `admin-satellite-decommission-stage2`, `admin-satellite-help`, `admin-satellite-mark-handoff`, `admin-satellite-publish-cadence`, `admin-satellite-reject`, `admin-satellite-republish`, `admin-satellite-resume`, `admin-satellite-status`, `admin-schema-sync`, `admin-select-blueprint`, `admin-select-extensions`, and `_shared/test-fork-probe` (registered via the `test-` prefix; its `Skill(skill="test-fork-probe", args="<name>")` calls are positional and are currently blocked by handoff-schema — this leaf unblocks them).
  Every other registered skill is `handoff`, including the three without `argument-hint` that read handoff JSON (`admin-create-resume-state`, `admin-design-mini-blueprint`, `admin-satellite-network-decommission`), `admin-bootstrap-operator-ds` (optional handoff), and `dev-lens-connector` (user-invocable handoff).
- D3 — Positional SKILL.md shape: delete both `!` lines, add `argument-kind: positional`, reference `$ARGUMENTS` in body text. Arg-consuming skills reference it at the input step (e.g. "Validate `$ARGUMENTS` and resolve the target"); no-arg skills state the command takes no arguments and `$ARGUMENTS` is empty. `admin-factory-update`'s `[ -z "$ARGUMENTS" ] ||` guards go away with the lines.
- D4 — Handoff SKILL.md shape: exactly one `!` line (the inject-context call above), `argument-kind: handoff`, no `cat` line, no `${ARGUMENTS#/}` anywhere, no `|| true`.
- D5 — inject-context.ts: capture the handoff text at the existing read (:68), wrap `JSON.parse` so a malformed file exits 1 via `fail('handoff file malformed: <path>')`, and `sections.unshift('## Handoff\n\n' + text)` so the handoff prints ahead of context. Replaces the deleted `cat` line.
- D6 — normalize.ts: in the Skill case, parse the handoff only when `getSkillByName(invocation.skillName)?.argumentKind === 'handoff'`. `handoffPath` and `handoff` stay null for positional skills; `skillPath` resolution is unchanged.
- D7 — handoff-schema.ts: after the `isTamdomaSkill` gate, resolve `getSkillByName(invocation.skillName)?.argumentKind`. `positional` → return allowed (no handoff checks). Not `handoff` → `pushBlock('argument-kind-invalid', ...)` naming the skill. `handoff` → existing missing/invalid/schema checks unchanged.
- D8 — posttool-skill.ts: `const isHandoffSkill = skill.argumentKind === 'handoff'`; gate `parseHandoff(argsPath)` and `closeSkillDeclaredOutputWindow(argsPath)` on it; pass `handoffPath: isHandoffSkill ? argsPath : null` into `processVerifiedSkillCompletion`. Log resolution via the `Log:` regex, verification gates, halt detection, and drain are unchanged.
- D9 — skill.schema.yaml: add `argument-kind` to `required_fields` and declare it as `type: enum, values: [positional, handoff]`. The registry remains the runtime enforcement point; the schema blocks bad values at write time like every other contract field.
- D10 — Templates. `_template/SKILL.md`: `argument-kind: [positional|handoff]` placeholder in frontmatter, one inject `!` line, and a template-instruction comment that positional skills delete the `!` block and reference `$ARGUMENTS` in the body. `meta-create-skill` kit templates (`skill-template.md`, `partitioned-skill-template.md`) and `subroutines/phases/whole-skill-default.md` emit `argument-kind: handoff` in generated frontmatter — generated skills without it are registry errors.
- D11 — Docs: rewrite the `cat`+inject description to the single inject line that also prints the handoff, drop the `${ARGUMENTS#/}` guidance, and document `argument-kind` in `invoke-contract.md`, `skill-shape-contract.md`, `orchestrator.md`, `handoff-schema.md`; update the `inject-context` line in `.claude/skills/AREA.md`. `replay-injection.sh` needs no change (it evals `!` lines and filters `## ` headers; `## Handoff` is excluded by its section grep).
- D12 — Tests. Every SKILL.md fixture writer gains `argument-kind` (`handoff` for handoff-shaped fixtures): `skill-registry.test.ts` (writeSkill + late-skill probe), `registry-path-normalization`, `rule-pipeline-order`, `pretool-skill`, `posttool-skill`, `ensure-spec-exists`, `hook-state`, `manifest-enforcement`, `shared-promotion`, `validate-handoff-schema` (ROUTE_FIXTURE), `validate-log-route`, `validate-orchestrator-work`, `validate-phase-sequence`, `validate-spec-path`, `declared-output-window`, `producer-consumer-bindings`, `phase-actor`, `validate-parallel-execution`, `parallel-execution-mandate` fixture writers. The `write-lane-reachability` malformed-YAML fixture stays unchanged — it exercises the fallback path. New coverage: registry parse of valid/missing/invalid `argument-kind`; handoff-schema positional-allowed and invalid-kind-blocked cases; inject-context `## Handoff`-first ordering and malformed-file exit; one positional case in `pretool-skill-baseline.json` (`admin-project-init`, no args, exit 0).
- D13 — Checksums: `bun .claude/hooks/scripts/generate-checksums.ts` is the last write to `.claude/hooks/` before the final commit; re-run after any later hook edit.
- D14 — Live acceptance (criterion 5): build a scratch consumer project, copy the worktree `.claude/` tree verbatim, and run the installed `claude` host against it on both lanes (`/command` and the Skill tool): empty positional input (`admin-satellite-help` or `admin-project-init`), a name input (`admin-activate-workspace <name>`), a valid repo-relative handoff, a marker-rooted `/.spec/...` handoff, a missing intended handoff, and a malformed existing handoff file. Record each result in the implementation report; a helper-script test alone does not satisfy this criterion.

## Ordered checklist

1. `.claude/hooks/infrastructure/skill-registry.ts` — D1. `argumentKind` parses, invalid/missing warns and stores null, selftest covers it.
2. `.claude/skills/_shared/scripts/inject-context.ts` — D5. `## Handoff` first; malformed exits 1 with the path.
3. `.claude/hooks/infrastructure/enforcement/normalize.ts` — D6.
4. `.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts` — D7.
5. `.claude/hooks/posttool/posttool-skill.ts` — D8.
6. 58 handoff SKILL.md files — D4.
7. 22 positional SKILL.md files (21 top-level + `.claude/skills/_shared/test-fork-probe/SKILL.md`) — D3.
8. `.claude/skills/_template/SKILL.md` and the `meta-create-skill` generator templates — D10.
9. `.claude/schemas/skill.schema.yaml` — D9.
10. Docs — D11.
11. Test fixtures and new tests — D12.
12. Checks: `bun run hooks:typecheck && bun run hooks:selftest && bun run hooks:parity && bun run contracts:verify`, plus `bun .claude/hooks/infrastructure/skill-registry.ts selftest`. Grep gates: zero `ARGUMENTS#/` under `.claude/skills/`; every registered SKILL.md declares `argument-kind`; positional files have zero `^!` lines; handoff files have exactly one.
13. Checksums — D13.
14. Live acceptance matrix — D14.

## Acceptance criteria

The brief's done-criteria stand as written: parsed `argumentKind` with registry error on missing/invalid (D1); all 80 `${ARGUMENTS#/}` files rewritten — 79 skills plus `_template` — with `test-fork-probe` additionally carrying `argument-kind` as the 80th registered skill (D2-D4, D10); inject-context emits the handoff it reads with strict failures and no `|| true` (D5); normalize, handoff-schema and posttool-skill branch on the parsed kind so a positional skill passes without a handoff and a handoff skill without one is blocked (D6-D8); live two-lane matrix recorded as evidence (D14); `hooks:parity`, `contracts:verify`, `hooks:typecheck` green with registry tests covering the new field (D12).

## Open limitation

`admin-bootstrap-operator-ds` documents bare invocation as default bootstrap (`force: false`), but `argument-kind: handoff` keeps that path blocked at handoff-schema (`handoff-missing`), as it is today behind the inject-context usage error. A static per-skill kind cannot express "optional handoff"; the skill stays `handoff` because its handoff inputs need schema validation. Recorded for review, not fixed here.

## Dependencies

None between leaves. Internal order is the checklist above; checksum regeneration is last. `slot-pool-dispatch` touches the same SKILL.md files — the second to land rebases, no ordering required (per design).

## Implementation notes

2026-09-18, appended by B at implement:

- N1 (refines D2/D3): `.claude/skills/_shared/test-fork-probe/SKILL.md` is the 80th registered skill (valid `test-` prefix under `_shared/`). It is outside the 80-file `${ARGUMENTS#/}` sweep but must carry `argument-kind: positional`; its `Skill(skill="test-fork-probe", args="<name>")` calls are positional and currently blocked by handoff-schema.
- N2 (refines D6): `handoffPath`/`handoff` stay null for positional skills. Audited consumers are null-safe: pretool-skill declared-output window and DONE-log check gate on `invocation.handoff`; `validateResumeDispatch` ignores the path value; context-embed, manifest-enforcement, pending-log-read, phase-sequence, checkpoint-gate and verification-gate-failure all early-return on null handoff.
- N3 (refines D10): `_template/SKILL.md` keeps the `[positional|handoff]` placeholder. The file is not a registered skill and template writes already fail the schema `name` pattern, so the placeholder is inert.
- N4 (refines D1): `emit('WARN', ...)` writes to stdout, matching `registry-path-outside-root`; no stderr contract change.
- N5 (refines D3): no-arg positional skills state in body text that the command takes no arguments and `$ARGUMENTS` is empty; arg-consuming skills reference `$ARGUMENTS` at the input/validation step.
- N6 (refines D4/D3): sweep helper scripts are iteration tooling and must be deleted before commit; the diff must contain only SKILL.md/template/doc/code changes.
- N7 (refines D14): `claude` 2.1.276 is installed at `/home/ivan/.local/bin/claude`. Acceptance runs in a scratch consumer project holding a verbatim copy of the worktree `.claude/` tree; a body-level error (e.g. missing workspace package) still proves the argument reached the body — the failure being removed is the `!`-line/inject-context startup failure.
