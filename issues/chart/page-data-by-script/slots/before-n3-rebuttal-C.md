# Rebuttal, slot C (page-data-by-script / before-n3, 2026-11-24)

No disagreement with A's option (a). Two disagreements on how `forks/before-n3.md` records slot C's findings:

## 1. `## Question` and `## Findings` understate C 5 (`hooks:selftest` count and causes)

**Where misstated:** `forks/before-n3.md` (`## Question`, `## Findings` bullet 2) says "four tests feed its output to `verify-composition-coverage.js` and `check-extracted-entries.js`, which require `blocks[]` (B F6, C 5)" and "Either it takes the two readers in or it states an output they accept (B D2; C 5)."

**Evidence:**
- C 5 identified **five** `hooks:selftest` files on main (`cd021adb3d`): `.claude/hooks/tests/extract-template-family-spine.test.ts`, `heading-only-extraction.test.ts`, `reader-consistency.test.ts`, `template-shared-source.test.ts`, and `media-intake-spine.test.ts`.
- Three of those fail independently of `verify-composition-coverage.js` and `check-extracted-entries.js`:
  - `reader-consistency.test.ts` and `extract-template-family-spine.test.ts` assert exact byte-equality against committed `blocks[]`-shape goldens (`fixtures/reader-consistency/project/src/data/service/*.json`, `fixtures/composition-spine/extract-script/{drain-cleaning,plumbing}.json`).
  - `media-intake-spine.test.ts` invokes `extract-template-family.ts` on minimal sections with no `binding` and no `shape` (asserting raw `images[].media_path`).
- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` also imports `splitTitleDescription` from `lib/composition/section-contract.js` expecting `{ title, description: '' }`.

**Consequence:** Understates the real scope of option (b) (widening only the two readers and four tests still leaves `hooks:selftest` red and risks breaking `test:check-extracted-entries` if `splitTitleDescription` changes in place) and drops `media-intake-spine.test.ts` and `splitTitleDescription` from the N3 rework record.

## 2. `## Findings` drops four rework blockers from C 4 and C 8

**Where omitted:** `forks/before-n3.md` (`## Findings` bullet 3) lists the rework items carried into the N3 rework, omitting four blockers from C 4 and C 8:

1. **Offer `--landing-census` CLI gap (C 8):** `.claude/skills/_shared/scripts/family-membership.ts` (`loadCensus`) builds the offer manifest in-process because landing copy folders have no `manifest.yaml` on disk, while `extract-template-family.ts` requires `--writer-manifest <file>`. `custom-and-status-page-data` omits `--landing-census` and `--offer-slug` from the derivation script interface.
2. **`StatusPanel.astro` schema and `meta` requirement (C 8):** `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` (`Step 8: Emit Status Pages`) and `.claude/skills/dev-build-astro/scripts/generate-status-pages.mjs` expect `meta.{title,description}`, `hero.{eyebrow,title,lead}`, `block.{heading,body}`, and `home` — not the typed-prop section schema — and `generate-status-pages.mjs` skips emitting the page (`STATUS_PROP_UNSATISFIED`) if `meta` is absent (which `page-data-derivation` criterion 7 allows when `--meta-lookup` is omitted).
3. **`phases/rebuild.md` input mismatch (C 4):** `.claude/skills/dev-build-astro/subroutines/phases/rebuild.md` (`Input`, `Step 1: Run Production Build`) takes `project_path` alone (no writer manifest, compositions, or secondary list); wiring "every phase and gate" to the build entry command breaks redirect-only rebuilds unless `rebuild.md` is explicitly exempted or given derivation inputs. (`phases/build-verify.md` `Step 1: Run Production Build` and `phases/whole-skill-default.md` are also omitted from `page-data-build-entry` `Owned`.)
4. **Buffalo snapshot page list and working-tree path (C 8):** `forks/page-data-design.md` (`## Taken`, Q7) omits five pages required by `custom-and-status-page-data` (`contact`, `services`, `locations`, `commercial-pest-control`, `terms`), and no draft records the local filesystem path to Buffalo's gitignored `.spec/` working tree.

**Consequence:** Because option (a) defers all six drafts to one rework at N3 using `before-n3.md` as the recorded gap list, omitting these four items leaves them unfixed in the reworked drafts and stalls implementation when N3 clears.
