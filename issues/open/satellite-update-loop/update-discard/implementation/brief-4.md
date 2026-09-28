# Brief 4: registry, help, runbook, test wiring

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/update-discard`. Plan (read-only): `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-update-loop/update-discard/plan.md`.

## 1. Goal

Implement plan step 9 and the plan's docs list: register the new skill everywhere the framework enumerates satellite admin skills, update help and runbook rows, and wire the new test suite into `framework:verify:core`. Decision D10. Briefs 1-3 (code plus tests) are landed; change no behavior here.

## 2. Numbered acceptance criteria

1. `satelliteSkillNames` and `satelliteAliases` in test-satellite-network-blueprint.ts include the discard skill and alias, and `bun run test:satellite-network-blueprint` passes.
2. The help SKILL.md lists `/satellite-discard` in Commands and names discard in its description; the runbook Commands table gains a one-line discard row and one-line 0.4.0 notes on the reject and approve rows, all matching the landed code exactly.
3. package.json gains `test:satellite-update-discard` (`bun test ./.claude/skills/admin-satellite-discard/test/`, keeping the `./` prefix) appended to the `framework:verify:core` chain, and the new suite passes through that script name.
4. `skills:scan`, `contracts:verify` (regenerating `skill-dependencies.yaml` via `bun run generate:deps` only if it reports stale), `skills:typecheck`, and the new suite all pass.

## 3. Read-first list

- plan.md D10 and the docs list
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` (the two arrays near the top)
- `.claude/skills/admin-satellite-help/SKILL.md`
- `.claude/workspaces/seo/satellite-network/runbook.md` (Commands table)
- `package.json` (`test:satellite-*` scripts and the `framework:verify:core` chain)
- `.claude/skills/admin-satellite-discard/SKILL.md` (landed wording to mirror)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

- test-satellite-network-blueprint.ts: append `'admin-satellite-discard'` to `satelliteSkillNames` and `'satellite-discard'` to `satelliteAliases`; no probe changes.
- admin-satellite-help SKILL.md: add the `/satellite-discard` Commands bullet and the word discard to the description's command list.
- runbook.md: add `| `/satellite-discard` | discard_update | Open update entry, no pending deploy, no pre-gate v2 run | Restored artifacts, reconciled site entry |`; extend the reject row's Writes cell with `, or 0.4.0 intent plus discard receipt` and the approve row's with `, or --from-recorded-intent` only if those exact strings fit the table, else the shortest true equivalent.
- package.json: add the test script and append `&& bun run test:satellite-update-discard` to the `framework:verify:core` chain tail.
- No production code changes; no new tests.

## 5. Do-not, reasons and exceptions

- Do not change any script behavior or test expectation; this unit is wiring and words only, because briefs 1-3 already proved behavior green. Exception: a revised brief from B.
- Do not reword landed SKILL.md files beyond the listed rows; the words must match the code, because help and runbook drift causes operator errors. Exception: a revised brief from B.
- Do not hand-edit `skill-dependencies.yaml`; the generator owns it, because manual edits go stale on the next regeneration. Exception: a revised brief from B.
- Do not edit `issues/` anywhere or commit; B owns artifacts and the branch. No exception.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Reasons restated: behavior stays proven-green, words stay code-true, generated files stay generated, artifacts stay with B. Exceptions restated: only a revised brief from B, and never for `issues/` edits or commits.

## 6. Ordered steps

1. Registry arrays (criterion 1): add the two entries, run the blueprint test until green. (~1 file, under 5 turns.)
2. Help plus runbook (criterion 2): add the rows, reread each against the landed code for exactness. (~2 files, under 5 turns.)
3. Package wiring (criterion 3): add the script and chain entry, run the new suite through the script name until green. (~1 file, under 5 turns.)
4. Scans (criterion 4): run `skills:scan`, `contracts:verify` (plus one `generate:deps` only if stale), `skills:typecheck`, and the suite until all green. (Under 5 turns.)
5. Run section 7 and paste results.

## 7. Commands

```sh
export AKROGON_BASE=d72d70c2fe50b9c3add18a46d9d0731a4b35a96f
bun run hooks:parity && bun run contracts:verify
```

Targeted checks for this unit (not the full suite): `bun run test:satellite-update-discard`, `bun run test:satellite-network-blueprint`, `bun run skills:scan`, `bun run contracts:verify`, `bun run skills:typecheck`.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted command results. Large logs go to `/tmp/update-discard-brief4-*.log`, never into the repo.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitation or none known>
Unverified criteria: <criterion and why, or none>
