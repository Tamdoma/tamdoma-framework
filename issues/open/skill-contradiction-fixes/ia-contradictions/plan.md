# Plan: ia-contradictions

Scan `.claude/skills/arch-create-ia/` for contradictions, stale facts and wrong facts; classify every candidate (true, look-alike, unsure); fix each true in-scope row in its own commit; record everything else in the implementation report.

## Decisions

- D1 — No debate ran (`debate: no` in state.yaml). Plan derives directly from brief.md, design.md and the live skill files.
- D2 — Three separate subagent roles, per design: a **proposer/scanner** (finds candidates, quotes both sides, proposes class and side), a **judge** (picks a side blind on every candidate — its agreement rate on evidenced rows is its score), and a **second agent** (accepts or rejects with a typed reason; re-reads dated sources for stale facts). Neither judge nor second agent proposed any row.
- D3 — Scan order: re-class C3, C4, C6, C7 against live files first (CHART.md says they may be look-alikes), then C1, C2, C5, C8, then the stale rows, then a full read of all 35 markdown/kit files for unlisted candidates. The report also records how many of the known rows the scan re-found (miss-rate, G4).
- D4 — Decision order per row, per contradictions fork: evidence first (code, test, confirmed same-field consumer, dated source, computation); no-evidence rows go to the judge, second agent accepts with typed rejection (breaks a named reader → row becomes evidenced for the other side; not the same case → unsure, no change; real tie → count rule). "Newer wins" is off.
- D5 — Tie count rule: count each side's occurrences in the text injected for the arch-create-ia route, i.e. the skill's injected file set (`.claude/hooks/tests/context-loading-coverage.md:32` lists it). Equal counts: judge's pick stands. Tie fixes commit with prefix `k4-tie:`; judged policy picks commit with `k4-policy:`.
- D6 — One commit per true row, subject names the row (e.g. `fix(arch-create-ia): C2 pillar length`, `k4-policy: C7 …`, `k4-tie: …`). The commit changes every in-scope occurrence of the losing side; afterwards the skill states only the chosen side.
- D7 — Hard boundaries, never edited by this leaf: the SKILL.md `description:` value (scope 4a), `kit/contracts.md` "pageType Values" block and the pageType column of the five `kit/architecture-template-*.md` files (owned by pagetype-forms), every file outside `.claude/skills/arch-create-ia/`. A row whose correct side requires touching an excluded line is recorded in the report as blocked/seed, not fixed.
- D8 — Stale facts (S1 arch-create-ia lines `libraries/ecommerce-ia-guide.md:227,237-238`; S2 `libraries/product-page-guide.md:21`): fixed only after the dated Google quote is confirmed. The second agent re-reads the primary source via fetch — Google Search Central pagination page and SEO Starter Guide, both updated 2025-12-10 — and the verbatim quote plus date goes in the report. No confirmed quote → row stays un-fixed, recorded. This fetch is the only outside call; it serves done-criterion 4, not verification.
- D9 — Test surface: readers inside `hooks/tests` are contracts-verify, handoff-resolver, inject-context, render-ready-core, write-lane-reachability. Fixes are prose/template edits; a test or fixture changes only under the K4 two-direction proof (old test fails on new text, new test fails on old text, both commands recorded, and case/assertion/fixture counts do not shrink). No vanity tests for prose-only fixes.
- D10 — Baseline: the worktree has no `node_modules` (lesson 2026-10-05: global cache masks it). Run `bun install` first, then the four proof commands at base and record results in the report. A check already red at base is recorded, not fixed; the leaf must not make any check worse than its base result.
- D11 — Unused-looking text stays and is recorded for K11 (design round 5, 2a). Byte-stable client-facing text (deliverable skeletons, template lines copied into output) may change only as the row's named replacement, and each such line is listed in the report (scope 3a).
- D12 — All leaf artifacts (scan record, row decisions, report) are written under the leaf folder in the authoritative checkout (`issues/open/skill-contradiction-fixes/ia-contradictions/`), never the worktree's `issues/` tree (lesson 2026-09-13).

## Read-first

