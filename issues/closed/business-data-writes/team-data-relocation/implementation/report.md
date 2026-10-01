# Implementation report: team-data-relocation

Delegated mode, 3 units in 2 waves. All worker worktrees removed. Lane clean, no empty commit.

## Changed files and reasons

- `.claude/workflow/skill-dependencies.yaml` (u1): `team_data_path` moved to `/.spec/workspaces/[workspace]/deliverables/development/data/team-data.json` in both fields, `producer_skill: null` kept, `shared_business_mode` dropped. Plan D1.
- `.claude/skills/_shared/subroutines/prep/parse-team-csv.md` (u1): `output_path` example moved to the `<ws>` deliverable path; Skill-subagent Invocation rule added. Sources stay in the business root. Plan D2.
- `.claude/skills/_shared/schemas/team-data.md` (u1): Purpose names the new artifact location. Plan D3.
- `.claude/hooks/tests/handoff-resolver.test.ts` (u3): stub moved to the `[workspace]` pattern; new test resolves for workspace `acme`. Plan D6.
- `.claude/hooks/tests/team-data-relocation.test.ts` (u2, new): declared-allow plus main/undeclared-deny auth tests and the old-reference scan. Plan D5, D7.

No hook source change; no `dev-build-astro/` change (path-agnostic reader, plan D4).

## Commands run with results

Wave commits cherry-picked serially onto the lane; changed tests run after each pick:

- After u1 (`107668e9f`): `bun run hooks:parity` 17 pass 0 fail; `bun run contracts:verify` ok (only pre-existing `test-audit-backlink-portfolio` warnings).
- After u3 (`02c7cb00c`): same, 17 pass 0 fail, contracts ok.
- After u2 (`92b927334`): same, 17 pass 0 fail, contracts ok.

Full suite as A (wall 1m28s):

- `bun run hooks:selftest`: 2000 pass, 0 fail, 11615 expects, 128 files, 87.68s. Includes the 4 new `team-data-relocation` tests and the new `team data path resolves from workspace deliverable path` test.
- `grep -rn "business/team/team-data.json" .claude` excluding `tests/fixtures`: zero hits.
- Same grep under `.claude/skills/dev-build-astro/`: zero hits.
- `git diff <base>..HEAD --stat -- .claude/hooks/validation .claude/hooks/infrastructure .claude/hooks/pretool`: empty.
- `git diff <base>..HEAD --name-only | grep ^issues/`: none.
- Source mentions of `shared/business/team` remain: parse-team-csv 4, team-data schema 2, yaml note 1.

Worker transcripts: see `akrogon` session logs for units u1/u3/u2; section 8 reports returned complete with commit IDs `2659791`, `2ac6cd8`, `6993959`.

## Base and head

- Base: `e9b0104bd61490c3cbe5abf4145e93412c3bdc58`
- Head: `92b92733402a87e2264c7ab171d8349deda3a9db`

## Done-criteria links

- C1 (declared allow, main/undeclared deny): `team-data-relocation.test.ts` auth tests, proven by `bun run hooks:selftest`.
- C2 (yaml `[workspace]` pattern plus resolver test): yaml entry plus `handoff-resolver.test.ts` acme test, proven by selftest plus `contracts:verify`.
- C3 (scan fails on old ref): scan test in the new file, proven by selftest; manual grep confirms zero hits.

## Known limitations

Plan's open limitation stands: existing consumer files at the old business path are not migrated; a consumer reruns the parser. Team data is now per-workspace.

## Unverified criteria

None.
