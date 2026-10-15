# Brief U2: discovery skips rows without cluster_id

## 1. Goal

Implement plan.md D7: competitor discovery never sends a SERP query for exact-match rows that carry no `cluster_id`, while those rows stay in the classification evidence. This fixes the `undefined`-cluster query bug (`scripts/run-ahrefs.ts:518-555`).

## 2. Numbered acceptance criteria

1. `groupedTopClusters` groups only rows whose `cluster_id` is a non-empty string; rows lacking it form no cluster and reach no `serpOverview` call.
2. `ClusteredAnchorRow.cluster_id` is optional (`cluster_id?: string`) in `run-ahrefs.ts`.
3. Planned test goes green: the new case in `scripts/test/ahrefs-runner.test.ts` ("runner sends no SERP query for rows without cluster_id") passes; the whole file stays green: `bun test ./.claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts` (28 tests).
4. `subroutines/analysis/competitor-discovery.md` states the same contract: unclustered exact-match rows are excluded from cluster selection and SERP queries but remain in the classified input evidence; step 4 and step 6 name `analysis/clustered-anchors.json` as the JSON the runner reads.

## 3. Read-first list

- `scripts/run-ahrefs.ts:150-160` (`ClusteredAnchorRow`), `:518-533` (`groupedTopClusters`), `:535-560` (`competitorDiscovery`), `:683-712` (`runOperation`, `main`).
- `scripts/test/ahrefs-runner.test.ts:567-595` (the new case — do not edit) and `:509-565` (neighboring discovery tests).
- `subroutines/analysis/competitor-discovery.md` (Procedure steps 4, 6, Verification).
- This skill's `ponytail.md`.

## 4. Change list and needed interfaces

Owns only: `scripts/run-ahrefs.ts`, `subroutines/analysis/competitor-discovery.md`.

Code: make `ClusteredAnchorRow.cluster_id` optional; in `groupedTopClusters`, skip any exact-match row without a non-empty `cluster_id` before grouping (do not key a `Map` on `undefined`). Keep every other behavior: exact-match bucket filter (`"exact-match"` and `exact_match` aliases stay), refdomain sum, top-five slice, `queried_keyword` tie-break.

Doc: in `competitor-discovery.md` update (a) `clustered_anchors` input description + step 6 invocation text to name `analysis/clustered-anchors.json` produced by `rebuild-analysis-inputs.ts` (the input to `--clustered-anchors-json`); (b) step 4 and the Verification list to state rows without `cluster_id` are skipped for SERP selection and remain in the input evidence; (c) the `source_clusters` prose already tolerates unclustered rows — do not restructure the doc.

## 5. Do-not, reasons and exceptions

- No edits to test files, fixtures, `rebuild-analysis-inputs.ts`, `pull-rebuild.ts`, other subroutine docs, `smoke-promotion.ts`, or `package.json` — other units own them; return a mismatch instead.
- Do not change SERP request shape, filters, cohort logic, or manifest write paths — out of scope.
- If the fix needs more than the filter + optional type (e.g., the runner crashes elsewhere on missing `cluster_id`), that is evidence of a deeper bug — fix at the shared function per ponytail, but if the contract itself is wrong return a mismatch.

Restated: only the two owned files; conflicts return as a mismatch with evidence.

## 6. Ordered steps

1. Read the listed files.
2. Edit `run-ahrefs.ts`: optional `cluster_id`, filter in `groupedTopClusters`.
3. Edit `competitor-discovery.md` per section 4.
4. Run `bun test ./.claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts` — all green.
5. Commit `fix(backlink-discovery): skip SERP queries for rows without cluster_id`.

Advisory size: 2 files, under 15 turns.

## 7. Commands

Worktree: this checkout. Install first:
`flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`

Planned test (authoritative): `bun test ./.claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts`
Changed-test command: `AKROGON_BASE=92b9f313162b73f26b369313bebe09d8449ab2c9 bun run test:changed` — run once at the end after the planned test is green (full leaf set; do not run repeatedly).

## 8. Done-when, evidence and report

New case green, whole runner file green, doc updated, one commit, changed-test output pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
