# Chart map: analytics-port (Slot C)

Baseline: Buffalo's `.claude/installed-release` at `f772a0b07` is `33ddfafc53` (release of framework main `1533d719d7`). Reference range `f772a0b07..12d61837f6e7` touches **182 files** (54 non-fixture, 128 fixtures). Zero later Buffalo commits touch analytics.

## 1. Port mechanics & framework drift

| Seed group | Count | Copy whole (no FW drift) | Hunk merge (FW drifted since `1533d719d7`) | Real 3-way conflicts (FW commit) |
|---|---:|---:|---:|---|
| New code (`google-api/index.ts`, `google-targets.ts`, `check-google-access.ts`, `apply-gtm-api.ts`, `apply-gtm-api.test.ts`) | 5 | 5 | 0 | None. `_shared/libraries/secret-env/index.ts` exports (`resolveSecret`, `readSecret`, `registerSecret`, `redact`) match; `tsconfig.skills.json` already includes `.claude/skills/**/*.ts`. |
| Changed code (`SK/scripts/*` ×5, `run-execute-branch-live.ts`, `SK/test/*` ×2, `.claude/hooks/tests/*` ×4) | 12 | 9 | 3 (`analytics-config-contracts.test.ts` `82c1f45eb9`; `validate-handoff-schema.test.ts` `6a5d9945b5` et al.; `context-loading-coverage.md` `b0014b809f` et al.) | **`context-loading-coverage.md`** (`b0014b809f` et al.): `arch-create-analytics-config` row differs in target count (`22` vs `19`) and `output/write-deliverables` libs; regenerate via `scan-context-loading.ts`. |
| Templates, docs, blueprints | 28 | 15 | 13 (`analytics-tracking.md`, `SKILL.md`, `config-schema.yaml`, `contracts.md`, `quickref.md`, `implementation-guide.md.j2`, `goal-event-mapping.md`, `write-deliverables.md`, `dev-build-astro/subroutines/analytics/gtm.md`, 3 website blueprints, `.env.example`) | **`SK/SKILL.md`** (`e52c065536` dropped `key-inputs`/`key-outputs` catalog columns; `6d2f1f9286` wired `open-event-items.ts`): touches the exact subroutine catalog rows Buffalo deletes/updates. All other 12 dual-changed files merge cleanly in 3-way diff. |
| Removed files | 9 | — | Delete all 9 (0 FW drift since `1533d719d7`) | None. |
| Fixtures (`SK/scripts/fixtures/{gtm-import,offer-import,analytics-apply}`) | 128 | 128 | 0 FW drift under `SK/scripts/fixtures/` | None. FW's new `SK/test/fixtures/{consent-jurisdiction,open-event-items}` are untouched. |

Note: `context-loading-coverage.md` and the 3 blueprints had minor local Buffalo diffs even at `f772a0b07` vs `1533d719d7`; always apply `git diff f772a0b07..12d61837f` as hunks onto framework HEAD rather than copying those files whole.

**Seed commands on framework main (`package.json`)**:
- All 4 `--self-test` scripts (`verify-gtm-import.js`, `verify-analytics-apply.js`, `prepare-offer-import.js`, `verify-offer-import.js`) and all named test files exist (`SK/test/` also gained `open-event-items.test.ts`).
- `bun run skills:typecheck`, `hooks:typecheck`, `hooks:verify` (runs `hooks:typecheck`, `hooks:selftest`, `hooks:parity`, `contracts:verify`, `hooks:verify-libraries`, `hooks:verify-mojibake`, `test:image-prop-wiring`, `test:wiring-checks`) all exist. `test:analytics-selftest-aggregation` is absent (deleted upstream).
- Gap: `framework:verify` runs `test:consent-jurisdiction` (`SK/test/run-fixtures.ts`), `test:open-event-items`, `test:gtm-import-gate`, `test:analytics-apply-gate`, `test:offer-tracking`, and `test:e2e:ga4-click-binding`, but does **not** currently run `SK/test/{apply-gtm-api,declined-import,click-selector}.test.ts`; wire `SK/test/` into `framework:verify`.

## 2. Scope & framework drift compatibility

