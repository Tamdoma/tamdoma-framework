# Brief 3: blueprint wiring (manifest, runbook, map, fixture, enumeration test)

## 1. Goal

Wire `network-provider-discovery` into the satellite-network blueprint: manifest phase, Phase Contracts row, runbook rows, phase-input-map entry, handoff fixture, enumeration test. Plan D6, D7.

## 2. Numbered acceptance criteria

1. `.claude/workspaces/seo/blueprints/satellite-network.md` frontmatter inserts `- name: network-provider-discovery`, `skill: arch-discover-providers`, `checkpoint: false` (no parallel flags) between `foundation-init` and `per-site-persona`, and the Blocking table gains row `satellite-foundation-provider-config` (`foundation-init` to `network-provider-discovery`, `handoff-schema`/`hook`/`validate-handoff-schema`, `PCC-SAT-028`, evidence `.claude/hooks/validation/validate-handoff-schema.ts`).
2. `runbook.md` Phase Reference gains row 2 for the new phase with later rows renumbered, plus one Failure Modes row naming the provider halts and the `operator_ranking` recovery.
3. `phase-input-map.json` gains `"network-provider-discovery": ["satellite-network-config.json"]` and no other change.
4. Handoff fixture `test/fixtures/satellite-network-blueprint-handoff.json` lists the new phase in `inputs.phases` in position 2.
5. `test-satellite-network-blueprint.ts` passes: `expectedPhases` includes the new entry in position 2, all five `phaseIndex: 14` become `15`, the phase-walk assertion covers nineteen phases.
6. `bun run contracts:verify` passes with the new phase classified exactly once.

## 3. Read-first list

- `W/.claude/workspaces/seo/blueprints/satellite-network.md` (frontmatter list, Phase Contracts Blocking table, `PCC-SAT-001` row to copy)
- `W/.claude/workspaces/seo/satellite-network/runbook.md` (Phase Reference + Failure Modes tables)
- `W/.claude/workspaces/seo/satellite-network/phase-input-map.json`
- `W/.claude/workflow/scripts/test-satellite-network-blueprint.ts` (`expectedPhases`, `phaseIndex`, `eighteen-phase-walk`)
- This skill folder's `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

`W` = `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/provider-dossier`.

## 4. Change list and needed interfaces

Edit exactly: `W/.claude/workspaces/seo/blueprints/satellite-network.md`, `W/.claude/workspaces/seo/satellite-network/runbook.md`, `W/.claude/workspaces/seo/satellite-network/phase-input-map.json`, `W/.claude/workspaces/seo/satellite-network/test/fixtures/satellite-network-blueprint-handoff.json`, `W/.claude/workflow/scripts/test-satellite-network-blueprint.ts`.

Binding values: phase entry lines exactly `- name: network-provider-discovery`, `skill: arch-discover-providers`, `checkpoint: false`; contract row id `satellite-foundation-provider-config`, failure code `PCC-SAT-028` (unused at base); runbook row 2 text names the skill and the `00-network/providers.json` output; renumber rows after the insert. In the test, `normalizePhase` is insertion-order sensitive: keep field order `name, skill, checkpoint`. `satelliteSkillNames`/`satelliteAliases` (admin skills) stay untouched.

## 5. Do-not, reasons and exceptions

- Do not touch the skill dir, wrapper, AREA, or any other test. Reason: other briefs own them. Exception: none.
- Do not add a second contract row, an Advisory/No-Blocking entry for the new phase, or `route:`/`scope:`/parallel flags. Reason: one classification only (criterion 6). Exception: a revised brief from B; anything else returns as mismatch with evidence.
- Do not reword existing rows, phases, or fixture prose beyond the insert and renumber. Reason: minimal diff. Exception: the walk assertion name/count update.
- Do not write under the worktree `issues/` tree. Reason: the implement gate rejects it. Exception: none.
- Restated: five files, insert-only edits plus renumber and the test count update; contract shape changes need B's revised brief; no `issues/` writes.

## 6. Ordered steps

1. Manifest: insert phase entry + contract row (criterion 1).
2. Runbook + map + handoff fixture: row insert/renumber, map entry, phases list (criteria 2-4).
3. Enumeration test: `expectedPhases`, five `phaseIndex`, nineteen-phase walk (criterion 5); run `bun run test:satellite-network-blueprint` green.
4. Run `bun run contracts:verify` green (criterion 6), then the section 7 command.

Advisory size: about 5 files, under 24 turns. Work clearly beyond returns a mismatch with evidence.

## 7. Commands

Run from `W` only:

```bash
export AKROGON_BASE=e75bc9a6147f0e7624f1b2f78bb826083c2672b3; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Unit check: `bun run test:satellite-network-blueprint` from `W`.

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with pasted blueprint-test output plus the section 7 result. Report limitations and unverified criteria explicitly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
