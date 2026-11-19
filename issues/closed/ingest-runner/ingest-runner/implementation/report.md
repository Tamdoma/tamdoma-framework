# ingest-runner — implement report (slot A, serial-solo)

## Scope

Implemented `plan.md` in wave order, one unit per wave (serial-solo): U1 docs/pins,
U2 `scripts/ingest-spider-findings.ts`, U3 integration pin rewrites. No workers,
no grants, no paid sessions.

## Base and head

- Base at pass start: `1f1bd84c` (already at origin/main tip)
- Refreshed once: prior base `1f1bd84c`, new base `34f771a95`; clean rebase
- Committed head: `7820cfac2`

## Commits on the leaf branch

- `2f15194e3` criterion tests (plan.synthesis commit, retained)
- `83405d751` script, ingest-doc rewrite, triage/notes edits, recording comment
- `014673be2` skills:typecheck narrowing fixes
- `7820cfac2` biome error-level fixes (control-char regex, forEach return)

## Changed files and reasons

- `scripts/ingest-spider-findings.ts` (new): the one ingest step — preflight
  relay, manifest-first discovery, registry-order handlers, `{provenance,
  findings}` write, both mappers. Exit 0/1/2 per plan D1.
- `subroutines/validation/spider-findings-ingest.md`: Process steps 2–10 →
  single script call; Extraction Notes column cut; `structured-data-detail`
  gains Required `Address`,`Issue Severity`,`Issue Message` and Optional
  `Name`,`Format`,`Validation Type`; `sitemaps` Output Categories → `none`;
  table-only rules moved to Conditional Handler Rules; orphan rule dropped
  (mapper owns `sitemap_only_orphan`).
- `subroutines/validation/spider-findings-triage.md`: literal-facts/judgments
  sentence; orphan rows name the `sitemap_only_orphan` fact.
- `docs/consumer-design-notes.md`: root-object clause (`provenance`,`findings`,
  then mapper sections); findings carry no `id`.
- `test/ingest-spider-findings.test.ts`: six criterion tests + raw-cell
  expectation builder; scrubbed during implement (see repairs).
- `test/ingest-recording.test.ts`: header comment restates the recording as
  pre-script evidence, per D11.
- `.claude/skills/test-audit-backlink-portfolio/test/pack-selection.test.ts`:
  select/verify accept the script's G2b pack (C4).
- `coverage-inventory.test.ts`: script pack feeds coverage counts (C4); run
  site keyed on manifest host (implementation note 1).
- `integrations/tests/seo-spider-subroutines.test.ts`: four pins rewritten
  per D11 (Run-Artifacts header without Extraction Notes; page speed row;
  schema-values-input row; sitemaps `none` + `sitemap_only_orphan`).

## Proof results (all on committed head `7820cfac2`)

- `akrogon run-check --name c1-bundle -- bun test --isolate ./.claude/skills/test-audit-technical-seo/test/ingest-spider-findings.test.ts` → 6 pass, 0 fail (check-c1-bundle-1795042876673-3510558.log)
- `akrogon run-check --name c4-select -- bun test --isolate ./.claude/skills/test-audit-backlink-portfolio/test/pack-selection.test.ts` → 20 pass (check-c4-select-1795042563172-3221610.log)
- `akrogon run-check --name c4-coverage -- bun test --isolate ./.claude/skills/test-audit-backlink-portfolio/test/coverage-inventory.test.ts` → 9 pass (check-c4-coverage-1795042563840-3222181.log)
- `akrogon run-check --name pins -- bun test --isolate ./integrations/tests/seo-spider-subroutines.test.ts` → 24 pass (check-pins-1795042498548-3195868.log)
- `akrogon run-check --name seo-suites` → ingest-recording + seo-findings-ingest + page-inventory + sitemap-membership: 46 pass (check-seo-suites-1795042505414-3197387.log)
- `akrogon run-check --name integrations-seo` → seo-spider-shared + seo-spider: 46 pass (check-integrations-seo-1795042507723-3198761.log)
- `akrogon run-check --name skill-seo-all` → full technical-seo suite: 97 pass (check-skill-seo-all-1795042515800-3199451.log)
- `akrogon run-check --name skill-backlink-all` → full backlink suite: 91 pass (check-skill-backlink-all-1795042528404-3201511.log)
- `akrogon verify` → green receipt on `7820cfac2` (final line: `verify leaf 7820cfac264de2ef4119253c4e18190a9e326a27: green`)

Wall times: each run-check under 5s of test time; `akrogon verify` ~4 min.

## Repairs during the pass

- Test-builder parity scrubs (same file, own commits): builder kept `""` cells
  while the script omits them → builder findings now `clean()` evidence;
  `claimedByRow` leftover removed; `filePresent` gains `raw/` existence;
  `ctx.internalAll` shape fix; `h1` emits `h1_1_length` without metrics;
  banned-regex no longer flags literal `issue_severity`/`missing_columns`.
- Scratch drift-copy (criterion 2) mirrors `_shared`, symlinks `integrations`
  + `node_modules` so the spawned preflight resolves its transitive imports.
- `skills:typecheck` and biome error-level findings fixed in two follow-up
  commits (listed above).

## Known limitations / unverified

- No agent-stage re-recording under the new doc (needs an operator
  paid-recording grant; not requested).
- Positive-path pagespeed/schema-values facts are mirrored against committed
  fixture artifacts, not a fresh crawl.
- The `check.ingest-spider` naming in plan.md maps to the c1-bundle suite;
  there is no separate check label for criterion 7 beyond it.

## check.fix pass (2026-11-19) — six items handed by B

- **review-B F1** — `readCsv` trimmed raw cells; committed 155-char meta
  descriptions emitted at 154 while `metrics` recorded 155. Trim removed in
  product and expectation reader. Red on pre-fix head (emitted 154 vs raw
  155, `55af57669`).
- **review-B F3** — criterion-2 test only covered row-without-emitter. Added
  the emitter-without-row case: `page-titles` row deleted in the scratch doc,
  patched copy with the reverse check disabled writes a pack (proving the
  break), real script exits non-zero naming `page-titles`. `2da4717ba`.
- **review-A F1** — `redirect-chains` hops used key `content`; contract says
  `address`. Renamed both sides + populated-chain test (red: `check
  fix-af1-red: 1`, green `check fix-af4-green` suite). `3998e5eb6`.
- **review-A F3** — `crawl_depth` now emitted on all internal-all URL/rel
  findings. Red shown on pre-fix script (`check fix-af3-red`, triage-rule-edges
  missing findings). `07b9bc747`.
- **review-A F4** — pagespeed findings emit `metrics.value` (lab `score`,
  field/origin first-metric `p75`; measured-only). Synthetic positive artifact
  case added. Red `check fix-af4-red: 1`, green suite `check fix-af4-green`.
  `baea506d8`.
- **review-A F5** — `amp` finding carries `facts: ["amp_relationship"]`;
  builder corrected to cite `internalAll.name` (B's F2 fix source side).
  Red `check fix-af5-red: 1`, green `check fix-af5-green`. `a8fb32383`.

Model-choice readings recorded under plan.md `## Implementation notes`
(2026-11-19 entries). Phase machinery rebased onto origin/main `72531bad6`
mid-pass — all commits replayed cleanly.

### check.fix close-out

All six `Handed to A` items repaired with red-before/green-after receipts
(logs `check-fix-*` under `implementation/`). Head after phase rebase:
`5625dae20` on `origin/main` `72531bad6`. Moved `check.fix → check.review`
for B's re-check of the repair diff `cd94b8401..5625dae20` (SHAs rewrote in
the phase rebase; repair order preserved).
