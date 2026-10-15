---
verdict: fix
base: 5d171dbde47cc43fa182912b6259cc2fbe6054cf
reviewed_head: 1c3717792c6d5a59b40a7095715fee53928e6290
---

# Review A: competitor-brand-names

Reviewed `5d171dbde..1c3717792` in the leaf worktree against brief.md,
design.md, plan.md (D1–D11) and implementation/report.md. Verification
evidence: `competitor-brand-matching.test.ts` 9/9, `backlink-audit-spine.test.ts`
44/44, `hooks:selftest` 3690/3690, `framework:verify:cheap` green, `akrogon
verify` green on 2b32da020 (tip adds commit-message trailers only, same tree).
Trailer gate satisfied by `1c3717792`.

## Fixes

### F1 — `MISSING_COMPETITOR_BRANDS` can fire at setup in CSV mode, before extraction can run

`target-resolution.md` step 10 HALTs for any competitor folder under
`raw/competitors/` whose apex host lacks a `competitor_brands` entry.
`target-resolution` runs at `whole-skill-setup.md` step 5, and in `user-csv`
mode the operator supplies competitor folders under `raw/competitors/` up
front (`csv-ingest-doctor.md` step 7 validates folders already present).
Consequence today: a CSV-mode run with competitor folders HALTs at setup
naming the host; the analysis-phase extraction step (whole-skill-analysis
step 2) never runs, so the operator must hand-fill `competitor_brands` to
unblock — contradicting design Q1 ("the analysis agent works out each
benchmarked competitor's real brand names itself … with no operator
question") and plan D2's own claim that the HALT "cannot fire during pull,
where `manifest.competitors` is populated by discovery". That claim only
covers API mode; the CSV-mode competitor path (folder sidecar
`manifest.json.target_url`) reaches it. Realistic source: a real user action
— operator supplies competitor CSV folders per the documented CSV mode; the
`canonical-pull` fixture is that shape. Criterion hit: done-criterion 1
(extraction saves names itself); scenario blocks the audit outright, so it
blocks by outcome.

### F2 — `whole-skill-analysis.md` Dispatch Order lost step 1

The list now starts at "2. Extract competitor brand names…"; the line "Take
`site_slug` and `run_id` from the bound inputs; resolve `run_root` from
`manifest_path`" is gone (compare `origin/main` copy). `run_root` and the
manifest object are used unbound by steps 2 and 13. Consequence today: the
agent's canonical runbook omits the binding step it depends on; the recorded
session succeeded only because the model inferred it. Realistic source: real
build artifact — a leaf-diff deletion on a dispatched runbook. Criterion/gap:
docs contract for the recorded analysis route; the dispatch checklist "The
analysis order above is preserved" references a list that no longer begins
at 1.

## Nits

### N1 — Seeded run-1 manifest carries `competitor_brands` not present in the seeded vocabulary

`capture-audit.ts` seeds `analysis-happy`'s input manifest with the
post-extraction map from `pull-slice-second`'s vocabulary (comment explains
the reason: the session rewrites an identical map either way). So the
recorded `input/manifest.json` holds a `fixture-rival.test` entry that the
seeded vocabulary does not carry — a state target-resolution never produces.
Consequence: none today (the operator-edit proof rides the vocabulary diff
instead), but the recorded input cannot distinguish "import ran" from "seed
was already populated". Deferral: fixing it means the output manifest gains
a key mid-session, which the provenance test would then need to allow;
evidence that would promote it: a replay asserting the manifest transition
itself.

## Notes

- Planned tests ran green on the final tree; no test was added or weakened
  without a cited change (`Test-Change` trailers in `1c3717792`).
- `resolve-run-identity.ts` template gained `competitor_brands: {}` matching
  the `target-resolution.md` step-7 template — consistent.
- `verify-canonical-pull-fixture.py` mirrors `resolveCompetitorHost` order
  and the deleted label fallback; oracle parity holds.
- Recording provenance `meta.json` files carry source, revision, date,
  model, command for all three re-captured sessions.
