# Map rebuttal — Slot C (disagreement-only)

## Misstatements of C and factual errors

- **X4 (`leaf verify`):** Misstates C and repo state. `map-C.md` (`C2`) kept full verify *at merge* (`4a`), not leaf. `issues/config.yaml` already sets `checks: cheap` (`framework:verify:cheap`) at leaf and `merge_checks: verify` (`framework:verify`) at merge. B's touched-folder leaf runner adds path-mapping plumbing without fixing `verify`'s 49% red rate; cutting bloated/flaky tests first fixes merge verify without another selector.
- **X6 (`freeze meaning`):** Misstates C. `map-C.md` (`C11`, fork 1b) was an *alternative* (C recommended deleting unpinned versions under git history) solely for published satellite renderers pinned by live builds, not general freeze. B's git-tag deletion risks breaking mid-walk consumers on `admin-factory-update` until bulk-deletion handling (`N5`) is proven.
- **Agreed facts (proof scripts):** Lists only 12 `run-*-proof.ts` files (407 KB); `.claude/workflow/scripts/` holds 35 proof/scratch/trace/record scripts (966 KB), 18 dead or test-only.

## Disagreements under "Where slots differ" (X1–X11)

- **X1 (checks before walk control):** Disagree with B. Violates locked `1a` order (`whole removals`, `test estate`, `walk control`, `dev-build-astro`) and wastes churn editing/re-testing the doomed hook engine right before replacing it. Under `6a`, retired hook checks are never ported into the rebuild; skill `verification-gates.json` checks live outside walk control.
- **X2 (who advances a phase):** Disagree with B if "only the advance command" drops automatic non-checkpoint progression. Currently `deleteBlueprintPhaseRecords` is split across `advance-phase.ts`, `posttool-core.ts`, and `hook-state-checkpoint.ts`. Keep one pure phase-engine library called by `advance-phase` and a thin hook boundary, ending three-way drift without forcing manual advances every phase.
- **X3 (effort evidence):** Disagree with B ("record and do not stop") on objective misconfiguration: silently logging a downgraded model or effort cap surfaces only after burning a batch's tokens. Keep a ~50-line pre-dispatch check for objective `effort-guard.ts` failures (`model-not-available`, `effort-cap-below-pin`) and delete the 1,376-line transcript scraper (`effort-evidence.ts`, `effort-evidence-reconcile.ts`).
- **X5 (recorded transcripts):** Disagree with B (deduping 44.8 MB leaves ~212 MB raw transcripts in git) and A (replacing replays before `C3` breaks `6a`'s "passing existing replays" proof). Trim to <15 MB keeping one minimal replay per spine before `C3`, then adopt sparse headless E2E afterward.
- **X7 (merge thin operator skills):** Disagree with B ("not now"). Eleven 40-line `admin-satellite-*` folders plus 5.6k lines of `meta-*` prose add catalog tokens, `inject-context` spawns, and scanner surface every session; collapsing `admin-satellite-*` into one subcommand-routed skill (`2a`) is mechanical in `C7`.
- **X8 (page assembly by script in `dev-build-astro`):** Disagree with B. Writing a deterministic Astro page generator in the #1 churn skill (912 commits) adds brittle code and violates `4a` (deterministic code for objective checks/augmentation, not generators replacing model handling of `phases/page-assembly.md` composition maps and `offer_slug` variants).
- **X10 (satellite out of scope):** Disagree with B. `package.json` runs `test:renderer-expectations` (26 frozen versions / 51 MB) in `framework:verify:rest-d` plus seven satellite suites in `framework:verify:core` and `rest-a..d` on every non-satellite merge, breaking on host Bun upgrades (`RENDERER_RUNTIME_UNTESTED`, `LESSONS.md`). Ignoring it taxes every non-satellite leaf.
- **X11 (dead-check method):** Disagree with discounting B's "already only warn" class. `validation-profile.ts` still ships three profiles (`strict`/`balanced`/`fast`) and runs all six warn-only validators and tests every session; delete them whole under `5a`.

## Material items dropped by the merge

- Zero-consumer workspaces `apps` and `global`, plus shipped fixtures `fixture-extension-proof.md` and `.claude/extensions/fixture-extension-proof/`.
- Dead/legacy parts: `admin-fetchmerge`, `admin-apply-framework-update`, `admin-schema-sync`, `meta-create-extension`, `dev-build-astro/scripts/migrate-to-baseline.js` (`8a`), `integrations/portal/` (zero callers, reference until `N8`), empty root `seo/satellite-network/`.
- 109 skill checker scripts (35.7k lines) outside hooks.
- Four fog items: external `skill: blepsis` in `data-led-pr-campaign.md`; 125 statically unreferenced dynamically-loaded subroutines; open `issues/open/walk-exits/deferral-unit-supersede` colliding with `C3`; `akrogon` boundary (1,748 `merge_turn` waits + `/learn-issues` preventive checks regrowing bloat unless seeded per `8a`).
