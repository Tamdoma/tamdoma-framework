# Review A — dilutor-fit

- Base: `5a37b06bd` (origin/main merge-base)
- Reviewed head: `6202d7832`
- Verdict: **fix** (one code Fix + two operator actions; no peer contact)

## Evidence

- `check review-criteria: 0 .../check-review-criteria-1792345633886-1598385.log` — both criteria files green on the reviewed head (8 pass): plan criteria 1, 2, 3, 5a, 5b, 6 + producer `--check` MISSING/OK/STALE and the out-of-pool/coverage refusals.
- `check verify-cheap: 0 .../check-verify-cheap-1792345159810-1313523.log` and `verify leaf 6202d78: green` (from `check-cheap-1792345246661-1429604.log`).
- Suite logs on/near head: `check-plan-suite-2` 157/0, `check-provider-discovery` 64/0, `check-satellite-network` 75/0, `check-satellite-content` 285/0, `check-render-satellite` 169/0, `check-network-link-plan` 0, `check-satellite-anatomy` 14/0, `check-page-records-e2e` 7/0, U4 `check fixture-network: 0` (19-step chain incl. `dilutor-fit-assert`; run at 76a2f0ff5 — the driver file is unchanged since that head, so the proof holds).
- Diff read in full: contract, producer, schema, subroutine, routes, allocator, consumer, drivers, template, tests.

## Findings

### F1 — `execDilutorFit` silently overwrites a recorded eligibility artifact (Fix)

`.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` `execDilutorFit` calls `writeJsonFile(dilutor-eligibility.json, file)` with no existence guard. Plan D9 specifies the runner "uses the recorded artifact when staged, else --preview + all-eligible --freeze", and both replay drivers added the `existsSync` guard (`seedEligibilityWhenAbsent`).

- Realistic source: the criterion-8 live replay lands a judged `dilutor-eligibility.json` with its `recording` block; any later `run-fixture-network` (or `execNetworkPlan` caller — fixture-ctx, chrome-copy, site-nav, prepare-briefs-live-plan) run.
- Consequence today: the recorded real judgment — the artifact criterion 8 produces and criterion 4 reviews — is silently replaced by the all-eligible synthesis, destroying the provenance the leaf exists to capture.
- Hits: criteria 4 and 8; plan D9 verbatim.

### Operator actions

- OA1 — criterion 8 (and the recorded half of criterion 4): run the full live replay `bun .claude/workflow/scripts/run-satellite-live-replay.ts --evidence-dir <dir>` with the operator's local Claude login, let the real research session run `finalize/dilutor-fit` (--preview → fit-judgments → --freeze), commit the produced `dilutor-eligibility.json` (with the `recording` block: revision, captured_at, command) under `test/fixture-network/00-network/`, and review the recorded judgment against criterion 4's expectation (a suitable citation eligible, an off-topic one not eligible at the page's count). What I tried: nothing ran — no `claude -p` or live replay was authorized for this seat; `readiness.yaml grants[]` is empty for the replay. Identity needed: operator's local Claude Code session (the proofs list `claude-sonnet-5-5 high`/`claude-opus-5-5 medium` launches). Error: none observed; the action was never attempted. Gates: criteria 4 and 8 → verdict `fix`.

## Nits

- N1 — `assignSiteAnchors` instability on partial-site update cycles (pre-existing at base): a lone affected site can redraw a different `anchor_type` and trip `PLAN_DRIFT` before its dilutor assertions. Reproduced by U3 (`return-u3.md`); this leaf's tests stage all-site cycles to hold the affected set constant. Deferred: predates the leaf, out of its design scope. Promotion: a seed-issue if unfiled; a dedicated test reproducing the partial-site anchor drift would make it a Fix.
- N2 — `dilutor-fit.ts --check` on a staging that can't preview (missing pools/citations) exits 1 with a raw throw rather than a `HALT:`/`STALE` line. The resume path is unaffected; only operator-facing output. Promotion: a user-visible garbled error in production.
- N3 — `fit-helpers.previewFitInput` derives the ledger as `dirname(configPath)/ledger.json` while `writeEligibility` takes an explicit `ledgerPath`; a config living outside controlRoot would silently preview a null ledger. No caller diverges today.
- N4 — `PLAN_FIT_INVALID` (schema-invalid artifact) is coded but untested on either side; producer tests cover MISSING/STALE/OK only. A wrong `INVALID` path would slip; a test would promote this if the path misbehaves.
- N5 — `dilutor-fit-assert` checks existence + schema but not binding currency or per-page eligible membership (plan D9's wording). Weaker proof, not a defect; `assertFitCurrent` in `--check` covers currency.
- N6 — `recording` is schema-optional and nothing writes it; acceptable only because OA1's run is expected to stamp it. If the replay path doesn't add it, criterion 8's "recorded with revision, date, command" stays unmet.
- N7 — `fit-input.json`/`fit-judgments.json` are left under `00-network/` by a live finalize; fine as run evidence, but `artifactHashes`-style baselines would pick them up if a recorded run were hashed. Cosmetic.

## Test-Change trailers

All present and cited: `0f2265f72` (10 seeded-sandbox edits), `8dee5c6d4` (producer staging), `99334f991` (restage + baseline re-record), `09402c928` (ledger path pin), `f8c9d6250` (red test block), `6202d7832` (run-fixture-network driver). The `plumbing-plan-baseline.json` re-record cites the fitted draw correctly — eligible-set hash order legitimately changes dilutor bytes; `satellite-live-replay-cases` route-list change cites the new `finalize/dilutor-fit` entry; `page-kind-brief-fields` cites criterion 7. No changed or deleted expectation lacks a source.

## Docs check

Changed behavior documented in `arch-discover-providers/SKILL.md` (routes, subprocess table, output bullet, checklist) and `arch-plan-satellite-network/SKILL.md` (one input clause). `page-kind-topic_cluster.md` aligned with the sibling `page-kind-*` files' `dilutor_link_count` phrasing. `docs/reference-index.md` carries no dilutor-allocation claims — no doc change needed.
