# Worker 1 report: migrate-charts

## Changed files and reasons

- `git mv decisions forks` in 12 directories: 8 under `issues/chart/*/` and 4 under `issues/closed/*/chart/`. Plan D3 said 11 (handoff-contract-gaps lacked one at plan time); it gained `decisions/` on main since — the same drift D1 sanctions for its 0/0→6/6 count. Brief's count of 12 was correct.
- 12 `CHART.md` files: `## Decisions So Far`→`## Forks taken`, `## Open Decisions`→`## Forks open`, `## Not Yet Specified`→`## Fog`, `## Out Of Scope`→`## Off route`, and `](decisions/`→`](forks/` (24 links across 7 files).
- 66 fork files: `## Resolution`→`## Taken`. `issues/closed/skill-lane-rebuild/chart/forks/route-source.md` has two resolution headings: `## Resolution (partial)`→`## Taken (partial)` (line 17) and a second plain `## Resolution`→`## Taken` (line 20); both rewrites are the brief's literal rules applied per heading.
- Bare `decisions/` prose references (list items, parentheticals, slot/fork body mentions) left verbatim per D4/D6.
- Total: 78 files touched (12 M + 66 RM), 139 insertions / 139 deletions, all under `issues/chart/` or `issues/closed/*/chart/`. No commits.

## Tests run

`AKROGON_BASE=d873a5e8b bun run hooks:parity && bun run contracts:verify` — 13/13 parity tests pass; contracts: ok (pre-existing warnings in test-audit-backlink-portfolio subroutine frontmatter, unrelated).

### Criterion 1

```
$ find issues/chart issues/closed -type d -name decisions
(no output)
```

### Criterion 2

```
$ grep -rlE "^## (Decisions So Far|Open Decisions|Not Yet Specified|Out Of Scope|Resolution)" issues/chart issues/closed/*/chart
(no output, exit 1)
```

### Criterion 3 — after-capture

```
$ akrogon status --charts
framework
  CHART                         TAKEN  FOG  STAGE       AGE
  client-review-integrations    0/0    0    handed off  1d
  framework-update-recovery     0/0    0    handed off  1d
  handoff-contract-gaps         0/0    0    empty       4m
  hooks-reports-import          0/0    0    handed off  57m
  legacy-lifecycle-residue      0/0    0    empty       1d
  legacy-scripts-machinery      0/0    0    handed off  1h
  satellite-network-operations  0/0    0    handed off  10h
  website-run-defects           0/0    0    handed off  14h
```

The `TAKEN`/`FOG` header confirms the new command is installed (D2 gate passed pre-edit). All counts read 0/0 because `akrogon` resolves the repo via `git rev-parse --git-common-dir` to the registered checkout (`config.ts:92-105`, `status.ts:297` reads `scan.repo.root`), which is unmigrated until this leaf merges — the command cannot see worktree changes. AGE values are the main checkout's CHART.md mtimes.

Worktree-side replication of the counter (`status.ts:233-247`: taken = fork files matching `/^## Taken\s*\n\s*\S/m`; fog = non-none bullets under `## Fog`):

```
client-review-integrations    5/5   fog=0
framework-update-recovery     4/4   fog=0
handoff-contract-gaps         6/6   fog=1
hooks-reports-import          8/8   fog=0
legacy-lifecycle-residue      1/1   fog=0
legacy-scripts-machinery      4/4   fog=0
satellite-network-operations  7/7   fog=0
website-run-defects           7/7   fog=0
```

Every value equals the D1 snapshot, including the sanctioned `handoff-contract-gaps` 0/0→6/6 drift. Post-merge the installed command will print these counts.

### Criterion 4

```
$ git status --porcelain | grep -vE "issues/chart/|issues/closed/[^/]+/chart/"
(no output — all 78 touched paths in scope)

$ git diff HEAD | grep -E "^[+-]" | grep -vE "^(\+\+\+|---)" | grep -vE "^[+-]## |^[+-].*\]\((decisions|forks)/"
(no output — every changed line is a ## heading or a ](decisions/→](forks/ link)
```

## Known limitations

- `akrogon status --charts` cannot produce a nonzero after-capture from a worktree; it reads the registered checkout. Criterion 3's intent is verified by the replicated counts above.
- Plan's open limitation stands: `requireCodeOnly` (`akrogon/src/phase.ts:157`) rejects an all-`issues/` diff at the implement→check.review transition; needs the akrogon-side exemption.
- `contracts:verify` emits pre-existing warnings for `test-audit-backlink-portfolio` subroutine frontmatter; unrelated to this leaf.

## Unverified criteria

- Criterion 3 partially: header and chart list verified live; counts verified by replication, not by the command's own output, for the structural reason above. All other criteria verified with pasted output.
