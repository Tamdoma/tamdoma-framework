# Review A: plural-residue-guard

- Base: `8cc26fbafc4a593f122cc38fa28172125f7bed87`
- Reviewed head: `760ba6e1b` (`plural-residue-guard: blocking plural_residue scanner rule over full skills markdown walk`)
- Debate artifacts: none (`debate: no` leaf; nothing to integrate)

## Verification evidence

- `bun test ./.claude/hooks/tests/scan-skill-shape.test.ts` → 56 pass, 0 fail (includes T44-T47 and the T-LIVE `plural_residue` assertion).
- `bun run skills:scan` → exit 0, `Summary: compliant=79 exempt=0 failures=0 shape_findings=0 regressions=0 orphans=0` (criterion 4).
- `bun run hooks:typecheck` → exit 0 (criterion 5).
- `AKROGON_BASE=8cc26fbaf… bun run hooks:parity` → 13 pass, 0 fail; `bun run contracts:verify` → `contracts: ok` (pre-existing `outputs_written` warnings in `test-audit-backlink-portfolio`, unrelated).
- `bun run hooks:selftest` → 1350 pass, 0 fail.
- Checksums: `sha256sum` of `tests/scan-skill-shape.test.ts` matches `checksums.json:159` (`f9043963…`); the unrelated `validate-handoff-schema.ts`/test hash updates in the diff also match current file contents — regeneration output, not stale entries (criterion 7).
- AREA.md check: no `AREA.md` files in the diff; nothing to enumerate.
- Live-tree grep: `markdownFiles` has no remaining references; `_template`/`_shared`/`_principles`/`_fixtures` all fail `SKILL_NAME_PATTERN` (`/^(admin|arch|cast|design|dev|meta|test|write)-[a-z0-9-]+$/`), so they classify as non-skill owners per D2.

## Findings

### Fix

None.

### Nits

- N1 — `checksums.json` diff carries hash updates for `validation/validate-handoff-schema.ts` and `tests/validate-handoff-schema.test.ts` plus ordering moves, none of which this leaf touched. Verified as correct regeneration output (hashes match current contents), so it is noise, not a defect.
- N2 — `checkLeafStatic` retains a duplicated `if (line.includes('Agent('))` block that double-reports the same finding. Pre-existing at base, only re-indented by the `makeFinding` signature change; out of scope to fix here.

## Verdict

`ready` — all seven acceptance criteria verified with live evidence; no Fix-level defects.

## Merge evidence (slot A)

- Rebase onto `origin/main` (`8cc26fbaf`): already up to date, no conflicts.
- Post-rebase checks on `760ba6e1b`: `hooks:parity` 13/13, `contracts:verify` ok (pre-existing `outputs_written` warnings in `test-audit-backlink-portfolio`, unrelated), `test_changed` (`AKROGON_BASE=8cc26fbaf`) green, `hooks:selftest` 1350/1350.
