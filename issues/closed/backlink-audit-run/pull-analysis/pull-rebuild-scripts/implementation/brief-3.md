# Brief U3: subroutine and blueprint docs call the rebuild code

## 1. Goal

Implement plan.md's doc surface: the five subroutine docs and the blueprint stop describing agent-implemented normalize/classify/cluster and the `backlink_pull_result` handoff, and declare the new writer outputs that `scripts/rebuild-analysis-inputs.ts` produces.

## 2. Numbered acceptance criteria

1. `subroutines/data/csv-normalise.md`: the subroutine invokes `bun .claude/skills/test-audit-backlink-portfolio/scripts/rebuild-analysis-inputs.ts --manifest <manifest_path>` and consumes its stdout `RebuildResult`; `outputs_written` declares `seo/[site_slug]/backlink-pulls/[run_id]/classification.csv`, `cluster.csv`, `analysis/shares.json`, `analysis/clustered-anchors.json`, and `[manifest_path]`; the alias map, row contracts, HALT conditions, and competitor token table are preserved verbatim as the contract the code implements (it documents the code's contract, it no longer instructs the agent to normalize by hand); a `--record-pulled-at` flag entry documents the pull-completion stamp.
2. `subroutines/analysis/anchor-classification.md`: classification is done by `scripts/lib/pull-rebuild.ts` invoked through the same entry; `outputs_written` declares `classification.csv` and `analysis/shares.json`; bucket rules, order, evidence format, confidence and spam set stay as the contract text; the "Library Invocation Contract" becomes a statement that free-text stripping is module data implementing `libraries/free-text-stripping.md`.
3. `subroutines/analysis/anchor-cluster-keywords.md`: clustering is code invoked through the same entry; `outputs_written` declares `cluster.csv` and `analysis/clustered-anchors.json`; taxonomy precedence and overlap rules stay as contract text.
4. `subroutines/phases/whole-skill-pull.md`: `backlink_pull_result` removed from `outputs`/`outputs_written`/return prose. API order becomes: target endpoint pulls → `data/csv-normalise` (rebuilds, writes target artifacts) → `analysis/anchor-classification` → `analysis/anchor-cluster-keywords` → `analysis/competitor-discovery` (reads `analysis/clustered-anchors.json`) → `data/ahrefs-competitor-pull` → `data/csv-normalise` again with `--record-pulled-at` (returns target + competitors and stamps `manifest.pulled_at`). CSV mode = single `data/csv-normalise` with `--record-pulled-at`. Purpose/description/Verification updated to "return the normalized rebuild result"; HALT conditions add the rebuild refusal propagation.
5. `subroutines/phases/whole-skill-analysis.md`: `backlink_pull_result` removed from inputs/description; step 2 becomes "invoke `bun …/rebuild-analysis-inputs.ts --manifest <manifest_path>` (no flag) and read its stdout"; steps 3–4 collapse to "consume rebuilt target and competitor pulls; classified and clustered rows are already attached — no separate classify/cluster dispatch"; remaining order unchanged.
6. `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`: API-mode pull order matches criterion 4; `backlink-pull` bullet drops `BacklinkPullResult`; Pull → Analysis section drops the `BacklinkPullResult` bullet and adds that analysis rebuilds pull inputs in memory via `scripts/rebuild-analysis-inputs.ts` from the run's raw CSVs + manifest, and that the manifest records `pulled_at` and each competitor's discovery `host`.
7. `SKILL.md` context_loading rows for the five touched subroutines stay accurate (no new/missing bindings introduced; `libraries/` bindings are unchanged since all six library files exist). `context-loading-coverage.md` is regenerated only if a context_loading row actually changes (`bun .claude/hooks/tests/scan-context-loading.ts`); do not hand-edit it.
8. No `backlink_pull_result` string remains in the skill's subroutine docs or the blueprint except inside `csv-normalise.md`'s historical contract sections where it is replaced by `RebuildResult`; a grep for `backlink_pull_result` over `.claude/skills/test-audit-backlink-portfolio/` and the blueprint returns matches only inside clearly-historical prose you intentionally keep — aim for zero matches.

## 3. Read-first list

- The five doc files themselves, `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` (:80-100, :170-195), `SKILL.md` frontmatter.
- `scripts/rebuild-analysis-inputs.ts` may not exist yet in this worktree (U1 builds it); write docs against this contract verbatim: `rebuild-analysis-inputs.ts --manifest <path> [--record-pulled-at]` → stdout = `{ target, competitors }` where each pull carries `clustered_anchors`; refusals exit non-zero with `CODE: path` on stderr; writes `classification.csv`, `cluster.csv`, `analysis/shares.json`, `analysis/clustered-anchors.json`; `--record-pulled-at` stamps `manifest.pulled_at`.
- `plan.md` D1–D6 (leaf folder).
- This skill's `ponytail.md`.

## 4. Change list and needed interfaces

Owns only: `subroutines/data/csv-normalise.md`, `subroutines/analysis/anchor-classification.md`, `subroutines/analysis/anchor-cluster-keywords.md`, `subroutines/phases/whole-skill-pull.md`, `subroutines/phases/whole-skill-analysis.md`, `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`, `SKILL.md` (only if a context row changes), `.claude/hooks/tests/context-loading-coverage.md` (only regenerated by its scanner).

Interface produced for siblings: `analysis/clustered-anchors.json` at the run root feeds `run-ahrefs.ts competitor-discovery --clustered-anchors-json` (U2 documents the consumer side).

## 5. Do-not, reasons and exceptions

- No edits to any `.ts` file, test, fixture, `smoke-promotion.ts`, `run-ahrefs.ts`, `competitor-discovery.md`, or `package.json` — other units own them; return a mismatch instead.
- Do not rewrite contract semantics (alias map, taxonomy, rules) — only who executes them changes; verbatim contract text stays.
- Do not delete the `pulled_at`/`host` narrative — criterion 6 requires the docs to state the manifest records pull completion time and discovery hosts.
- If a doc's contract contradicts the entry's shape materially, return a mismatch with the conflicting lines rather than inventing a third shape.

Restated: docs only, contract text preserved, conflicts return as a mismatch with evidence.

## 6. Ordered steps

1. Read the listed files.
2. Rewrite `csv-normalise.md` per criterion 1.
3. Update `anchor-classification.md` and `anchor-cluster-keywords.md` per criteria 2–3.
4. Update `whole-skill-pull.md` and `whole-skill-analysis.md` per criteria 4–5.
5. Update the blueprint per criterion 6.
6. Grep `backlink_pull_result` over the skill + blueprint; handle per criterion 8.
7. Commit `docs(backlink): subroutines call rebuild entry; drop backlink_pull_result handoff`.

Advisory size: 6 files, under 30 turns.

## 7. Commands

Worktree: this checkout. Install first:
`flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`

Doc sanity: `grep -rn "backlink_pull_result" .claude/skills/test-audit-backlink-portfolio/ .claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`
Changed-test command: `AKROGON_BASE=92b9f313162b73f26b369313bebe09d8449ab2c9 bun run test:changed` — run once at the end (full leaf set; do not run repeatedly).

## 8. Done-when, evidence and report

All eight criteria met, grep evidence pasted, one commit, changed-test output pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
