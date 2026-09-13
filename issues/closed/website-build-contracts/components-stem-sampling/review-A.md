# Review A: components-stem-sampling

Base: `7e0db16e3d501d2f493365f4a9cc1902b9c21cc5` (AKROGON_BASE)
Reviewed head: `df6e187184a90ba748f81a281e9e22cdd92c1f5d` (`feat(components-stem-sampling): sample content shapes per template stem`)
Debate: off (`debate: "no"`) — no positions/rebuttal artifacts expected or present.

## Diff scope

16 files, +400/-9: Step 4b rewrite in `phases/whole-skill-default.md`, contract note in `prep/content-shape-extraction.md`, new `kit/fixtures/stem-sampling/` (manifest, 8 page files, handoff.json, expected.json, README), new `scripts/verify-stem-sampling.ts`, `package.json` script. Matches plan checklist 1–5 exactly. No AREA.md files in the diff.

## Verification evidence

- `bun run test:stem-sampling` — pass: `homepage, about, service-a, location-a, product-a` (5 samples: 2 CUSTOM + 3 stem representatives; `draft` correctly excluded as `pending`).
- `bun run test:local-business-coverage` — pass.
- `bun run test:markdown-field-coverage` — pass.
- `bun run hooks:parity` — 36 pass, 0 fail.
- `bun run contracts:verify` — ok (pre-existing warnings in test-audit-backlink-portfolio, unrelated).
- `bun run hooks:selftest` — 1507 pass, 0 fail.

## Acceptance criteria check

1. Step 4b computes the sample set (stem order: handoff pageType → frontmatter pageType → manifest unit_type), writes `[output_path]/_sample-list.yaml` with `samples` + `stem_totals`, extracts inline over sampled pages, and pins the rule in a `<!-- verifier-contract: stem-sampling -->` marker block matching the brief's verbatim block. Met.
2. `content-shape-extraction.md` `page_paths` description, Step 1 note, and validation bullet all state the stem-sampled-set contract. Met.
3. Verifier parses the marker block, reimplements the rule, asserts exactly the five expected unit_ids. Met.
4. All blocking checks pass (above). Met.

## Live-surface checks

- Manifest `status: complete` matches write-content vocabulary (`kit/contracts.md:92`).
- `resolveStem`/`sampleUnits` in the verifier implement the documented rule faithfully: CUSTOM always sampled, first-in-manifest-order per other stem, unstemmed → own stem, non-complete skipped.
- `prep/compute-batch-assignments` and `design-shape-extraction-batch` untouched, per the plan's recorded open limitation (prep route still used by national-brand/ecommerce/landing blueprints).
- A58 intake evidence (`issues/chart/website-run-defects/INTAKE.md`) matches the plan's framing: batch route batched all 188 pages; whole-skill route with representative pages is the remediation shape.
- `shape-merge` input (`shape_manifests` array) is unchanged; Step 4b still writes `shape-manifests/[unit_id].yaml`, consistent with `compute-batch-assignments.md` path convention.

## Findings

### Nits

- **N1 — `content-shape-extraction.md` contract is inaccurate for the surviving batch route.** The `page_paths` description, Step 1 note, and validation bullet now assert the input derives from `_sample-list.yaml`, but `prep/compute-batch-assignments` → `design-shape-extraction-batch` workers (still routed by national-brand/ecommerce/landing blueprints) pass all assigned pages and never write that file. The plan mandated this wording and recorded the batch route as an open limitation, so this is a known doc inconsistency, not a defect introduced against the plan.
- **N2 — Stale "parallel" wording.** `content-shape-extraction.md` line 33 still says "Invoke during Step 4b ... (Round 1, parallel)" and `shape-merge.md` line 9 says "after all `prep/content-shape-extraction` batches complete" — stale for the whole-skill route, though still accurate for the batch route. `shape-merge.md` is outside the diff.
- **N3 — Basename fallback can over-join.** `contentPath` ↔ unit `path` matching falls back to basename equality; two units sharing a basename in different directories would join to the same handoff page. This is the rule as documented in D2/marker block, deterministic, and untested by the fixture — acceptable as specified.

### Fixes

None.

## Verdict

**nits** — all acceptance criteria met, all blocking checks pass, findings are doc-level inconsistencies the plan itself recorded or mandated.

## Re-check after check.fix (round 1)

Repair head: `6b63086ee` (`fix(components-stem-sampling): scope sample-list contract to whole-skill-default path`). Repair diff inspected: `df6e18718..6b63086ee`, doc-only, one file (`content-shape-extraction.md`).

- **N1 resolved.** `page_paths` description, Step 1 note, and validation bullet are now conditional on the whole-skill-default path / `_sample-list.yaml` existing, so the contract is accurate for both the inline route and the surviving batch route.
- **N2, N3 unchanged** — untouched by the repair, remain nits.
- **No new defects introduced.** The conditional wording preserves acceptance criterion 2 (whole-skill path still states the stem-sampled set); no test pins the changed prose.
- Re-verified: `bun run contracts:verify` ok (frontmatter description changed), `bun run test:stem-sampling` pass. Other checks unaffected by a doc-only diff.

Re-check verdict: **ready** (repair resolves the only contract-level nit; remaining nits do not block).

## Merge evidence (slot A)

- Rebased `components-stem-sampling` onto `origin/main` `b23ddb3f4` cleanly; new head `6ede1eae4`.
- `AKROGON_BASE` refreshed to `b23ddb3f47b001d2c06ac81f0d07d27f6e97c992`.
- Post-rebase checks: `hooks:parity` 36/36 pass, `contracts:verify` ok (pre-existing warnings only), `hooks:selftest` 1507/1507 pass.
