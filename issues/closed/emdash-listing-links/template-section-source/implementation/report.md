# Implementation report: template-section-source

## Base and head

- Base (`AKROGON_BASE` from `akrogon config`): `12d12a29713a1505b88196347ff1aa65f2d47f30`
- Committed head: `286f6ac0220c2bab9ccd1658376564cdde98e396` (`fix: seed template sections from sections container`)
- Refresh: fetched `origin` before the first step and again after the last commit. `origin/main` stayed at the base both times, so the branch did not move and no rebase was needed. Prior and new base are both `12d12a29713a1505b88196347ff1aa65f2d47f30`; prior and new head at the second refresh are both `286f6ac0220c2bab9ccd1658376564cdde98e396`.

## Changed files

- `.claude/skills/dev-build-emdash/scripts/build-seed.ts` — at the routed-template loop and the legacy data-dir family loop, `buildPageEntry` now receives as `dataSections` the document's `sections` when it is a non-null, non-array object, otherwise the document root. `data` stays the whole document. This restates the `collectSectionIds` container rule from `fill-local.ts` at both call sites (plan G1, G2). Custom pages keep their existing `doc["sections"]` read.

No test files changed and none were added (plan G3). No doc was affected (plan `## Docs affected`).

## Commands run

- `akrogon config` and `akrogon status template-section-source`: config read once at pass start; `AKROGON_BASE` as above, no missing credentials needed for this leaf's proofs.
- `akrogon run-check --name criteria-green -- bun /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-listing-links/template-section-source/recorded-run.ts` on head `286f6ac0220c2bab9ccd1658376564cdde98e396`: exit 0. Kept log: `check-criteria-green-1797276046348-4091888.log` (`check criteria-green: 0 ...`). The run copies `test/fixture-root-routes` (routed path) and `test/fixture` (legacy path), wraps one page in each under `sections`, and compares leaf and base entries. Wall time: about 1 minute (log timestamps 20:20:39 to 20:20:46 for the kept log write after an 8-run script; plan size is minutes).
- `akrogon verify` on the committed head: `verify leaf 286f6ac0220c2bab9ccd1658376564cdde98e396: green`. Receipt logs: `check-setup-1797276054210-4095190.log` (exit 0) and `check-cheap-1797276063091-4095190.log` (exit 0). No `merge_checks` were run.

## Proof results

Recorded run on head `286f6ac0220c2bab9ccd1658376564cdde98e396`, kept log `check-criteria-green-1797276046348-4091888.log`, result `RESULT PASS`:

- Criterion 1 (sections-form blocks, both paths): `PASS routed/criterion1-sections-leaf-blocks types=["body_prose","faq"]` and `PASS legacy/criterion1-sections-leaf-blocks types=["body_prose","faq"]`, each with the sections-form leaf entry's `data` deep-equal to the root-form base entry. The base sections-form entries produced `blocks=[]` (`PASS .../criterion1-sections-base-no-blocks types=[]` on both paths), matching the red run recorded in `plan.md`.
- Criterion 2 (root-form unchanged): `PASS routed/criterion2-root-leaf-equals-root-base` and `PASS legacy/criterion2-root-leaf-equals-root-base`.
- Criterion 3 (hero from `sections.hero`): `PASS routed/criterion3-hero-from-sections eyebrow="Locations" title="Ants"` and `PASS legacy/criterion3-hero-from-sections eyebrow="Locations" title="North Town"`.

## Known limitations

- None within the leaf's owned surfaces. Template sections whose lookup key differs from the extracted consumer key stay skipped, per the design exclusions; that lookup is owned by #1069, not this leaf.
- No unverified criteria: all three done-criteria are shown by the recorded run above.
