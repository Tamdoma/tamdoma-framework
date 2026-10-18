# Review A: purchase-capture (check.review, blind)

Base reviewed: `5319be6502399d03d1aa668cfd3b963a0cb1afb2` (origin/main).
Head reviewed: `17dc9c41461e9258720b24819fa4dc4da54444c6` (14 commits, 235 files, +10741/−28).
Debate: `debate: "no"` — no positions/rebuttals expected.
Non-recording diff reviewed in full: `capture-website.ts` (+393), `capture-shared.ts`, `capture-review.ts`, `capture-local.ts`, `capture-landing.ts`, `replay.ts`, `capture-ecommerce.test.ts` (222).

## Evidence read

- plan.md D1–D11, criteria→proof table, brief done-criteria 1–6, design exclusions.
- Driver diff: gate before `createReplayConsumer`; flags rejected for non-ecommerce and for `ecommerce+X` (exit 2); `runSlots`/`runSession`/`writeRecording`/`seedConsumer`/`runCase` new params all optional → `capture-local.ts` compiles and existing recordings untouched (all recording changes additive: `model_usage`, `tier_check`); `SessionOutcome.tier` threaded through `capture-landing.ts` (`a9346c534`).
- `ecommerce/good/meta.json`: 3 sessions, `tier_check.pass=true` each (prep/write-1 sonnet-5-5 high, review opus-5-5 medium — matches standing-design pins).
- `ecommerce/good/verdict.md`: revision = HEAD `13ab46ee5`, ISO `recorded_at`, command, 9 product×fact rows (`cooler-tote storage_handling` known → `absent`; honest non-propagation, per plan's known limitation).
- `ecommerce/omit-fact/review/planted-page.json` names `product-pages/pantry-pack.md`; `review/before/product-pages/pantry-pack.md` byte-equals `pages/omit-fact/pantry-pack.md` (test asserts; spot-checked).
- `ecommerce/missing-record/`, `missing-fact/`: exactly `01-prep/`, `artifacts/business/products/` variant trees, no `02-*`, no `verdict.md`.
- `ecommerce/README.md`: accurate post-fix (`records/<name>/` flat trees, recapture block names the broken gate).
- Gate: `--fixture broken` exited 1 naming `business/products/catalog-overview.md` pre-launch (report + my own run earlier today at `773c928c0`; head moved only by empty citation commits since).
- `akrogon verify` receipt: `verify cheap: 0`, `verify leaf 773c928c0: green`; subsequent commits `1d73e496a`, `09f80886d`, `17dc9c414` are `--allow-empty` citation commits, no code change.
- AREA.md rule: no `AREA.md` in the diff; `docs/reference-index.md` names none of the changed files. No documented behavior changed beyond `ecommerce/README.md` (new) and the driver's own header comment (verified accurate).
- Proof freshness: `capture-ecommerce.test.ts` green at `773c928c0` (`check ecommerce-tests: 0`), the commit where the last test change landed; recording commits precede it; test input files unchanged since → proof is current.

## Fix

- **F1 — `capture_command` drops the ecommerce flags in every variant recording.** Source: `captureCommand(captureCases)` builds the command from `caseNames.join('+')` only (`capture-website.ts:990-991`, called at `:1059` and `writeMeta` `:994`), so `--records`, `--prep-only`, `--page-variant` are dropped. Realistic source: the driver's own flag handling on the runs that produced the committed recordings — `--case ecommerce --records missing-record --prep-only` recorded `--case ecommerce`. Consequence today: every variant recording's `meta.json` (and `omit-fact/verdict.md` `command:` line) states a command that, run verbatim, produces `ecommerce/good/` and wipes the committed good recording — provenance is wrong on 4 of 4 variant artifacts (`check command-provenance: 0`, `implementation/check-command-provenance-1792311972961-3027390.log`). Criterion hit: done-criterion 6 (the verdict records "the command") and the recording-contract role of `capture_command` in `meta.json`; plan D8 names command provenance as part of the verdict. Suggested shape: build `run.command` from the actual argv tail (script path + `--case` + ecommerce flags), keep `capture_command` for non-ecommerce unchanged; then correct `meta.json`/`verdict.md` command lines in the three committed variant recordings to the commands actually run (the commands are known — plan.md live-run block and `ecommerce/README.md` recapture block), or re-run them; both are in-band for the repair seat.

## Nits

- **N1 — zero-batch path fails obliquely.** If `batch-lane create` emitted no handoffs, `reviewEcommerce` would be called with `batchRels[0] === undefined` and `reviewHandoff` would fail later inside its own assembly, not at the point of cause. No realistic source today: the committed fixture produces exactly one batch and prep publishes `_batch-assignments.yaml` first. Would promote if a multi/split-batch or empty-batch ecommerce run is added.
- **N2 — `--fixture` swaps the gate target only, never the seed tree.** `--fixture <name>` on a valid alternate fixture would gate `ecommerce/<name>` but still seed `ecommerce/business` + `ecommerce/inputs`. Plan D5 reads this as gate-only, so it matches spec; only the broken-gate variant exists today. Would promote the day a second real fixture lands.
- **N3 — `applyEcommercePageVariant` overwrites every written page sharing the basename across subdirectories.** All subdirs under `ECOM_CONTENT_REL` are candidates. Fixture IA yields unique page basenames today; a future duplicate-basename page would get an unintended overwrite.
- **N4 — voc frontmatter holds all fixture content; no body sections.** Matches `check-voc-research` `usable` and the real prep run passed, but the file's shape differs from other fixture voc docs (frontmatter + prose). Documentation-only shape concern.

## Verdict: fix

One Fix (F1). Everything else verified green: gate, flags, variants, recordings, verdict content, tier/cost/model fields, prep-only layout, planted page, README, citation trailers.
