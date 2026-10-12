# Q1/Q2 notes, Slot A

Read 2026-10-12 at main 1b8d3a437 (audit-dispatch-contracts merged). Pick formed before reading B's notes.

## Q1 pick: explicit source-to-destination map, writers stay
Promotion keeps the flat nine-file destination (prior-run reader `diff-vs-prior-run.md:52-55` reads it, so it must not move) and gains one map: each of the nine artifacts names its source path equal to its writer's declared `outputs_written`. Writers keep their paths: `analysis/diff.json` (`diff-vs-prior-run.md:25`), `analysis/link-grades.json` (`ahrefs-spam-signals.md:18`, still an unbound relative path), `raw/toxic-links-summary.json` (`toxicity-tiering.md:25`), root reports and `competitor-benchmark.csv` (`render-team-report.md:47`, `render-client-report.md:48`, `competitor-benchmark.md:22`). The map entries for `classification.csv` and `cluster.csv` take the writer paths pull-handoff settles.
Reason: changes one reader instead of three writers and their internal readers; the pairing check (systemic 2a) makes drift between map and writer declarations fail before merge.
Cost: a contract check that every map source equals a declared writer output; `ahrefs-spam-signals.md:18` must become a bound `seo/[site_slug]/backlink-pulls/[run_id]/...` path.

Step 9 (`promote-deliverable.md:80`, unknown-top-level-artifact) lists the directory, so any framework bookkeeping (`unit-outcomes.json` and `.lock`, `_shared/scripts/unit-outcomes.ts:120,540`) trips it. Pick: replace the runtime directory listing with the declaration check: every analytical output the skill declares is either mapped or explicitly excluded, checked before merge. This removes the whole class (any future bookkeeping file) instead of adding unit-outcomes to an exclusion list.

## Q2 pick: derive from the manifest path through the merged resolver
`resolve-run-identity.ts:126,155` already builds and validates `seo/<slug>/backlink-pulls/<run_id>/manifest.json`. `init-run-manifest.ts:76-97` writes `site_slug` and `run_id` and no `run_root`. Promotion reads the run directory as the validated manifest path's parent and checks the manifest's identity agrees. No stored `run_root`, so nothing can disagree (run-identity-binding Taken 1a). Mostly settled by the merged work.

## Rejected
- Move writers to root: three writers plus their in-run readers change, and `raw/` / `analysis/` separation is lost.
- Add `unit-outcomes.json` to exclusions: fixes this file only; the next bookkeeping file halts again.
- Ignore all `analysis/**`: hides a real unmapped output.
- Store `run_root`: a second identity that can drift.

## Evidence
better-than-training, repo source above, 2026-10-12. `smoke-promotion.ts:301-335` fabricates every artifact at the root, so it never exercised writer paths (LESSONS.md:108 per intake).

## Pitfalls
- R1 mixed destination pack on interruption: existing staging/rollback contract (`promote-deliverable.md:83-85`) kept.
- R2 map drifts from writers: pairing check before merge.
- R3 proof on fabricated folders: proof runs on a run folder the real writers produced (intake settled part).

## Questions not in the fork
- Promotion is a prose procedure the agent executes; only `smoke-promotion.ts:202` implements it, as a fixture. Should promotion become a script so the map and rollback are executed code rather than instructions?
