---
result: done
base: 5d171dbde47cc43fa182912b6259cc2fbe6054cf
head: 43e2497a3b6fdb712c1e027370a224856842e5d7
verify: green
---

# Implementation report: competitor-brand-names

## Base and head

- Base: `5d171dbde` (`origin/main` at handoff).
- Committed head: `1c3717792` (tip is an empty citation commit `Test-Change:`
  trailers covering every test-surface path changed on the branch; the two
  phase gates require them).
- Refresh: one mid-implement refresh. Prior base `6c9309f0e`, prior head
  `09cabe062` (7 commits); sibling leaf `prior-disavow-lookup` had merged and
  rewrote the capture machinery into a multi-session engine and moved the
  disavow prior list to a fixed per-site place `seo/<site>/disavow/`. Rebased
  onto `5d171dbde` resolving `replay.ts`, `backlink-audit-spine.test.ts`,
  `whole-skill-analysis.md`, and `capture-audit.ts` by hand; the three
  recording commits were re-captured on the merged base (recordings can never
  be merged as text).
- No `issues/` files on the branch; all artifacts under this folder live in
  the registered checkout.

## What changed and why

### Product and docs (plan D1–D11)

- `scripts/lib/pull-rebuild.ts` — `competitorTokens` reads
  `manifest.competitor_brands[apex].brands` only; side-manifest `brand_tokens`
  read and domain-label fallback deleted (criterion 5). `stripFreeText`
  normalizes `&` to ` and ` (D4).
- `subroutines/phases/whole-skill-analysis.md` — new step 2: per-competitor
  brand extraction into `seo/[site_slug]/target-vocabulary.yaml`
  `competitor_brands` (operator entries win), then `prep/target-resolution`
  re-dispatch (D5, D11: placed in the analysis route because the spine can
  only record that route). `outputs_written` gained the vocabulary path.
- `subroutines/prep/target-resolution.md` — imports
  `vocabulary.competitor_brands` into `manifest.competitor_brands`, HALTs
  `MISSING_COMPETITOR_BRANDS` when a pulled competitor lacks an entry (D1, D2).
- `scripts/lib/run-diff.ts` + `libraries/run-diff-contract.md` — prior packs
  with `schema_version` 1 or 2 accepted; v1 priors add
  `brand_share.counting_changed` + `counting_note`, never gained/lost wording
  (D7).
- `subroutines/analysis/findings-consolidate.md` — findings `schema_version: 2`
  (D8).
- `subroutines/analysis/patent-branded-share.md`, `libraries/free-text-stripping.md`,
  `subroutines/analysis/anchor-classification.md`, `subroutines/analysis/competitor-benchmark.md`,
  `subroutines/data/csv-normalise.md`, `subroutines/phases/whole-skill-pull.md`
  — brand source, single denominator (branded refdomains / all refdomains, D6),
  `&` rule, and scope notes.
- `scripts/verify-canonical-pull-fixture.py` — oracle parity: same
  `competitor_brands` source, secondLevel fallback removed.
- `kit/fixtures/pull-slice{,-second}/` — second competitor
  `fixture-rival-two-test` added (brand anchor row + CSVs + manifest);
  `site/target-vocabulary.yaml` seeds added; competitor manifests no longer
  carry `brand_tokens` (D10).

### Recording machinery (plan D9, wave 2)

- `capture-audit.ts` — `seedRun` seeds `<slice>/site/` into
  `seo/<site>/` and returns `{runDir, siteDir}`; seeded manifest gains
  `competitor_brands` (post-extraction map verbatim, so both recorded audits
  rewrite an identical map) and `target_resolved_at`; site files are
  snapshotted pre-session; changed site files record under
  `site-input/`/`site-output/` (paths relative to `seo/<site>/`, `backlink-pulls/`
  and `disavow/` excluded — the prior place has its own `prior-place/` lane);
  `deliverable_dir` widened to `seo/<site>`.