- `brief.md`, `design.md` (this leaf folder) — done-criteria, leaf architecture, exclusions.
- `issues/chart/skill-model-rewrite/CHART.md` "Contradictions found" / "Stale facts found" — C1-C8, S1, S2 row definitions.
- `issues/chart/skill-model-rewrite/slots/contradictions-merged.md` — G4 miss-rate note, G10/G11.
- `.claude/skills/arch-create-ia/SKILL.md`, `kit/contracts.md`, `kit/quickref.md`, `kit/process-*.md`, `kit/architecture-template-*.md`, `subroutines/**`, `libraries/**` — the scan surface (35 files).
- `.claude/hooks/tests/context-loading-coverage.md:32` — injected file set for the count rule.
- `learnings/history/2026-10-05-leaf-worktree-needs-bun-install.md`, `learnings/history/2026-09-13-leaf-artifacts-authoritative-checkout.md`.

## Interfaces

- `bun install`, `bun run hooks:parity`, `bun run contracts:verify`, `bun run hooks:selftest`, `bun run skills:scan` (package.json scripts, run in the worktree).
- `git -C <worktree> log/diff/commit` for per-row commits and occurrence greps.
- WebFetch to the two Google Search Central pages (D8) — only outside call.
- Subagent dispatch for proposer, judge, second agent (D2).

## Waves

| Wave | Unit | Work | Owns | Shared resource | Prereq |
|------|------|------|------|-----------------|--------|
| W1 | U1 scan | Re-class C3/C4/C6/C7; classify C1/C2/C5/C8, S1-lines, S2; full-file sweep for more candidates; write `implementation/scan-record.md` | leaf `implementation/` artifacts | worktree (read-only) | — |
| W1 | U2 baseline | `bun install` if needed; run four proof commands at base; append results to scan-record | leaf `implementation/` artifacts | worktree (read-only) | — |
| W2 | U3 decisions | Judge blind picks all candidates; second agent accepts/rejects + confirms S-quotes via fetch; write `implementation/row-decisions.md` (class, side, evidence or judge record, typed rejections, judge score) | leaf `implementation/` artifacts | Google pages | U1 |
| W3 | U4 fixes | One commit per confirmed true row, all in-scope occurrences; commit `implementation/` artifacts stay in leaf folder only | `.claude/skills/arch-create-ia/**` (minus D7 exclusions) | worktree git | U3 |
| W4 | U5 report+verify | Re-run four proof commands at head; diff-vs-base check; write `implementation/report.md` (scan record, row records, seeds, byte-stable list, K11 list, base/head checks, commit list) | leaf `implementation/report.md` | worktree git | U4 |

W3 and W4 stay single units: rows share files (contracts.md, templates, site-tree-diagram.md appear in multiple rows), so parallel fix workers would collide on the same paths and interleave commits.

## Verification

| Criterion | Proof | Failure caught | Size | Rerun trigger |
|-----------|-------|----------------|------|---------------|
| 1 scan record | report holds every candidate with both sides quoted file:line, class, and evidence/judge record | skipped rows, unclassed rows, missing evidence | seconds | any row added/edited |
| 2 true rows fixed, one commit each | `git log --oneline <base>..HEAD` one commit per true row; grep losing-side text in scope = zero hits | partial fix, bundled commits, surviving occurrences | seconds | any fix commit |
| 3 look-alike/unsure/outside rows untouched | `git diff --name-only <base>..HEAD` ⊆ `.claude/skills/arch-create-ia/` minus excluded lines; no diff on look-alike/unsure text | scope creep | seconds | any fix commit |
| 4 S1/S2 dated quote confirmed | report holds verbatim Google quote + date + second-agent confirmation before the fix commit exists | unevidenced stale fix | seconds | S-rows touched |
| checks not worse | base vs head results of the four proof commands | regression | minutes | head run |

## Restart boundaries

After `scan-record.md` written; after `row-decisions.md` written; after each per-row commit; after `report.md` written.

## Doc impact

Only files inside `.claude/skills/arch-create-ia/` change, one line per row in the report; no agent or human doc outside the skill is affected.

## Open limitations

- C3's CHART note claims live templates use SECONDARY for About, but `architecture-template-physical-location-business.md:41`, `architecture-template-service-area-business.md:43` and `site-tree-diagram.md:64` show `CUSTOM` — the scan must resolve against live files, not the note.
- If a Google fetch fails or the quote does not confirm, the S-row is recorded unfixed (criterion 4's "only with" clause), which the report must state explicitly.
- A true row whose only correct fix touches pagetype-forms-owned lines stays unfixed and is recorded as blocked (D7).