- `report.md` wall-times and refresh record match the git history.

---

## Re-check after check.fix — 2026-10-15, slot A

Reviewed: base `5d171dbde`, repair diff `1c3717792..61038b18e` on handed-off
head `61038b18e`. No refresh intervened (`origin/main` still `5d171dbde`).

### Prior findings — all confirmed repaired

- A F1 (HALT reachable at setup): repaired. `target-resolution.md` gates
  `MISSING_COMPETITOR_BRANDS` on `manifest.pulled_at`, which is stamped
  exactly once by the pull phase's `--record-pulled-at` invocation (API step
  8, CSV step 9 of `whole-skill-pull.md`) and is absent during every setup
  and pull-phase dispatch of target-resolution. Setup-mode imports still
  happen; the analysis re-dispatch HALT is preserved. `plan.md` D2 wording
  corrected.
- A F2 (dispatch step 1 missing): repaired. `whole-skill-analysis.md`
  step 1 restored verbatim from `origin/main`; `manifest_path` is bound and
  the later `manifest.*` uses are bounded by it.
- A N1 / B F1 (seed manifest inconsistent with seeded vocabulary):
  repaired. `capture-audit.ts` imports `competitor_brands` from the case
  slice's own `site/target-vocabulary.yaml`; re-captured
  `recordings/analysis-happy/input/manifest.json` holds only the operator
  entry and the output manifest gains `fixture-rival.test` from the recorded
  extraction. Operator-entry comparison strengthened to a full brands+source
  equal on the vocabulary and manifest surfaces; the provenance byte check
  excludes `competitor_brands` for the same reason it excludes
  `target_resolved_at`.
- B F1 (provenance by preloading): the extraction describe now shows the
  extracted competitor's evidence anchor unbranded on a rebuild over the
  seed-only manifest and branded after the recorded overlay — the deliberate
  break binds the recorded extraction to the assertion.
- B F2 (report-side disclosure never exercised): repaired. New
  `--case analysis-v1-prior` in the existing capture driver replays a second
  audit whose promoted prior pack reports `schema_version: 1`; recorded
  `analysis/diff.json` carries `counting_changed: true` and both recorded
  reports disclose with both numbers. The `version-1 prior disclosure`
  describe replays the diff for real and asserts meaning plus both numbers,
  never prose; deliberate-break arms shown.

### New findings on the repair diff

Nit — REC3 provenance assertions are looser than the REC2 convention: they
check meta keys by type only, not `meta.case`, `capture_command`, dispatch
count/skill, or `handoff.inputs.run_id`. Reproduction: swap or corrupt those
fields and the block stays green. Deferral: the recorded bytes are correct
today (`case: analysis-v1-prior`, one `test-audit-backlink-portfolio`
dispatch, `run_id` 2026-10-14), and the replay assertions catch any
substance change. Promoting evidence: a re-capture that lands drifted
metadata unflagged.

Nit — `not.toMatch(/links? (gained|lost)|gained links|lost links/i)` scans
the whole recorded report, not the disclosure passage; a future legitimate
recording containing the phrase in unrelated prose would fail. Today both
reports pass and no such phrase exists. Deferral: the failure mode is a
spurious red on refresh, which forces review anyway; promoting evidence: a
re-capture red on unrelated prose.

### Evidence

- `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts` — 47/47 on
  `61038b18e`'s tree (`43e2497a3`, last commit trailers-only).
- `bun test ./.claude/skills/test-audit-backlink-portfolio/scripts/test/competitor-brand-matching.test.ts` — 9/9.
- `bun run hooks:selftest` — 3693/3693; `bun run framework:verify:cheap` — 0 fail.
- `akrogon verify` — green, receipt
  `implementation/check-cheap-1792032763683-2194937.log`.
- No source changes since the recorded sessions; captures were committed
  clean per case (`ea9f2c30a`, `480637b20`, `af7b8405f`, `43e2497a3`).

Verdict: **nits**
