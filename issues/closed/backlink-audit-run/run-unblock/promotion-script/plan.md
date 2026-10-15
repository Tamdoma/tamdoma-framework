# Plan: promotion-script

Slot A synthesis, debate off (`debate: "no"` in state.yaml). Planned from brief, design and live surfaces.

## Decisions

- D1: `scripts/promote-deliverable.ts` takes `--manifest <path>` only. It spawns the merged `resolve-run-identity.ts --manifest` (which enforces `seo/<slug>/backlink-pulls/<run_id>/manifest.json` path-vs-recorded identity, `MANIFEST_IDENTITY_MISMATCH`), then derives `runRoot = dirname(manifest)` and `workspaceRoot = manifest/../../../../`. No `run_root` key is read or written anywhere.
- D2: One `PROMOTION_MAP` constant lives in `verify-promotion-map.ts` and is imported by `promote-deliverable.ts` (single map home; the check is the map's authority). Map: `report-team.md`→`report-team.md`, `report-client.md`→`report-client.md`, `findings.json`→`findings.json`, `competitor-benchmark.csv`→`competitor-benchmark.csv`, `classification.csv`→`classification.csv`, `cluster.csv`→`cluster.csv`, `diff.json`→`analysis/diff.json`, `link-grades.json`→`analysis/link-grades.json`, `toxic-links-summary.json`→`raw/toxic-links-summary.json`.
- D3: Transaction: resolve identity → read manifest → collect all missing mapped sources and HALT `missing-source-artifact` naming each run-relative path before any destination write → create destination → HALT `target-locked` if `.staging` exists → copy sources into `.staging` → snapshot existing pack into `.staging-prior` → same-volume rename flip → post-verify nine present + exclusions absent → remove staging dirs → print `promotion_summary` JSON (`site_slug`, `run_id`, `target_path`, `artifact_count: 9`, `verified_at`). Failure after a target change restores `.staging-prior` (delete staged names, copy prior back, remove staging dirs) then rethrows as `HALT: flip-failed: <artifact>`. Existing HALT names kept; `unknown-top-level-artifact` runtime check removed (replaced by D4's before-merge check).
- D4: `scripts/verify-promotion-map.ts` scans `subroutines/**/*.md` under its own skill root (or `--skill-root <dir>` for fixtures). Each `outputs_written` `path:` is normalized: `[manifest_path]`→`manifest.json`, `[run_root]/x`→`x`, `seo/[site_slug]/backlink-pulls/[run_id]/x`→`x`; entries outside the run folder and run-root-equal directory entries are skipped. Fail (exit 1, `FAIL <kind>: <path>` lines) when (a) a normalized declared file is neither a map source nor matched by the exclusion list, or (b) a map source appears in no `outputs_written`. Exclusions (one list, in the script): `manifest.json`, `disavow.txt`, `disavow-tld-aggressive.txt`, `disavow-cumulative.txt`, `pass-2-note-team.md`, `pass-2-note-client.md`, `raw/**`, `analysis/**`. Map membership is checked before exclusions so `analysis/diff.json`, `analysis/link-grades.json`, `raw/toxic-links-summary.json` resolve mapped.
- D5: `finalize/promote-deliverable.md` is rewritten to call `bun .claude/skills/test-audit-backlink-portfolio/scripts/promote-deliverable.ts --manifest <manifest_path>` and propagate HALTs; `phases/whole-skill-review.md` step 3 keeps dispatching the subroutine (which calls the script); `output`/`outputs_written` contract unchanged.
- D6: Spine test gains a `promotion stage` describe in `.claude/hooks/tests/backlink-audit-spine.test.ts`: real `check-analysis-completion` green, recorded `unit-outcomes.json`+`.lock` overlaid into the run root, full run-tree byte snapshot, real `promote-deliverable.ts` run via the existing no-network `runScript`, then destination, rollback and refusal cases.
- D7: Prior-pack consumability ("feeds the next stage") is proven against the declared consumer contract: pull-handoff 5a fixes next-audit prior reads to `findings.json`, `classification.csv`, `cluster.csv`, `competitor-benchmark.csv`, and the pack carries `diff.json`, `link-grades.json`, `toxic-links-summary.json` per the layout fork; the test asserts all nine land at `.spec/shared/deliverables/seo/backlink-portfolio-audit/<site_slug>/` byte-equal to sources and that `findings.json` parses with `schema_version: 1` and matching `run_id`. The real second-audit diff replay is prior-pack-diff's own criterion (that leaf is blocked by this one and unmerged). Noted for review.
- D8: `test/promotion-map.test.ts` spawns the verifier black-box: live tree green, fixture with a declared-but-unmapped run-folder output red (names it), fixture missing one map-source declaration red (names it), plus wiring asserts on `package.json` and `smoke-promotion.ts` deletion. The map is re-stated in the test, not imported, so a wrong shared constant fails.
- D9: `package.json`: `test:backlink-promotion-map` = `bun test ./.claude/skills/test-audit-backlink-portfolio/test/promotion-map.test.ts`, replaces `test:backlink-promotion-smoke` in the scripts table and in `framework:verify:rest-b`; `smoke-promotion.ts` deleted.
- D10: `ahrefs-spam-signals.md` `outputs_written` becomes `seo/[site_slug]/backlink-pulls/[run_id]/analysis/link-grades.json`; blueprint `backlink-portfolio-audit.md` Analysis→Review handoff names the mapped source paths and constraint 13 names the script instead of `smoke-promotion.ts`.

## Read-first

- `.claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md` (transaction contract to keep)
- `.claude/skills/test-audit-backlink-portfolio/scripts/resolve-run-identity.ts` (identity validation to reuse)
- `.claude/skills/test-audit-backlink-portfolio/scripts/smoke-promotion.ts` (mechanics to port; file deleted by this leaf)
- `.claude/hooks/tests/backlink-audit-spine.test.ts` + `fixtures/backlink-audit-spine/replay.ts` (seedRun/overlayAll/runScript harness)
- `.claude/skills/test-audit-backlink-portfolio/test/pull-rebuild.test.ts` (bun:test + spawnSync convention)
- `.claude/skills/test-audit-backlink-portfolio/subroutines/**/*.md` `outputs_written:` blocks (map-check inputs)
- `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-review.md`, `analysis/ahrefs-spam-signals.md`, `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` (~:187 handoff, :216 constraint)
- `package.json` :150, :171

## Interfaces

- `promote-deliverable.ts --manifest <path>` → stdout `{"site_slug","run_id","target_path","artifact_count":9,"verified_at"}`; stderr `HALT: <code>: <detail>`, exit 1.
- `verify-promotion-map.ts [--skill-root <dir>]` → exit 0 with summary, or exit 1 with `FAIL map-source-undeclared: <rel>` / `FAIL declared-output-unmapped: <rel>` lines.
- `PROMOTION_MAP: ReadonlyArray<{ dest: string; source: string }>` exported from `verify-promotion-map.ts`.

## Checklist / waves

Wave 1 (2 units, disjoint owned paths):

- U1 `promote-deliverable`: owns `scripts/promote-deliverable.ts`, `subroutines/finalize/promote-deliverable.md`, `subroutines/phases/whole-skill-review.md`, `subroutines/analysis/ahrefs-spam-signals.md`, `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`, delete `scripts/smoke-promotion.ts`, extend `.claude/hooks/tests/backlink-audit-spine.test.ts`. No prerequisite.
- U2 `verify-promotion-map`: owns `scripts/verify-promotion-map.ts`, `test/promotion-map.test.ts`, `test/fixtures/promotion-map/**`, `package.json` scripts + `framework:verify:rest-b` line. No prerequisite. Imports `PROMOTION_MAP` consumed by U1 — U1 imports the export; order inside the wave does not matter since both land before checks run.

## Implementation notes

2026-10-14: U1's `promote-deliverable.ts` imports `PROMOTION_MAP` from U2's `verify-promotion-map.ts` (D2), a real same-wave dependency. Regrouped to wave 1 = U2, wave 2 = U1; every wave holds one unit, so the run is serial-solo per implement-issue and A implements it with no workers.

## Criterion → proof

| # | Criterion | Proof | Catches | Size | Rerun |
|---|---|---|---|---|---|
| 1 | Nine artifacts byte-equal, run folder + ledger unchanged | spine `promotion stage` happy case (`bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts`, blocking via `hooks:selftest`) | wrong map, destination drift, run-folder writes | seconds | any change under skill scripts/subroutines or the spine test |
| 2 | Missing source refuses pre-change, names path | spine missing-`analysis/diff.json` case | unchecked copy | seconds | same |
| 3 | Post-change failure restores prior pack | spine rollback case (dest name turned into a directory before flip) | missing rollback | seconds | same |
| 4 | Identity mismatch refuses, dest unchanged, no `run_root` | spine mismatch case + recorded manifest lacks `run_root` (asserted) while promote succeeds | identity bypass, run_root regression | seconds | same |
| 5 | Map check fails on unmapped declared output / undeclared map source | `test:backlink-promotion-map` fixture cases + live-tree green | map/declaration drift | seconds | map, subroutine `outputs_written`, exclusions |
| 6 | Real promotion in replayed spine feeds next stage; smoke deleted | spine promotion cases run on the real writer pipeline output + prior-read contract asserts + `smoke-promotion.ts`/`test:backlink-promotion-smoke` absence asserts in `promotion-map.test.ts` | fabricated inputs, dead harness left behind | seconds | same |

Every proof is reachable from blocking checks: `hooks:selftest` inside `framework:verify:fast`, and `test:backlink-promotion-map` inside `framework:verify:rest-b`.

## Docs checklist

- `.claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md` — rewrite procedure to script call (agent doc).
- `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-review.md` — step 3 wording (agent doc).
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/ahrefs-spam-signals.md:18` — full bound run prefix (agent doc).
- `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` — Analysis→Review source list + constraint 13 (agent doc).
- No human docs affected.

## Restart boundaries

All proofs are seconds-scale; no restart boundaries needed.

## Intended reds (recorded at plan.synthesis)

- `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts` (2026-10-14, leaf base 6b835b10): 11 pass, 4 fail — all four new `promotion stage` cases red with `Module not found ".../scripts/promote-deliverable.ts"` (the mismatch case red at the same line; its identity assertions unproven until the script lands).
- `bun test ./.claude/skills/test-audit-backlink-portfolio/test/promotion-map.test.ts`: 0 pass, 4 fail — three verifier cases red with `Module not found ".../scripts/verify-promotion-map.ts"`; wiring case red on `smoke-promotion.ts` still present and `test:backlink-promotion-map` absent.
- `hooks:selftest` after this commit stays red only inside these two files' new cases; every other `test:backlink-*` lane green (run 2026-10-14: env-runner, kit-smoke, canonical-pull, coverage, diff-fixture, disavow-tail, single-cohort, toxicity-spam, validation, pull-rebuild, analysis-completion all pass).

### 2026-10-14 implement pass 2 note (design D12)

Operator D12 (design.md "Binding for proof") added after check.fix failed: second-audit pack consumption is prior-pack-diff criterion 1; this leaf additionally records the changed review route in one real `claude -p` session replayed by the spine (capture-review.ts + recordings/review-promote + two spine assertions). Owner: serial-solo A; surface: `.claude/hooks/tests/fixtures/backlink-audit-spine/` + `backlink-audit-spine.test.ts`.
