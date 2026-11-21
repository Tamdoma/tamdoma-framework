# Final-shape check B: operator-network-spread

Slot B, 2026-11-19, main 34b0efd19. Defects only. Paths are relative to the framework repo root.

## Fork provider-exclusion

### Mechanism: repo-level path derived from the canonical config location, missing file = empty list

No defect.

- The only production scanner of that directory skips non-directories (`.claude/skills/arch-plan-satellite-network/scripts/init.ts:127`).
- Fixture and replay configs sit in a `control/` folder (`.claude/workflow/scripts/run-satellite-live-replay.ts:170`), so they fall outside the canonical layout and see an empty list, as the Taken text says.
- Condition: the derivation must test both the file name and that the folder name equals `network_id`. A file-name test alone would make `fixture-network/control/` look canonical.

### PD1. "Validation refuses a listed provider in providers.json, so `--check` returns STALE" describes the wrong cause

- On main `--check` returns exit 4 because the rebuilt file differs from the frozen one (`.claude/skills/arch-discover-providers/scripts/build-providers.ts:533-552`). The filter alone produces that.
- A refusal inside `validateProviders` is a `HaltError`, and `main` turns it into exit 1 (`build-providers.ts:583-587`). SKILL.md Process step 2 halts on exit 1.
- `validateProviders` also has one-argument callers outside the skill (`.claude/skills/arch-differentiate-satellite-anatomy/test/provider-contract.test.ts:126-172`).
- Consequence if built as written: a late addition halts the preflight where the fork promises a rebuild.
- Fix: the leaf states that STALE comes from the rebuild comparison. Any list refusal stays inside `buildProviders` on its own output and never runs on the frozen file.

### PD2. Late addition that drops a city under `min_providers` has no route back to search

- `runCheck` calls `buildProviders` (`build-providers.ts:533-536`). The under-minimum halt exits 1, and step 2 halts on exit 1.
- Exit 3, the only route to `discovery/search-providers`, fires only on a missing observations file or missing `maps_read` (`build-providers.ts:514-528`).
- Consequence: the reporter's case (14 to 13 per city) dead-ends whenever `min_providers` equals the old count. The only way forward is deleting `provider-observations.json` by hand, which repeats every Maps read in every city.
- Fix: a done-criterion for the route. Either `--check` returns 3 when a city is under minimum with at least one exclusion applied, or the halt text names the operator step. A picks.

### PD3. Domain matching assumes `website.value` is a URL

- The schema allows any non-empty string (`.claude/skills/arch-discover-providers/schemas/provider-observations.schema.json:25-47`, `:163-165`).
- A bare host such as `acme.com` makes `new URL()` throw a `TypeError`. `main` rethrows non-halt errors (`build-providers.ts:588`), so the run ends with a stack trace instead of a `HALT:` line.
- Fix: a done-criterion with one right answer for an unparseable website (halt `PROVIDERS_SCHEMA_INVALID` naming the provider).

### Mechanisms with no defect

- Name plus domain keys.
- The client-listed halt.
- The excluded-count halt text.
- The search step being told the list. Its proof limit is already stated in the fork.

## Fork identity-text

### ID1. Two catalog checks halt every run once the catalog loses `about_title`

- `loadIdentityPool` runs `assertAboutTitleCatalog` on the catalog (`.claude/skills/arch-define-entity/scripts/generate-persona.ts:501-504`). The preview does the same (`.claude/skills/_shared/scripts/site-draws.ts:646`).
- A record without the field normalizes to an empty string and halts `about_title_catalog_invalid` (`generate-persona.ts:510-512`).
- Consequence: every persona generation and every preview halts. The Taken text moves the check to the freeze but does not remove these two calls.
- Fix: name both removals in the leaf. `arch-define-entity/test/about-title-catalog.test.ts:33-38` asserts 20 catalog titles and must move to the network file.

### ID2. The persona writer is a missed consumer

- The persona's `editorial_identity` is the catalog record, written by `generatePersona` (`generate-persona.ts:443-455`). The sitemap reads the title from the persona (`.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts:746`).
- The Taken text names only `network-plan.ts` and `site-draws.ts`. The title must enter through the `generatePersona` handoff, as `business_name` does (`.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts:1359-1361`). Otherwise the plan must rewrite the persona after it is written, which makes two writers of one file.
- `arch-define-entity` is a dispatchable skill. Its handoff validation, SKILL.md and `kit/quickref.md` change with it.
- Consequence if missed: `generate-sitemap.ts:746` falls back to `titleize(rawSlug)` and publishes "About Us" again with no halt.
- Fix: the leaf's file list gains `generate-persona.ts` and the skill's handoff text. A done-criterion says a fresh site never reaches the sitemap generator without a title.

### ID3. Step order against topic-ownership is unspecified, and one order fails

- The owned build runs the draw gate (`.claude/skills/arch-discover-providers/scripts/build-pools.ts:1383-1389`). On a planned network it runs through `runProspectiveBuild` (`build-pools.ts:1350-1352`). The gate is the shared preview.
- If the preview halts on a fresh site with no title, the ownership step's own build fails on every new network unless titles are frozen first.
- If titles are frozen before the stock pools exist, `runCheck` sees a non-empty `pools/` folder, skips `EMPTY` and halts `FROZEN_POOLS_INVALID` on the first missing stock file (`build-pools.ts:961-971`).
- Consequence: only one order works. Stock freeze, then title freeze, then the owned build. The Taken text only says "before `finalize/dilutor-fit` and `finalize/topic-facts`".
- Fix: state the order in the fork. Give the title freeze a build mode that skips the draw gate, as the plain stock freeze does (`build-pools.ts:1274-1277`).

