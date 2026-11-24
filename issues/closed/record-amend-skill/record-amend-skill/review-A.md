# Review A: record-amend-skill

Base `79ddb36cf2`, reviewed head `7ab0952bb` (product `ff273ac62` + two trailer-only commits `a1884ec2b`, `7ab0952bb`; test commits `2efc6530`, `c0650a18a`).

## Judged against

Plan decisions D1–D13, brief criteria 1–5, design exclusions (create lane unchanged, Bash-writes limit, unbound match, no consent record). Diff: 10 files, +481/−7.

## Findings

### Fixes — none found.

### Nits

- **N1 (test wording coupling).** `admin-amend-business-records.test.ts` `expect(skill).not.toContain('Write,')` would go red on an innocent rewording (`Read, Write, Edit`). Deferred: it does not fail today; promote only if the contract moves to parsed frontmatter assertions.
- **N2 (doc coverage).** `SKILL.md` names the `still_stating:` log key as `still_stating` and the amended list `amended:`; both are instruction prose the reviewer reads (criterion 5 record), not schema-enforced keys. Deferred by design: the worker's log is the model's record.

### Model-choice reading (plan D13)

Criterion 5's prose and the amend worker's search/wording are model choices — read, not counted. `SKILL.md` states `inputs.amends` shape, Edit-only, search scope (business folder, unit specs, `meta-mapping.md`, writer pages) and the reason-bearing `still_stating` list; `halt.md` states the dispatch trigger and no-other-dispatch-live. Acceptable; no named harm.

## Evidence

- `akrogon verify` receipt: `verify cheap: 0`, leaf `ff273ac62` green (`implementation/check-cheap-1795356526751`).
- `bun test ./.claude/hooks/tests/admin-amend-business-records.test.ts` → 9 pass (`check-amend-tests-final`); c1 dispatch 0 + Edit 0, c2 four denials + terminal info-gathering Write denial, c3 lane Edit/Write denials, c4 `handoff-amend-decision-invalid` naming `amends[0]`, c5 manifest/docs statements.
- `bun test ./.claude/hooks/tests/business-record-lane.test.ts` → 11 pass (`check-lane-final`).
- Adjacent consumers rerun this pass: `business-record-lane-resume` 1 pass, `analytics-record-update` 3 pass, `business-record-lane-delivery`+`business-read-guard` 5 pass (kept logs `check-review-b-*`).
- `bun .claude/hooks/tests/scan-context-loading.ts --check` → 0; `bun run hooks:typecheck` → 0; `bun .claude/hooks/scripts/scan-skill-shape.ts` → compliant=101 failures=0; `bun run contracts:verify` → ok (pre-existing warnings unrelated).
- Branch order verified: `matchAmendBusinessOutput` checked before `matchDeclaredBusinessOutput`; amend windows carry `business_paths: []`, so Write/create paths never open; `from-client/` denies before the amend branch; `agentId` gate keeps the main session out; `amend` branch denies missing files and Writes terminally.

## Doc check

Changed docs: `halt.md` (runbook line, behavior verified), `handoff-schema.md` (exception row, verified), `context-loading-coverage.md` (generated row). Docs describing changed behavior opened: `.claude/skills/AREA.md` names the lane's scripts — the amend skill ships none, no false claim. No `AREA.md` in the diff; `skill-dependencies.yaml` needs no entry (no consumed produced inputs). No documented behavior changed beyond the intended dispatch/Edit lane.

## Verdict

`ready`. Requesting merge.
