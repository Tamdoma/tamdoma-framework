# Plan: page-speed-ranking

Leaf: Core Web Vitals banding applied to `pagespeed.json` via one rule data file and a `rank-pagespeed.ts` script; ingest carries `band`/`source` into `pagespeed` findings; triage maps bands to severity. `debate: "no"` — direct synthesis from brief and locked design.

Dependency `page-speed-collect` is landed in this worktree (`integrations/pagespeed/`, `recorded-run` fixture, ingest `pagespeed` Run Artifacts row, C3 crawl step).

## Decisions

- **D1. Rule data file `data/cwv-thresholds.yaml` is the single copy of the limits** (design verbatim shape): `source` = the three web.dev metric pages (lcp, inp, cls), `checked: '2026-10-13'`, `percentile: 75`, `metrics: LCP{ms,2500,4000} INP{ms,200,500} CLS{score,0.1,0.25}`. Band: `value <= good` → `good`; `value > poor` → `poor`; else `needs_improvement`. Triage text names this file and the script and restates no numbers; tests keep their own expected bands.
- **D2. `rank-pagespeed.ts <run folder>`** reads `<run>/pagespeed.json` with `parsePagespeedFile` from `integrations/pagespeed/shared.ts` (shared parser, no new schema), loads `data/cwv-thresholds.yaml` with `js-yaml` (declared dep), writes `<run>/pagespeed-ranked.json` atomically (`.tmp` sibling + rename, same as collect). Output = whole parsed input unchanged plus `rules: {source, checked}` and, beside each banded metric value, `band` and `source`.
- **D3. Metric name maps.** Field (`CruxMetricValue` slots on `urls[].field` and `origin_field`): `largest_contentful_paint`→LCP, `interaction_to_next_paint`→INP, `cumulative_layout_shift`→CLS. Lab (`urls[].lab`, status `measured`): `largest-contentful-paint`→LCP, `cumulative-layout-shift`→CLS; `total-blocking-time`, `first-contentful-paint`, `speed-index`, `score`, `opportunities` pass through unbanded. No `band` key appears on lab metrics — a lab INP band cannot exist because Lighthouse does not collect it.
- **D4. `source` labels**: `field` on `urls[].field` slots, `field, site-wide` on `origin_field` slots, `lab` on `urls[].lab` slots. Non-measured slots keep status + reason, gain no `band`.
- **D5. Triage severity rows**: `pagespeed` band `poor` → `error`, `needs_improvement` → `warning`, `good` or coverage note (unmeasured slot status, no band) → `info`. Held disagreement (C, X18) resolved as design: lab-only poor stays `error` labelled "lab"; the wording still never says Core Web Vitals pass/fail.
- **D6. Criterion-6 recorded ingest+triage run** reuses existing machinery only: copy the `recorded-run` fixture to a temp run folder, run `rank-pagespeed.ts` on it, run the `spider-findings-ingest` subroutine on that folder writing `findings.json`, run `spider-findings-triage` on it writing `remediation-plan.md`, save both outputs under `<leaf>/implementation/evidence/` and inspect that each `pagespeed` finding's severity matches its band and its lab/field label (same shape as page-speed-collect plan criterion 8). No new capture harness; the committed code-level guard is the doc-contract test plus the unit tests.

## Read-first paths

