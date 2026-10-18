# Review A: page-draw-preview (check.review, initial)

- Base: `e8668e9fc` (origin/main at review time)
- Reviewed head: `0e25d4751`
- Diff: `e8668e9fc..0e25d4751` — 7 files, +1206/-343. New module `site-draws.ts` (754 lines), `network-plan.ts` −331 net, `generate-sitemap.ts` persona-input change, `link-allocator.ts` export, SKILL.md note, test file + baseline fixture.
- Verdict: **nits**

## Verified

- F1. Byte-identity: `check criterion-1: 0` (all 134 artifact files match `plumbing-plan-baseline.json` on head; one completed ledger entry; deliverables resolve to recorded outputs).
- F2. Draw parity: `check criterion-2: 0` — persona cells, canonical sitemaps, record draws and dilutor counts equal the written files for all four fixture sites. Constructional: the planner consumes the preview's own `sitemap`, `appended` and `idea_decisions`.
- F3. Failure semantics: `check criterion-3: 0` — site-1 drawn, site-2 `PAGE_RECORD_GROUP_CAPACITY` with have < need, site-3/4 blocked with no sitemap; `runPlan` still halts `PAGE_RECORD_GROUP_CAPACITY` naming site-2.
- F4. Read-only: `check criterion-4: 0` — control + artifact trees identical before/after.
- F5. Uncertified: `check criterion-5: 0` — `missing_inputs` names the removed peer persona path; certified control run with inputs present.
- F6. Regression: `check network-plan-suite: 0` (149 tests, 0 fail) and `verify leaf 0e25d4751: green`; `check typecheck: 0`.
- F7. Semantics traced by eye: `assignPersonaCell` ignores `identity_blacklist` so `[]` in the preview is correct (cell = persona_id/archetype/temperament only); `affectedSites` keys on `lastCycle` in both paths; resolution/sim-ledger order, replay path, `plannedTaken`, pending-holder maps, appended-page parent rules and the two-stage dilutor shortage formula all match the deleted live code line for line; `readPlanCitations` preserves the `HALT: PLAN_CITATIONS_INVALID` shape including the missing-file case; `HALT: PLAN_IDEA_UNPLACEABLE` prefix restored for the moved throws (both regression tests asserting the prefix pass).
- F8. `Test-Change:` trailer commit `0e25d4751` names the touched test file and cites real outputs for each correction (drain that couldn't force the failure, a deliverables count compared against the whole fixture tree, the env-cache race, the restored `HALT:` prefix).
- F9. Locked semantics held: option (a) shared read-only calculation; writes stay in network-plan; uncertified on missing update inputs; first dependent failure + later sites blocked, never computed against an undepleted pool.

## Nits

- N1. `run_failures` does not stop the sequential draw: after `CONTACT_POOL_MISSING`/`CONTACT_POOL_TOO_SMALL` or `PLAN_CITATIONS_INVALID` is recorded, affected sites still compute (a site can report `drawn` from a draw that ran past a failed precondition — e.g. contact slug drawn from an empty pool). Deferred because plan D6 specified `run_failures` as the reporting channel and the only consumer (network-plan) rethrows `run_failures[0].error` before touching `sites`; promotion evidence: a consumer that consumes `sites` while ignoring `run_failures`, or a criterion requiring early-stop.
- N2. Exported surface exceeds current consumers: `resolveSiteIdeas`, `appendedPages`, `effectivePreviewSite`, `previewPoolPaths`, `SiteIdeaContext`, `EffectiveSite` are exported for the future pool-parity consumer but nothing imports them today. Deferred because the design names pool-parity as a consumer and the exports document the intended seam; promotion evidence: pool-parity wiring that uses none of them, or an unused-export convention in this codebase.

## Checks

No declared `checks` commands beyond the criterion proofs; `akrogon verify` green on the reviewed head. No `advisory` entries.

## Test-Change trailers

- `0e25d4751` carries `Test-Change: .claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts` citing real outputs; judged valid — each correction makes a false expectation true against observed behavior (the drained pool genuinely left two coverable comparisons; deliverables count was compared against the whole fixture tree; the sanity check ran before sibling-file env rebinding; the `HALT:` prefix is asserted by two pre-existing regression tests).

## Docs

SKILL.md gained the draw-ownership line per plan's affected-docs table; the claim is accurate. No other doc describes the moved internals (`arch-differentiate-satellite-anatomy/SKILL.md` documents outputs, unchanged and still true). No AREA.md in the diff. No documented behavior changed beyond the note.

## Environment note (disclosed in report.md)

A foreign leaf (`shown-prop-coverage`) carried schema-invalid `reported:`/`notes:` keys in state.yaml that crashed every akrogon command; A preserved the payload to `notes.md` and removed the lines. Outside this leaf's diff; recorded so the other leaf's owner sees it. No consequence on this leaf's correctness.
