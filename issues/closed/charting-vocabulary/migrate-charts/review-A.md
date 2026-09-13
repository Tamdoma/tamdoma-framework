# Review A: migrate-charts

Base: `1b0334310` (leaf parent). Reviewed head: `03ebe7b09` — `migrate-charts: rename decisions/ to forks/, rewrite chart headings to taken/fog/off route`. Configured `AKROGON_BASE=786aead6` is stale (pre-dates the leaf's parent); the leaf commit is the reviewed unit.

## Findings

None blocking.

## Verification evidence

- V1 `find issues/chart issues/closed -type d -name decisions` — no output. Pass.
- V2 `grep -rlE "^## (Decisions So Far|Open Decisions|Not Yet Specified|Out Of Scope|Resolution)" issues/chart issues/closed/*/chart` — no output. Pass.
- V3 `akrogon status --charts` — `TAKEN`/`FOG` header confirms the new command is installed (D2 gate now passes). All counts 0/0 because `currentRepo` (`akrogon/src/config.ts:92-105`) resolves via `git rev-parse --git-common-dir` to the registered checkout, which is unmigrated until this leaf merges; the command cannot see worktree files. Verified in source, not just the worker's claim.
- Count replication in the worktree using `chartRow`'s own rule (`status.ts:238-247`, taken = `/^## Taken\s*\n\s*\S/m`, fog = non-none `## Fog` bullets): client-review-integrations 5/5, framework-update-recovery 4/4, handoff-contract-gaps 6/6 (D1-sanctioned drift), hooks-reports-import 8/8, legacy-lifecycle-residue 1/1, legacy-scripts-machinery 4/4, satellite-network-operations 7/7, website-run-defects 7/7 — all equal the D1 snapshot. Post-merge the command will print these.
- V4 `git show 03ebe7b09` — 78 files, 139+/139-, every path under `issues/chart/` or `issues/closed/*/chart/`; every changed line is a `## ` heading or `](decisions/`→`](forks/` link (empty filtered diff). No `](decisions/` links remain anywhere under the chart roots.
- Spot checks: `client-review-integrations/CHART.md` headings and `](forks/` links correct; `skill-lane-rebuild/chart/forks/route-source.md` has `## Taken (partial)` (line 17) and a second `## Taken` (line 20) — both literal rule applications, correct.
- Blocking checks: `bun run hooks:parity` 13/13 pass; `bun run contracts:verify` ok (pre-existing `test-audit-backlink-portfolio` frontmatter warnings, unrelated).
- Worktree clean; commit on leaf branch. No AREA.md files in diff. `debate: no` — no positions/rebuttal expected.
- Plan's open limitation (`requireCodeOnly` rejecting `issues/` diffs) is resolved: B's `implement → check.review` transition succeeded, so the akrogon-side exemption landed.

## Nits

- N1: criterion 3's count evidence is replication-based rather than the command's own output. Structural, not a defect — the command reads the registered checkout by design; the worker documented this and replicated with the counter's own regex. Post-merge output is the real check.
- N2: `legacy-lifecycle-residue` dropped off the live `status --charts` list between the worker's capture and this review (chart activity on main). The worktree still migrates it; drift is on main, not in this diff.

## Verdict

ready — all four done-criteria verified; the only caveat (N1) is structural and self-resolving at merge.
