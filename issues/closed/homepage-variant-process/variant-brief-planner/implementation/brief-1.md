# Brief 1: hook `at_most_one` mode

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/variant-brief-planner`. Run all commands from there.

## 1. Goal

Add the `at_most_one` one_of mode to the handoff validator (plan D6, brief C17 hook half). 0 or 1 present keys pass; 2 present fail.

## 2. Numbered acceptance criteria

1. `OneOfGroup` mode union in `.claude/hooks/types/contracts.ts` includes `at_most_one`.
2. `ALLOWED_ONE_OF_MODES` accepts it and `validateOneOfGroups` rejects both-keys with `Invalid one_of group (at_most_one): expected at most one of [reference_site_path, reference_url], got 2` (plus existing description suffix behavior).
3. New test `.claude/hooks/tests/validate-handoff-schema-at-most-one.test.ts` covers both-keys rejected, one-key accepted, no-keys accepted, and exits 0.
4. `exactly_one` and `any_of` behavior unchanged (existing suite green).

## 3. Read-first list

- `.claude/hooks/types/contracts.ts` (~line 23), `.claude/hooks/validation/validate-handoff-schema.ts` (~lines 111, 637-683)
- `.claude/hooks/tests/validate-handoff-schema.test.ts` (~lines 1234-1381) as the pattern to copy for one_of tests
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the index only for a gap in this list.

## 4. Change list and needed interfaces

- `contracts.ts`: `mode: 'any_of' | 'exactly_one'` becomes `mode: 'any_of' | 'exactly_one' | 'at_most_one'`.
- `validate-handoff-schema.ts`: add `'at_most_one'` to `ALLOWED_ONE_OF_MODES`; add a branch mirroring the `exactly_one` branch: `if (presentCount > 1) errors.push('Invalid one_of group (at_most_one): expected at most one of [${keys.join(', ')}], got ${presentCount}${desc}')`.
- New test file: `bun:test` only; import the module's exported validators the same way the existing test does; three cases minimum (both/one/none).
- No other interface: callers pass manifests through unchanged.

## 5. Do-not, reasons and exceptions

- Do not change `exactly_one`/`any_of` semantics or messages: existing manifests depend on them. Exception: none.
- Do not touch other validators or hook rules: this unit is one mode only. Exception: a revised brief from B.
- Do not add dependencies: stdlib + existing imports suffice. Exception: none.
- Do not widen scope or interfaces on mismatch: return a mismatch with evidence to B instead. Exception: a revised brief from B authorizing the change.
- Reasons restated: behavior stability for existing manifests, minimal diff, no new supply chain; exceptions restated: none, except B's revised brief.

## 6. Ordered steps

1. Test first: write the new test file for criterion 3, run it, paste red evidence (mode rejected as malformed). (File: new test; criterion 3.)
2. Edit `contracts.ts` union. (File: contracts.ts; criterion 1.)
3. Edit `validate-handoff-schema.ts` allowlist + branch. (File: validator; criterion 2.)
4. Re-run the new test, paste green. (Criterion 3.)
5. Run section 7 command, paste result. (Criterion 4.)

Advisory size: about 3 files, under 10 turns; work clearly beyond it returns a mismatch with evidence.

## 7. Commands

```bash
export AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c
bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted red/green test output and section 7 output. No end-to-end artifact. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
