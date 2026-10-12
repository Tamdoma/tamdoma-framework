# Promotion layout, merged notes

Read 2026-10-12 at main 1b8d3a437. R = `seo/[site_slug]/backlink-pulls/[run_id]/`, S = `.claude/skills/test-audit-backlink-portfolio/`.

## Q1 options
- Explicit source-to-destination map, writers stay, flat nine-file destination unchanged (A,B). Reason: the flat pack is the prior-state store (`S/subroutines/analysis/diff-vs-prior-run.md:52`); fixing the one reader avoids relocating evidence used by analysis and disavow. Cost: exact pairs declared in promote-deliverable and the blueprint Analysis -> Review handoff (`backlink-portfolio-audit.md:187`), paired with writer `outputs_written` under systemic 2a, not a new registry (A,B). `ahrefs-spam-signals.md:18` gets the full bound prefix without moving the file (A,B).
- Move writers to root: rejected, changes three writers and their readers, still a mixed folder (A,B).
- Copy root aliases before promotion: rejected, duplicate sources can disagree (B).
- Promote the whole folder: rejected, leaks disavow and framework state (A,B).
- Ignore `analysis/**` when reading sources: rejected, hides mapped inputs (A). B treats `analysis/` as a non-promoted subtree in source inventory while reading its mapped files explicitly (B).

Map today: report-team.md, report-client.md, findings.json, competitor-benchmark.csv at R; diff.json and link-grades.json at R/analysis/; toxic-links-summary.json at R/raw/; classification.csv and cluster.csv have no writer, owned by pull-handoff (A,B).

## Where slots differ: the unknown-file check (step 9, `promote-deliverable.md:80`)
- (A) Replace the runtime directory listing with a before-merge declaration check: every analytical output the skill declares is mapped or explicitly excluded. Removes the class: no future bookkeeping file can trip it.
- (B) Keep a runtime refusal of unexpected top-level files, recognizing `analysis/` and `raw/` as subtrees, the existing exclusions, and the two bookkeeping names `unit-outcomes.json` and `unit-outcomes.json.lock` (`_shared/scripts/unit-outcomes.ts:531-558`, owned by phase-outcomes). Checked before touching the destination (systemic 4a).

## Q2
Derive R as the parent of the manifest path after the merged resolver validates it against recorded site_slug and run_id (`resolve-run-identity.ts:148-162`); no stored run_root (A,B). `init-run-manifest.ts:75-98` writes no run_root; `run-ahrefs.ts:211-213` already uses `dirname(manifestPath)` (B). Mostly a reader correction after the merged work (A,B).

## Evidence
better-than-training, repo source above, 2026-10-12 (A,B). `smoke-promotion.ts:301-335` fabricates all nine at the root and the run_root, so it proves nothing about writer paths (A,B). Promotion is an inline prose procedure run from `whole-skill-review.md:42`; the smoke helper is the only code implementation (A,B).

## Pitfalls
- Mixed destination on interruption: existing staging and rollback contract kept (A).
- Map green without real writers: proof on upstream-produced outputs, no hand-added files; include bookkeeping coexistence, missing-source refusal, unchanged source bytes, rollback, and a second audit consuming the first pack (A,B).
- dirname accepts the wrong run: reuse resolver validation; a path/record mismatch refuses with target unchanged (B).
- Overlap with framework shared promotion: phase-lifecycle's promotion-without-git owns `.spec/shared` root moves; this skill only copies nine files (B).

## Open questions
- Should promotion become a script so the map and rollback are executed code, not agent instructions? (A)
- Who brings the prior-pack reader's required reads into agreement with the pack? Prose leaves them unspecified, the fixture requires five (`verify-diff-fixture.py:12-13,161-195`) (B).
- Prior-disavow discovery parses run folder names as ISO-8601 (`disavow-tail-build.md:213-217`), but the merged resolver now mints timestamp names with a random suffix (`resolve-run-identity.ts:109-112`); Date.parse returns NaN for both old and new samples (B, read-only check). Belongs to disavow-scope.