- `replay.ts` — `seedSiteTree`, `overlayExtraction`, `siteInputFiles`,
  `siteOutputFiles` (merge kept upstream's `seedRunAt` signature).
- `backlink-audit-spine.test.ts` — new `competitor brand extraction` and
  `version-2 brand counting` describes; `schema_version` 2 assertions;
  `seedSiteTree`/`overlayExtraction` in the seed paths; input-manifest
  provenance excludes `target_resolved_at` (re-stamped at wall-clock time by
  the recorded session).
- Recordings re-captured live on the merged base: `analysis-happy`,
  `analysis-second`, `review-promote` (three real `claude -p` sessions).

### Test-contract fix found during verify

- `backlink-run-identity.test.ts` — analysis handoff `deliverable_dir`
  widened from `seo/<site>/backlink-pulls/<run>/` to `seo/<site>/` because the
  route now declares `seo/[site_slug]/target-vocabulary.yaml` in
  `outputs_written`. Commit `2b32da020`.

## Proofs

Each result below ran on head `2b32da020`; the final tip `1c3717792` is an
empty trailer commit on top, so the receipts carry over.

| Proof | Command | Result |
|---|---|---|
| Criterion tests (c1–c5, c7) | `akrogon run-check --name 'competitor-brand-matching criterion tests' -- bun test ./.claude/skills/test-audit-backlink-portfolio/scripts/test/competitor-brand-matching.test.ts` | 9 pass / 0 fail |
| Spine criteria (c1, c2, c5, c6, c8) + regression | `akrogon run-check --name 'backlink-audit-spine criterion tests' -- bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts` | 44 pass / 0 fail |
| Handoff admission | `bun test ./.claude/hooks/tests/backlink-run-identity.test.ts` | 8 pass / 0 fail |
| `framework:verify:cheap` (17 stages incl. canonical-pull-fixture oracle, spine) | `bun run framework:verify:cheap` | 0 fail |
| `hooks:selftest` | `bun run hooks:selftest` | 3690 pass / 0 fail |
| `akrogon verify` (fresh checkout, cheap check) | `akrogon verify` | green, receipt in `implementation/check-cheap-1792028472757-161566.log` |

Wall time: `framework:verify:cheap` ~5 min; `hooks:selftest` ~30 s; the three
live re-capture sessions ~9 min (analysis-happy), ~10 min (analysis-second),
~30 s (review-promote); the rest seconds.

## check.fix round 1 (reviews A and B, both verdict fix)

Reviewed: base `5d171dbde`, head `1c3717792`. Handed-off head `43e2497a3`;
no refresh this round (`origin/main` still `5d171dbde`).

### Repairs

- A F1 (review-A `MISSING_COMPETITOR_BRANDS` reachable at setup): the HALT in
  `target-resolution.md` is now gated on `manifest.pulled_at` — it fires only
  on the analysis phase's post-pull re-dispatch after extraction ran. Setup
  still imports existing operator entries. `plan.md` D2 wording corrected to
  match. Commit `251a23ac9`.
- A F2 (dispatch order skipped step 1): `whole-skill-analysis.md` regains
  "resolve `run_root` from `manifest_path`" as step 1. Commit `251a23ac9`.
- A N1 / B F1 (seed manifest inconsistent with seeded vocabulary):
  `capture-audit.ts` seeds `competitor_brands` from the case slice's own
  `site/target-vocabulary.yaml` — run 1's seed now carries only the operator
  entry, so the recorded session's extraction earns the `fixture-rival.test`
  addition. Spine tests tightened: seeded-manifest key set, the extracted
  anchor is unbranded before the extraction overlay and branded after, and
  the operator entry is compared in full on the vocabulary and manifest
  surfaces. Provenance byte check excludes `competitor_brands` (session-
  filled) the same way it already excludes `target_resolved_at`.
  `analysis-happy` re-captured live at `ea9f2c30a` (input manifest holds one
  entry; output manifest and vocabulary carry both).
- B F2 (report-side counting disclosure never exercised): new capture case
  `--case analysis-v1-prior` in the existing driver — second-audit slice plus
  the promoted run-1 pack stamped `schema_version: 1`. Captured live;
  recorded `diff.json` carries `counting_changed: true` and both reports
  disclose the counting change with both numbers. The
  `version-1 prior disclosure` describe replays the run (real diff rerun
  reproduces the flag) and asserts meaning plus both numbers on the recorded
  reports, never prose, with two deliberate-break arms on the predicate.
  A manual flip of the `counting_changed` expectation was shown red.
- `analysis-second` and `review-promote` re-captured because their seeds
  embed run-1's recorded outputs (`480637b20`, `43e2497a3`).

### Repair proofs (head `43e2497a3`)

| Proof | Command | Result |
|---|---|---|
| Spine | `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts` | 47 pass / 0 fail |
| Brand-matching criterion tests | `bun test ./.claude/skills/test-audit-backlink-portfolio/scripts/test/competitor-brand-matching.test.ts` | 9 pass / 0 fail |
| `hooks:selftest` | `bun run hooks:selftest` | 3693 pass / 0 fail |
| `framework:verify:cheap` | `bun run framework:verify:cheap` | 0 fail |
| `akrogon verify` | `akrogon verify` | green, receipt `implementation/check-cheap-1792032763683-2194937.log` |
| Deliberate break | flip `counting_changed` expectation to `toBe(false)` | test red as asserted (not committed) |

Live sessions this round: analysis-happy ~11 min, analysis-second ~11 min,
analysis-v1-prior ~11 min, review-promote ~35 s.

## Limitations and unverified criteria

- No new tests were written during implement beyond the planned criterion
  files; the `backlink-run-identity.test.ts` edit is A's correction of a
  stale deliverable_dir expectation against the new `outputs_written` row it
  contradicts, in its own commit.
- Recording commits `3b7dea082`/`658e014f3`/`753488489` are superseded by
  `61356c62d`/`7b559a816`/`1a967f243` — kept rather than squashed because
  the branch's red-then-green ordering is preserved and the tip is consistent.
- `akrogon verify` ran on `2b32da020`; the tip adds only commit-message
  trailers (no tree change), so the receipt still describes the same tree.
- All nine done-criteria have green proof on the committed head; none are
  unverified.
