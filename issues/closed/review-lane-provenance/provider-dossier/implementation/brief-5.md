# Brief 5: repair two selftest failures caused by this leaf

## 1. Goal

Repair the two `hooks:selftest` failures this leaf introduced: a stale gate phase index and an unlisted object input. No plan decision changes.

## 2. Numbered acceptance criteria

1. `approve clears gate and advances to domain purchase` passes: all six `network-human-gate` index references in `.claude/hooks/tests/resolve-gate.test.ts` read `15` (four `phaseIndex: 14` in `setCheckpointGate` calls, two `current_phase_index: 14` in state-md fixtures).
2. `input-manifest-vocabulary > live manifests carry no unlisted type: object inputs` passes: `KNOWN_OBJECT_INPUT_DEFECTS` in `.claude/hooks/tests/validate-handoff-schema.test.ts` gains `'arch-discover-providers:operator_ranking',` in alphabetical position (after `'arch-discover-page-schema:geography',`).
3. Full `bun run hooks:selftest` is green (0 fail).

## 3. Read-first list

- `W/.claude/hooks/tests/resolve-gate.test.ts` lines 60-200
- `W/.claude/hooks/tests/validate-handoff-schema.test.ts` lines 1520-1540 and 2388-2400
- This skill folder's `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

`W` = `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/provider-dossier`.

## 4. Change list and needed interfaces

Edit exactly two files: append nothing, add no logic.

1. `W/.claude/hooks/tests/resolve-gate.test.ts`: replace the six `14` values listed in criterion 1 with `15`. Cause: this leaf inserted `network-provider-discovery` before `per-site-persona`, moving `network-human-gate` from index 14 to 15.
2. `W/.claude/hooks/tests/validate-handoff-schema.test.ts`: add the one allowlist entry from criterion 2. Cause: the new skill's `operator_ranking` handoff input is `type: object` per the locked design; the lint catalogues such debt in this set (precedent: `arch-discover-page-schema:client`).

Failing output (from B's full-suite run, 1539 pass / 2 fail):

```text
(fail) approve clears gate and advances to domain purchase [34.35ms]
(fail) input-manifest-vocabulary > live manifests carry no unlisted type: object inputs [13.03ms]
```

## 5. Do-not, reasons and exceptions

- Do not touch the skill, blueprint, wrapper, or any other file. Reason: repair scope is these two test files. Exception: none.
- Do not retype `operator_ranking` to path or change any index other than the six listed. Reason: design locks the object input; only gate-index references moved. Exception: a revised brief from B; anything else returns as mismatch with evidence.
- Do not write under the worktree `issues/` tree. Reason: the implement gate rejects it. Exception: none.
- Restated: two test files, seven changed lines total; anything wider needs B's revised brief; no `issues/` writes.

## 6. Ordered steps

1. Gate test: update the six index values (criterion 1); run `bun test ./.claude/hooks/tests/resolve-gate.test.ts` green.
2. Vocab test: add the allowlist entry (criterion 2); run `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` green.
3. Run full `bun run hooks:selftest` green (criterion 3), then the section 7 command.

Advisory size: about 2 files, under 10 turns. Work clearly beyond returns a mismatch with evidence.

## 7. Commands

Run from `W` only:

```bash
export AKROGON_BASE=e75bc9a6147f0e7624f1b2f78bb826083c2672b3; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Unit checks: the two `bun test ./...` file runs plus full `bun run hooks:selftest` from `W` (note `./`).

## 8. Done-when, evidence and report

Done when criteria 1-3 hold with pasted test output plus the section 7 result. Report limitations and unverified criteria explicitly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
