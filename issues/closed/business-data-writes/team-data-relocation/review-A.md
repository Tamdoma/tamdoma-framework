# Review-A: team-data-relocation

Blind initial review (slot A). No debate artifacts on this `debate: no` leaf, as expected.

- Base: `e9b0104bd61490c3cbe5abf4145e93412c3bdc58`
- Reviewed head: `92b92733402a87e2264c7ab171d8349deda3a9db`
- Worktree clean at the reviewed head; 5 files changed, no `issues/` files on the branch.

## Coverage

- D1: yaml entry has the `[workspace]` pattern in both fields, `producer_skill: null`, no `shared_business_mode`. Matches.
- D2: `parse-team-csv.md` moves only the `output_path` example and adds the Skill-subagent Invocation rule; frontmatter keys unchanged; sources stay. Matches.
- D3: `team-data.md` Purpose names the new artifact location; source example and grep commands unchanged. Matches.
- D4: no `dev-build-astro/` edit; independent grep for the old literal there returns zero hits. Matches.
- D5: new test proves declared-allow plus main-deny plus undeclared-deny at the concrete `acme` path with workspace set. Matches.
- D6: resolver stub uses the new pattern with no mode; new test asserts RESOLVED plus the concrete value; services AMBIGUOUS test untouched. Matches.
- D7: scan walks `.claude/`, skips fixtures plus self, concatenates the needle, reads only doc/code extensions. Matches.
- D8: hook source diff empty; no bypass; no migration. Matches.
- Design exclusions hold: no business-root rule change, no consumer migration, CSV and fact files stay operator-owned.

No AREA.md in the diff. Changed behavior is documented by the two edited doc pages in the diff itself; no other page describes the moved path, and the dev-build-astro reader takes the path from the handoff. No stale documented behavior.

## Verification evidence

- Report: `bun run hooks:selftest` 2000 pass 0 fail across 128 files; parity 17/0 after each pick; `contracts:verify` ok.
- Review rerun on this checkout: `team-data-relocation.test.ts` 4/0, `handoff-resolver.test.ts` 88/0, `contracts:verify` ok.
- Independent grep for `business/team/team-data.json` under `.claude` outside fixtures: zero hits.

## Findings

None. No Fix, no Nit.

## Verdict

`ready`