- `integrations/pagespeed/shared.ts` — `PagespeedFile`, `parsePagespeedFile`, slot types.
- `integrations/pagespeed/commands/collect.ts` — metric ID constants, atomic write pattern.
- `integrations/tests/fixtures/pagespeed/recorded-run/pagespeed.json` + `manifest.json` — criterion-6 fixture.
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` — Run Artifacts row (:168).
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` — severity row (:122), fixability row (:178).
- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md` — C3 collect step.
- `.claude/skills/test-audit-technical-seo/scripts/build-page-inventory.ts` + `test/page-inventory.test.ts` — sibling script/test conventions (spawnSync the script, seed temp run dir).
- `integrations/tests/seo-spider-subroutines.test.ts` — doc-contract test file this leaf extends.

## Interfaces

```yaml
# .claude/skills/test-audit-technical-seo/data/cwv-thresholds.yaml
source: [https://web.dev/articles/lcp, https://web.dev/articles/inp, https://web.dev/articles/cls]
checked: '2026-10-13'
percentile: 75
metrics:
  LCP: {unit: ms, good: 2500, poor: 4000}
  INP: {unit: ms, good: 200, poor: 500}
  CLS: {unit: score, good: 0.1, poor: 0.25}
```

Field metric output shape: `{p75, histogram, band, source}`; lab: `{value, unit, band, source}`. `band ∈ good|needs_improvement|poor`; `source ∈ field|field, site-wide|lab`.

Ingest finding: `pagespeed` URL-scoped findings carry `metrics: {band, source, metric, value, unit}` (plus strategy `mobile`/`desktop` and form factor `PHONE`/`DESKTOP`); `source_file: pagespeed-ranked.json`.

## Planned tests (written and committed red before product code)

### `.claude/skills/test-audit-technical-seo/test/rank-pagespeed.test.ts` — new file

spawnSync `scripts/rank-pagespeed.ts` on seeded run dirs under `os.tmpdir()` (page-inventory.test.ts convention); expected bands computed by the test from its own copy of the limits, never read back from the rule file.

- T1 (C1): `data/cwv-thresholds.yaml` parses and holds exactly the design limits (LCP 2500/4000, INP 200/500, CLS 0.1/0.25, ms/ms/score), three source URLs, `checked` `2026-10-13`.
- T2 (C2): boundary table — for each metric, p75 at `good`, `good+ε`, `poor`, `poor+ε` → `good`, `needs_improvement`, `needs_improvement`, `poor`. Field band carries `source: 'field'`; `origin_field` carries `source: 'field, site-wide'`. INP field banded.
- T3 (C3): lab `largest-contentful-paint`/`cumulative-layout-shift` banded with `source: 'lab'`; `total-blocking-time`, `first-contentful-paint`, `speed-index`, `score`, `opportunities` have no `band`.
- T4 (C4): `no_data`/`pending`/`api_error` slots unchanged, no `band` anywhere in them.
- T5 (D2): input pass-through — counts, `processed`, `full_lab_coverage`, `collected`, `run_warnings`, `opportunities`, `fetch_time`, `collection_period` equal input; `rules.source`/`rules.checked` match the rule file; no `*.tmp` left; malformed `pagespeed.json` and missing file exit non-zero.
- T6 (C6): recorded `recorded-run/pagespeed.json` copied to temp dir → run → every measured value's `band` equals the test's own banding of that number; every `source` label is `lab` (fixture has only lab measured).

### `integrations/tests/seo-spider-subroutines.test.ts` — extend (Test-Change commit)

- T7 (C5): crawl doc — `rank-pagespeed.ts` step appears after the `bun run integration pagespeed collect` step and before C4; ingest Run Artifacts row names `pagespeed-ranked.json` and the fields `band`, `source`, `metric`, `value`, `unit`; triage has a `pagespeed` `error` row naming `poor`, a `warning` row naming `needs improvement`, an `info` row covering `good` and unmeasured coverage, the triage `pagespeed` rows name `rank-pagespeed.ts` and `cwv-thresholds.yaml`, and the triage `pagespeed` severity rows carry no number limits; fixability row unchanged (`review-needed`).

## Work units

All units touch disjoint files but share the leaf test suite as their green target; ordering is tests → product → docs → evidence. Serial-solo: every wave holds one unit.

### Wave 1 — U1: product (script + rule file)

- Owns: `.claude/skills/test-audit-technical-seo/scripts/rank-pagespeed.ts`, `.claude/skills/test-audit-technical-seo/data/cwv-thresholds.yaml`.
- Makes T1–T6 green.

### Wave 2 — U2: procedure docs (needs U1's script name/command live)

- Owns: `subroutines/validation/spider-findings-ingest.md` (pagespeed row → `pagespeed-ranked.json`, carry `band`, `source`, `metric`, `value`, `unit`, lab/field labels unchanged, coverage counts and unmeasured statuses unchanged, no severity assigned), `subroutines/validation/spider-findings-triage.md` (`pagespeed` severity row → three band rows naming the script + rule file; fixability row untouched), `subroutines/phases/whole-skill-crawl.md` (new step after C3: `bun .claude/skills/test-audit-technical-seo/scripts/rank-pagespeed.ts seo/<site-slug>/crawls/<run-id>`).
- Makes T7 green.

### Wave 3 — U3: recorded ingest + triage evidence (needs U2 docs)

- Copy `integrations/tests/fixtures/pagespeed/recorded-run/` to a temp run folder; run `rank-pagespeed.ts` on it; run `spider-findings-ingest` then `spider-findings-triage` per their docs against it; save `findings.json` + `remediation-plan.md` to `<leaf>/implementation/evidence/`; assert each `pagespeed` finding severity matches its band (mobile lab LCP poor → `error`; desktop lab LCP good → `info`; CLS good → `info`) and the `lab`/`field` labels are present. No product code. Shared test resource: the committed fixture, read-only.

## Criterion → proof map

| C | Proof command / action | Catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | `bun test ./.claude/skills/test-audit-technical-seo/test/rank-pagespeed.test.ts` (T1) | wrong limits, wrong units, missing sources/date | seconds | rule file edit |
| 2 | same (T2) | boundary mis-band, wrong/missing source labels, INP field skipped | seconds | banding logic edit |
| 3 | same (T3) | lab metrics unbanded, lab INP invented, non-CWV audits banded | seconds | lab map edit |
| 4 | same (T4) + T5 pass-through | coverage notes banded or dropped; collected data lost | seconds | slot handling edit |
| 5 | `bun test ./integrations/tests/seo-spider-subroutines.test.ts` (T7) | crawl step absent/wrong order, ingest row stale file/fields, triage rows missing band mapping or restating numbers | seconds | doc edit |
| 6 | same (T6) + recorded ingest/triage run on the fixture, outputs under `<leaf>/implementation/evidence/` inspected for severity↔band and lab/field labels | fixture mis-band, label loss, ingest/triage doc mismatch | seconds (unit) / minutes (agent run) | rule file, script, or ingest/triage doc edit |

End-of-implement checks: `bun run test:changed`, `bun run hooks:selftest`, `bun run framework:verify:cheap`. No `merge_checks` and no whole-suite run named by the brief. Slow-run restart boundaries: none — the script is single-shot; the ingest/triage evidence run can be re-executed from a fresh temp copy.

## Intended-red record

`bun test ./.claude/skills/test-audit-technical-seo/test/rank-pagespeed.test.ts` on test commit `1b0e022cb`: **1 pass, 18 fail** — every failure is `Module not found "scripts/rank-pagespeed.ts"` (T2–T6) or the missing `data/cwv-thresholds.yaml` (T1). The `missing or malformed pagespeed.json` case incidentally passed (missing script also exits non-zero; it is a U1 contract test, not a red marker).

`bun test ./integrations/tests/seo-spider-subroutines.test.ts`: **15 pass, 3 fail** — T7's three cases: no `rank-pagespeed.ts` step in the crawl doc; Run Artifacts row still names `pagespeed.json` and no `band`/`source`/`metric`/`value`/`unit`; only 1 `pagespeed` severity row instead of 3 band rows.

Checks run: `bun run test:changed` direct (the `akrogon run-check` wrapper run wrote to a deleted fd and its playwright self-test hung; rerun direct). Result exit 1 with exactly two red leaves, both all-planned: `test:integrations` 3 fails = the T7 doc-contract cases above; `test:technical-page-inventory` 18 fails = the T1–T6 cases above (1 incidental pass). Every other selected leaf green. Log: `/tmp/tc-direct.log` (ephemeral; reds reproduced by the two `bun test` commands above).

Tests committed: `1b0e022cb`.

## Affected docs

Human/agent docs changed: `spider-findings-ingest.md`, `spider-findings-triage.md`, `whole-skill-crawl.md` (all owned surfaces). No SKILL.md, blueprint, or README change needed — the pagespeed rows they cite live in the edited files.