**Whole range vs code tables only**: Whole range is required by existing framework gates and Signpost 3a:
- `validators:verify-secret-env-index` (`_shared/libraries/secret-env/scripts/verify-secret-env-index.ts`) scans `resolveSecret(...)` literals in source (`google-api/index.ts` calls `resolveSecret("GOOGLE_OAUTH_*")`) and fails if `.env.example` omits them.
- `hooks:verify-libraries` (`scan-context-loading.ts --check`) fails unless `SK/SKILL.md` and `context-loading-coverage.md` reflect the deleted subroutines.
- `analytics-config-contracts.test.ts` and `analytics-preflight-election.test.ts` enforce contracts across `goal-to-gtm.md`, `SKILL.md`, `execute-run.md`, `check-credentials.md`, and the 3 website blueprints.
- Trim commit `bebb975bc` deletes prose restating script rules (Signpost 3a).

**Framework drift added since `1533d719d7` (what the reference never saw)**:
- **Open-event items & standalone GA4 click bindings** (`9f17d681a8`, `6d2f1f9286`, `d5898a9a53`, `02f43369cb`, `b7ba8ff103`, `49881652c5`, `61d609e090`, `593e3dd820`, `c05d513abf`): `SK/scripts/open-event-items.ts` inspects `gtm-desired-state.json` `triggers[]` (`type === 'customEvent'`, `customEventFilter`) and `analytics-config.yaml` (`tracking.custom_events` with `on: 'click'` for `ga4-direct`). Its 3 GTM fixtures (`gtm-cta-click`, `gtm-signup`, `gtm-signup-ecommerce`) have `tags: []`. **Compatible without script changes**: `apply-gtm-api.ts` handles GTM containers only (`APPLY_NEEDS_GTM_CONTAINER` on `ga4-direct`) and `domReady` lead triggers are not `customEvent` triggers.
- **Consent ad signals** (`9d7cd87357`, `a3d593530a`): adds `consent.ad_signals` across `config-schema.yaml`, `contracts.md`, `quickref.md`, `write-deliverables.md`, `analytics-tracking.md`, `dev-build-astro/subroutines/analytics/gtm.md`. Orthogonal to apply scripts; must survive hunk merges.
- **Deferred `gtm.js`** (`73812b9217`, `4de1eab908` in `dev-build-astro/subroutines/analytics/gtm.md`): defers `gtm.js` injection to `load+1.5s`, first interaction, or `DOMContentLoaded` when `?form=` is in the URL. **Interaction with `Dom Ready - Thank You - <goal>` (`domReady`) [low confidence — verify in Playwright]**: when `startGtm()` pushes `gtm.js` inside `DOMContentLoaded`, `document.readyState` is already `'interactive'`; GTM should synthesize `gtm.dom` after `gtm.js` so `status-lead.js`'s earlier `<head>` push is visible before `domReady` fires. Keep `73812b9217` when merging Buffalo's Section 3 header-comment update in `gtm.md`.

## 3. Live Done-when clause

- `apply-gtm-api.ts` (`runApply`) converge branches:
  1. `liveId !== null && ours(live.json)` (`description === SIGNATURE` and `contentDiff(expected, live.json).length === 0`) → `run: "readback-only"` (skips `build()` and `publish()`, runs `GET versions:live` + `listKeyEvents`).
  2. `latest !== null && ours(latest)` → `run: "published-existing"` (calls `publish()`, then readback).
  3. Otherwise → `run: "built"` (creates/syncs `"Tamdoma apply"` workspace, deletes own noted resources, `POST`s variables/triggers/tags, `:create_version`, `contentDiff`, `:publish`, readback).
- **Buffalo container `GTM-WM22RG2N` already runs version 10** from `12d61837f`. Re-running identical Buffalo inputs hits `readback-only`: it proves OAuth refresh, scopes, target lookup, GA4 key events, and live readback, but **does not call `:publish`**. Strictly, `readback-only` does not exercise the publish mutation from framework HEAD.
- **Runner**: an agent leaf seat invoking `bun check-google-access.ts` and `bun apply-gtm-api.ts` (zero model calls; standing design: "Leaf work is agent-owned"). Target identity, container ID, and GA4 property come from operator grant N1.
- **Signpost 6a interaction**: 6a ("no change to the Buffalo site") prohibits mutating the Buffalo repo/site; forcing a new publish onto Buffalo's live production container `GTM-WM22RG2N` risks live client analytics unless N1 explicitly names `GTM-WM22RG2N` (or names another real non-scratch container).

