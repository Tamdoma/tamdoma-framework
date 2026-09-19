# Report fix-1: fetch-docs stale inputs manifest + two nits

All criteria verified; repro output and command results pasted.

Changed files and reasons:
- `.claude/skills/arch-create-analytics-config/subroutines/api/fetch-docs.md` — removed stale `inputs:` frontmatter block (F1: `container_type`, `tracking_spa_mode`, `consent_mode` were flatMapped into the effective handoff manifest); updated frontmatter `description:` and `## Input` table to the declared `docs:` list behavior (N2).
- `.claude/skills/dev-assemble-batch/SKILL.md` — reworded lookup-turn trigger to a checkable condition (worker cannot answer from injected context: declarations, libraries, subroutine docs); dropped "preloaded parent evidence" phrasing (N1).

Tests run:
- Repro one-liner (`validateHandoffSchema` on minimal `arch-create-analytics-config` direct handoff, route `default`, filtered to `container_type|tracking_spa_mode|consent_mode`) — output `[]`, no missing-required-input errors.
- `AKROGON_BASE=a948138732f0c8d081eed63481e58aac7e474b2c bun run hooks:parity` — 17 pass, 0 fail.
- `AKROGON_BASE=a948138732f0c8d081eed63481e58aac7e474b2c bun run contracts:verify` — `contracts: ok` (only pre-existing `test-audit-backlink-portfolio` malformed `outputs_written` warns).
- `bun run hooks:selftest` — 1500 pass, 0 fail, 8614 expects, 101 files.

Known limitations:
- `ponytail.md` named in the brief was not found anywhere in the worktree or framework (`find -name ponytail.md` empty, no match under `.claude/` or `issues/`); proceeded with the two-file scope per section 5.

Unverified criteria: none.

## Repro output

```
[]
```

## Command results

`bun run hooks:parity` tail:
```
 17 pass
 0 fail
 17 expect() calls
Ran 17 tests across 1 file. [941.00ms]
```

`bun run contracts:verify` tail:
```
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/diff-vs-prior-run.md has malformed outputs_written[0] (expected path + description)
... (pre-existing test-audit-backlink-portfolio warns only) ...
contracts: ok
```

`bun run hooks:selftest` tail:
```
 1500 pass
 0 fail
 8614 expect() calls
Ran 1500 tests across 101 files. [37.76s]
```

## Diff stat

```
 .claude/skills/arch-create-analytics-config/subroutines/api/fetch-docs.md | 17 ++---------------
 .claude/skills/dev-assemble-batch/SKILL.md                              |  2 +-
 2 files changed, 3 insertions(+), 16 deletions(-)
```
