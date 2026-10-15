# Brief: promotion-script

## What
Promotion becomes a script called by the review route after approval. It derives the run folder from the identity-validated manifest path, maps each of the nine artifacts from its writer's declared path to `.spec/shared/deliverables/seo/backlink-portfolio-audit/<site_slug>/`, stages, snapshots and flips with rollback, and leaves the run folder and framework bookkeeping untouched. A before-merge map check pairs every map source with a writer declaration. Consumes: the CSV run paths from pull-rebuild-scripts and the spine from backlink-audit-spine.

## Why
#226 items 2-3, #227 item 2, #230: the promotion prose reads a `run_root` the manifest never has (`.claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md:41,72`), expects three files at the run root that live in `analysis/` and `raw/`, and refuses `unit-outcomes.json` and its lock as unknown (`:60-66,80`). The smoke helper fabricates the missing pieces (`scripts/smoke-promotion.ts:158-184,297-326`).

## Done-criteria
1. On the spine's run folder, promotion writes exactly the nine artifacts to the destination, each byte-equal to its mapped source, with the run folder bytes and `unit-outcomes.json` and its lock unchanged.
2. A missing mapped source refuses before any destination change and names its path.
3. A failure after a destination change restores the prior pack.
4. A manifest whose location disagrees with its recorded `site_slug` or `run_id` refuses with the destination unchanged, and no `run_root` key is read or written.
5. The map check fails when a declared analytical output is neither mapped nor excluded, or when a map source has no writer `outputs_written` entry.
6. In the replayed audit spine, promotion runs for real on its upstream stage's output and writes the four files prior-pack-diff reads (`findings.json`, `classification.csv`, `cluster.csv`, `competitor-benchmark.csv`) at the paths that leaf's brief names; `smoke-promotion.ts` with its `test:backlink-promotion-smoke` script is deleted. The second audit consuming the pack, and the `raw/` vs flat `toxic-links-summary.json` path, belong to prior-pack-diff criterion 1 (operator decision 2026-10-14).