## 4. Seed "Open items" triage

- **Inside this chart (fix or decide by fork)**:
  - *Headless hit proof*: readback matched v7 while `generate_lead` never fired. `SK/scripts/verify-offer-tracking.ts` already implements headless Chromium `/g/collect` capture-and-abort using `_shared/libraries/browser-owner/index.mjs` (see F3).
  - *Stale `outputs.json` on halt*: `apply-gtm-api.ts` writes `outputs.json` only at line 437 (`writeFileSync`); an earlier `ApplyHalt` leaves any prior `outputs.json` intact, allowing `verify-analytics-apply.js` to pass on stale output. Cheap fix: remove `outputs.json` at start of `runApply` + red-first test.
  - *Retried `POST` creating duplicates*: `google-api/index.ts` `exchange()` retries `NETWORK_STATUS`/`TimeoutError` and `5xx` on every method including non-idempotent GTM resource `POST`s (`build()`). Only `429`/rate-`403` (rejected pre-apply) or idempotent endpoints (`keyEvents` with `[409]`) are safe to retry on `POST`.
  - *Stale text*: `SK/verification-gates.json` (`analytics-apply-output` description still says "non-empty variables/triggers/tags" instead of matched readback), `.claude/hooks/tests/analytics-config-contracts.test.ts:389` ("GA4 Configuration tag"), `SK/libraries/spa-tracking.md:40-43` (tells operator to remove default Page View trigger from destination tag). (`dev-build-astro/subroutines/analytics/gtm.md` header comment is already updated in Buffalo's diff; `outputs.json` `property.property_name` holding `properties/<id>` is an existing v2 contract field—leave unchanged.)
- **Separate destinations (out of chart)**:
  - Offer/declined paths emitting a second config tag beside a differently named client config tag (`serialize-gtm-import.js` matches `GA4_CONFIG_TAG_NAME`).
  - Creating GA4 custom dimension for `form_name` (apply marks key events only).
  - `connectors/gsc-api` curl migration (explicitly out of scope in lock #795).
- **Recorded / by design (no change)**:
  - `form_location` omitted unless site appends `&form_location=` to Formspark `_redirect`.
  - Blueprints binding `analytics_election: apply` on preflight (locked default in #795).
  - Unmeasured console import of `dest_ga` JSON (declined path) and GA4 account-link side-effect of `dest_ga` (record as unproven unless checked alongside N1).
  - No rollback on mid-build halt: mutations stay confined to `"Tamdoma apply"` workspace (never published), and rerun syncs + replaces own noted resources.

## 5. Material forks still open

- **F1: Port scope — Whole reference range vs code tables only?**
  - *(a, recommended)* Whole 182-file range, hunk-merged onto framework HEAD (preserving `open-event-items`, `consent-ad-signals`, `e52c065536`, `73812b9217`, blueprint anchors). Removes all 9 dead files and duplicate prose (`bebb975bc`), passes every repo gate. Cost: careful 3-way merge on 16 dual-changed files.
  - *(b)* Code tables + minimal gate-unblocking edits (`.env.example`, `SKILL.md`, `context-loading-coverage.md`). Leaves docs/blueprints/subroutines describing `gaawc` and removed connectors, breaking 3a and inviting agent drift.
- **F2: Live Done-when target & no-op rerun semantics?**
  - *(a, recommended)* Run `apply-gtm-api.ts` on a **non-Buffalo** real GTM container + GA4 property named in N1 so `run: "built"` exercises `:create_version`, `:publish`, and live readback end-to-end without touching Buffalo's production container (honors 6a). Cost: operator must name another real container/property in N1.
  - *(b)* Accept `check-google-access.ts` + `readback-only` on Buffalo `GTM-WM22RG2N` (since `12d61837f` already published v10 from identical code). Zero mutation of Buffalo; does not re-prove `:publish` from framework HEAD.
  - *(c)* Force a `"built"` publish on Buffalo `GTM-WM22RG2N`. Proves `:publish`, but mutates a live client container against 6a's intent.
- **F3: Base-goal headless hit check (`page_view`, `phone_call`, `generate_lead`)?**
  - *(a)* Add a standing Playwright `/g/collect`-abort check (reusing `SK/scripts/verify-offer-tracking.ts` + `browser-owner` pattern) as a separate follow-on leaf. Catches trigger/site-build mismatches like v7 and proves `73812b9217` deferred `gtm.js` + `domReady` together. Cost: new script beyond reference copy; needs built site URL + Playwright.
  - *(b, recommended for this chart)* Keep apply proof at GTM API live readback (matches #795 Done-when and copy-don't-rewrite lock), record runtime firing proof as a follow-on seed/leaf. Risk: silent trigger/site-build drift passes readback until follow-on lands.
- **F4: Hardening known reference defects (`outputs.json` stale-on-halt, `POST` timeout retry, stale text) in-chart vs verbatim-only?**
  - *(a, recommended)* Port verbatim then apply the 3 small hardening fixes with red-first tests in the port leaf (or immediate follow-on). Closes a real gate bypass (`outputs.json`) and duplicate-POST hazard.
  - *(b)* Strictly verbatim port; file the 3 defects as new seeds. Ships known gate bypass on day one.

## 6. Removals (repo-wide non-recording grep evidence)

All 9 deleted files exist on main; excluding historical `.jsonl` recordings (which stay untouched per standing design), every remaining reference is inside files updated by this port:
- `_shared/subroutines/connectors/{gtm-api.md,ga4-admin-api.md}` → only `_shared/subroutines/connectors/setup/google-oauth.md`.
- `SK/subroutines/api/resolve-target.md` → only `.claude/hooks/tests/analytics-preflight-election.test.ts` (+ `SKILL.md`, `context-loading-coverage.md`, `validate-handoff-schema.test.ts`).
- `SK/subroutines/api/workspace-resolver.md` → zero callers outside `SKILL.md`, `context-loading-coverage.md`, `validate-handoff-schema.test.ts`.
- `SK/subroutines/apply/execute-api-sequence.md` → only `.claude/hooks/tests/analytics-config-contracts.test.ts` (+ `SKILL.md`, `context-loading-coverage.md`, `validate-handoff-schema.test.ts`).
- `SK/kit/gtm-templates/{ga4-config-tag.json,ga4-event-tag.json}` → zero references anywhere.
- `SK/kit/templates/{gtm-desired-state.json.j2,outputs.json.j2}` → only `SK/kit/templates/README.md`, `apply/execute-run.md`, `output/write-deliverables.md`.
- Prose removed by `bebb975bc`: duplicate step lists, halt-code copies, `api-log.md.j2` call tables, hand-built GTM instructions in `dev-build-astro/subroutines/analytics/gtm.md`.

## 7. Proof

- **Pure script (no network, no model cost)**:
  - 4 self-tests (`verify-gtm-import.js`, `verify-analytics-apply.js`, `prepare-offer-import.js`, `verify-offer-import.js`) across the 128 fixtures.
  - `bun test` on `SK/test/` (`apply-gtm-api.test.ts` 29 stateful-fake tests, `declined-import.test.ts`, `click-selector.test.ts`, `open-event-items.test.ts`) + `test:consent-jurisdiction` (`SK/test/run-fixtures.ts`).
  - Gates: `skills:typecheck`, `hooks:typecheck`, `hooks:verify`, `validators:verify-secret-env`, `validators:verify-secret-env-index`, `test:offer-tracking`, `test:e2e:ga4-click-binding`, plus `validate-handoff-schema.test.ts`, `analytics-preflight-election.test.ts`, `analytics-config-contracts.test.ts`, `extension-selection-flow.test.ts`.
- **Live run (pure script, N1-gated, no model cost)**:
  - `bun SK/scripts/check-google-access.ts` (read-only OAuth/scope/target lookup) + `bun SK/scripts/apply-gtm-api.ts` + `node SK/scripts/verify-analytics-apply.js` on the N1-granted container and property.
- **Paid model calls**: **None.** No model-facing behavior requires capture or re-record; `real-export` and recorded transcripts stay untouched.

## 8. Pitfalls & mitigations

- *Hunk merge silently drops framework drift* (`open-event-items`, `consent-ad-signals`, `e52c065536`, `73812b9217`, blueprint anchors) → apply `git diff f772a0b07..12d61837f` as hunks on all 16 dual-changed files, regenerate `context-loading-coverage.md` via `scan-context-loading.ts`, run `test:open-event-items`, `test:consent-jurisdiction`, `contracts:verify`, `hooks:verify`, `skills:scan`.
- *Live publish overwrites client hand edits* → `apply-gtm-api.ts` guards via `SIGNATURE` (`RESOURCE_NAME_CONFLICT`, `DUPLICATE_GOOGLE_TAG`, `UNPUBLISHED_VERSION_AHEAD`, replace-own inside `"Tamdoma apply"` workspace); N1 grant pins exact target IDs.
- *Retried `POST` after timeout creates duplicates* → restrict `google-api/index.ts` `exchange()` retry on `POST` to pre-execution rejections (`429`/rate `403`) or idempotent calls (`[409]` on `keyEvents`).
- *Stale `outputs.json` outlives a halt* → delete `outputs.json` at start of `runApply` before API calls so `verify-analytics-apply.js` fails closed.
- *Fixture regenerated against wrong shape* → copy Buffalo's 128 fixtures verbatim; keep `real-export` and `.jsonl` recordings untouched; gate via all 4 `--self-test` commands.
- *Secrets printed in logs* → `google-api/index.ts` registers tokens with `secret-env` `registerSecret` and calls `redact()`; keep `check-google-access.ts` and `deps.warn` env-name-only; never inspect `.env` values.
- *Deferred `gtm.js` (`73812b9217`) vs `domReady` lead trigger* → verify `startGtm()` on `DOMContentLoaded` (`?form=`) still fires `Dom Ready - Thank You - <goal>` after `status-lead.js`'s push [low confidence until tested].

## 9. Proposed leaf split

1. **`analytics-apply-port`** *(no N1 wait — ready to hand off immediately)*: Port the 182-file reference range with hunk merges preserving FW drift, delete the 9 removed files, regenerate `context-loading-coverage.md`, wire `SK/test/` into `framework:verify`, apply F4a hardening (`outputs.json` clear-on-halt, `POST` timeout retry guard, stale text fixes). Pure-script proof.
   - *Open-leaf file overlaps (rebase awareness, not hard waits)*: `issues/open/handoff-inputs-checked` (`validate-handoff-schema.test.ts`), `issues/open/walk-gates-carry-phase` (`local-business-website.md`), `issues/open/record-amend-skill` (`context-loading-coverage.md`).
2. **`analytics-apply-live-proof`** *(depends on Leaf 1 + N1)*: Execute `check-google-access.ts`, `apply-gtm-api.ts`, and `verify-analytics-apply.js` against the N1-granted container and GA4 property; record published version and readback proof. Zero model cost.
3. **`analytics-base-hit-check`** *(optional, only if F3a is picked; depends on Leaf 1)*: Standing Playwright `/g/collect`-abort checker for base goals (`page_view`, `phone_call`, `generate_lead` + `form_name`) verifying `dest_ga` + `domReady` + `73812b9217` deferred `gtm.js`.

## 10. Foreseeable operator-only needs beyond signposts `## Needs`

N1 already covers the 3 `GOOGLE_OAUTH_*` keys, scopes (`google-targets.ts` `APPLY_SCOPES`), and a named container/property grant. Clarifications N1 must explicitly include before Leaf 2 opens:
- **Target choice under 6a**: name a non-Buffalo real GTM container + GA4 property (for a full `run: "built"` publish proof) OR explicitly authorize `readback-only` / republish on `GTM-WM22RG2N` (`G-XT58L4S378`).
- **OAuth app publication state**: GCP OAuth consent screen set to **Internal** or **In production** (Testing tokens expire after 7 days; per `.env.example` / `google-oauth.md`).
- **Write/publish roles**: the OAuth Google account must hold **Publish** on the GTM container and **Editor** on the GA4 property (`check-google-access.ts` only proves read access).