### ID4. The exit 4 verdict needs its own stop class in the preview

- `parityGate` turns only `TopicOwnershipStop` into exit 4. Every other preview failure rethrows or becomes `POOL_DRAWS_FAILED`, which is exit 1 (`build-pools.ts:908-921`).
- Consequence if missed: a missing title surfaces as a halt, not as the resume request the fork describes.
- Fix: a done-criterion that `--check` prints the `about-titles.json` verdict and returns 4 on a network whose only gap is a missing title.

### ID5. "Frozen by build-pools.ts on live networks" contradicts the recorded build on main

- On a recorded live network the build writes `citations.json` only: "the plan owns every other pool file" (`build-pools.ts:1017-1036`). It refuses `--ownership` (`build-pools.ts:1354-1358`). The recorded check validates citations alone (`build-pools.ts:990-1014`).
- Consequence: the title freeze needs a new write arm on recorded live networks. That is a new mechanism the Taken text does not name.
- Related gap: a live network where every site already has a persona needs no title. If an absent file reports `MISSING` there, every deployed network returns exit 4 on its next citation refresh and is sent to a model step with nothing to write.
- Fix: the verdict is computed from need (fresh sites without a title), never from file presence.

### ID6. "Kept persona" is narrower in the code than the Taken text needs

- In `network-plan.ts`, kept means an affected site staged from a snapshot in an update run (`:1109-1138`). Unaffected deployed sites are peers, read from disk (`:1075-1079`).
- Consequence: "one title per config site that has no kept persona" read literally demands titles for every peer of a live network. The catalog check "plus the kept personas' titles" would skip peer titles, so a new site could repeat a peer's About title.
- Fix: word it as "sites that draw fresh in this plan", and run the distinctness check against every recorded persona title in the network.

### ID7. Config-hash binding with byte-identical carry-over

- A planned network's config is hash-locked (`network-plan.ts:624`), so the binding never goes stale there.
- On a live network the live config may drift. The draw seed is the ledger hash (`build-pools.ts:889`, comment at `:306`).
- Consequence: binding to the live config hash returns `STALE` after any config edit, and the resume route starts a model step that carries every title over and writes nothing.
- Fix: bind to the same seed hash the ownership record uses, or let the freeze rebind by script when every needed title is present.

### ID8. Missed consumers of the hand-seeded titles

Every fresh preview or plan needs a title source after this change. The Taken text names the fixture network only. Twenty files call the preview or the plan (grep `previewSiteDraws|runPlan(`). These need a seeded title input or a helper:

- `.claude/workflow/scripts/run-satellite-live-replay.ts:1293-1317`. It stages research by running `build-pools.ts --check`, accepts exit 0 or 4, then freezes ownership "absent-only". It has no title step, so the plan that follows would halt.
- `.claude/workflow/scripts/record-topic-ownership.ts`. It replays the pool build and the preview after the session (header comment, lines 3-14), on `three-theme-network`.
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`, `three-theme-network.test.ts`, `topic-ownership-fixtures.test.ts`.
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-topic-facts.ts`.
- Synthetic-config suites that build networks in code:
  - `arch-plan-satellite-network/test/network-plan.test.ts`, `site-draws-preview.test.ts`, `dilutor-fit.test.ts`, `appended-page-records-e2e.test.ts`, `topic-ownership-plan.test.ts`, `one-client-link-e2e-runner.ts`, `replan-kill-child.ts`.
  - `arch-discover-providers/test/pool-parity.test.ts`, `topic-ownership.test.ts`, `topic-ownership-absent.test.ts`.
  - `arch-define-entity/test/editorial-identity-e2e.test.ts`.
  - `arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts`.
- Pins that hold only if the seeded titles equal today's drawn titles: `BASE_PREVIEW_SHA256` (`arch-discover-providers/test/topic-ownership-absent.test.ts:20`) and the per-site hashes in `arch-plan-satellite-network/test/fixtures/plumbing-plan-baseline.json`.
- `plumbing-plan-baseline.json` changes regardless. It hashes every file under the artifact root (its `_note`), and `pools/about-titles.json` is a new file.
- Not checked: `run-satellite-update-replay.ts`, the pilot-trials snapshot contents and the homepage-chain seed. Each needs a seeded file only if it plans a site fresh.

Consequence: the leaf is larger than "seed the fixture". Without a shared test helper, each suite hand-writes titles. That helper is a fixture helper, not machinery.

### Mechanisms with no defect

- Title source grounded in the site's config. Residual already raised in my rebuttal R7: the title can disagree with the drawn identity's `topic_focus`.
- The fresh-site halt.
- The `site_reason` writer rule and its separate re-record leaf.
- The plan input hash picks the new file up without a change (`network-plan.ts:191-200`, `:633-634`).
- `generate-sitemap.ts` needs no change beyond ID2.
