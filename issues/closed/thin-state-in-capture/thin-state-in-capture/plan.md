# Plan: thin-state-in-capture

Phase: plan.synthesis, slot A. Base: `c22ca5805e` (review-capture-by-unit landed; the leaf's `blocked-by` code names are now final). Test commit `3b12262d9` lands the criterion tests before product code.

## Resolved open question (design "Open for the plan")

- Selection functions at this base: `selectRoutes` → `minimalCover(membersOfUnit, preferred)` and its `namesOf(route)` key builder, in `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts`.
- Comparison functions: `lightKey(info.light)` vs `priorLightKey(prior.dir, urlPath)` feeding `preferredRoutes`; the render-key `pickEvidence` over `REVIEW_EVIDENCE_FIELDS` in `finishManifest`.

## Decisions

- D1 (emit): `EXPR_STRUCTURE` in `.claude/skills/_shared/libraries/page-measure.mjs` gains a conditional spread on each `sections[]` entry: `state` is emitted only when `s.getAttribute('data-state')` is non-null and non-empty (`state: s.getAttribute('data-state')` inside a truthiness guard). Absent and `data-state=""` both yield no `state` key (design correction B TS4/C). `section_order` stays name-only — no consumer keys on it and the brief does not ask for states there.
- D2 (type): `LightMeasurement.structure_signature.sections[]` in `page-measure.d.mts` gains `state?: string`. `MeasuredPage.sections` stays `unknown[]`; `satellite-site-capture.ts` and `review-variants.mjs` ignore the new key (design "changed state and consumers").
- D3 (selection): `minimalCover`'s `namesOf` returns the union keys as `section` when the entry carries no `state`, and `section + "\n" + state` when it does. One separator keeps `services`/`services\nsingle` distinct and readable; `data-state` values containing a literal newline are normalized to a space by HTML before the DOM hands them back, so the key is unambiguous for reachable inputs. Domination, `covers`, exhaustive k and greedy rides on the key set unchanged. An injected signature with `state: ""` keys to `name + "\n"`, a distinct key — out-of-domain input since the emit never produces it; harmless, no case.
- D4 (comparison, criterion 3): no edit. `lightKey`/`priorLightKey` serialize the whole `structure_signature`, and `pickEvidence` includes `structure_signature` via `REVIEW_EVIDENCE_FIELDS`; once the signature carries `state`, a value-only change already flips both the preferred set and the render key. Verified: the committed reuse test is green at base `c22ca5805e` (check `thin-state-crit3-carry-base`, exit 0). The preference-side demote is proven by the new run-2 case (red at base, `thin-state-crit12-base-red`).
- D5 (docs): update the three doc lines that say "every section name" to "every (section name, declared state) pair": `site-capture.ts` header and `minimalCover` comment, `run-site-capture.ts` header, `finished-site-review.md` manifest description (line 67).
- D6 (notes for review): (a) no brief/design conflict found; (b) recordings captured before this leaf carry signatures without `state` keys, so a pre-leaf prior run's recorded light never equals a post-leaf measurement for a member whose signature now carries `state` — the member counts as changed once, matching "counts as changed" semantics; (c) `priorLightKey` tolerates missing fields (`?? null`), so 1.1.0 manifests without `state` stay readable.
- D7 (interfaces): input contract — a section root keeps its own `data-section` and may carry `data-state` = a state name the component map declares (producer: thin-states-declared via `dev-build-astro` guidance; this leaf copies the value verbatim and judges nothing about it). Output contract — `LightMeasurement.sections[]` entry gains optional `state: string`.

## Read-first paths

- `.claude/skills/_shared/libraries/page-measure.mjs` — `EXPR_STRUCTURE` (~L694–708), `measurePageLight` (~L1578), `capturePage` (~L1513).
- `.claude/skills/_shared/libraries/page-measure.d.mts` — `LightMeasurement` (~L83).
- `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts` — `minimalCover`/`namesOf` (~L545–610), `preferredRoutes`, `lightKey`/`priorLightKey`, `pickEvidence`, `finishManifest`.
- `.claude/skills/test-verify/test/site-capture-by-unit.test.ts` — committed criterion cases.
- `.claude/skills/test-verify/test/site-capture-reuse.test.ts` — committed carry case.
- `.claude/skills/test-verify/scripts/run-site-capture.ts` — header contract wording.
- `.claude/skills/test-verify/subroutines/verify/finished-site-review.md` — L67 manifest description.
- Leaf brief/design: `issues/open/thin-state-in-capture/thin-state-in-capture/brief.md`, `design.md`.

## Units and waves

Serial-solo check: wave 1 holds three units with disjoint owned paths, no shared test resource (criterion tests are already committed; units only read them) and no inter-unit prerequisite → workers allowed, 3 per wave.

### Wave 1

- U1 — owned paths: `.claude/skills/_shared/libraries/page-measure.mjs`, `.claude/skills/_shared/libraries/page-measure.d.mts`. Work: D1 emit + D2 type. Proves criterion 1 (and enables 2/3 through real measurement).
- U2 — owned paths: `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts`, `.claude/skills/test-verify/scripts/run-site-capture.ts`. Work: D3 selection keys + the two doc wordings inside those files.
- U3 — owned paths: `.claude/skills/test-verify/subroutines/verify/finished-site-review.md`. Work: D5 doc line (manifest `routes[]` description).

## Criteria verification

### Criterion 1 — section root `data-state="single"` yields `state: "single"`; absent or empty yields no `state` key

- Observation: `structure_signature.sections[]` entry in `<out>/sa-360.json` and `<out>/sb-360.json` after a real Chromium capture of the synthetic `stateSite` fixture.
- Real boundary: `EXPR_STRUCTURE` → `evalOnPage` → `measurePageLight` → measured JSON (the Playwright measurement path the design names).
- State before: no `state` key anywhere (signature identical for attributed and unattributed sections). After: `sb.services.state === "single"`, `sa.services` and `sa.contact` (`data-state=""`) carry no `state` key.
- Product failure it catches: attribute not read, empty emitted as `state: ""`, or a foreign attribute emitted as `state`.
- Test: `site-capture-by-unit.test.ts` › "the measured signature records data-state; absent or empty records no state key (criteria 1+2)".
- Command: `bun test --isolate ./.claude/skills/test-verify/test/site-capture-by-unit.test.ts -t "the measured signature"`.
- Red at base: `check thin-state-crit12-base-red: 1` — `implementation/check-thin-state-crit12-base-red-1795428208714-1370708.log` (fails "manifest missing route /sb" — no state keys exist so the union does not require /sb).
- Deliberate break shown red: `state: s.getAttribute('data-section')` (wrong attribute) → `check thin-state-emit-break: 1` — `implementation/check-thin-state-emit-break-1795428219943-1394551.log` (`"state" in saServices` expected false, received true). Break reverted; not committed.
- Size: seconds (one headless launch, ~6 s). Rerun trigger: `page-measure.mjs`, this test or its fixture changes.

### Criterion 2 — member A (`services`, no attribute) and member B (`services`, `data-state="single"`) are both looked at; with neither carrying the attribute, selection equals the pre-leaf behavior

- Observation: `capture-manifest.json` `routes[]` `url_path` set and per-route `selection` for the `stateSite` synthetic dist under stub light.
- Real boundary: `captureFinishedSite` → `selectRoutes` → `minimalCover` on injected `LightMeasurement`s — the real selection code, browser removed only.
- State before: union `{"services"}`; `/sb` dominated/unneeded → selected `["/", "/sa"]`. After: union `{(services,null), (services,"single"), (contact,null)}` → `["/", "/sa", "/sb"]`, both marked `family-coverage`.
- No-attribute arm: `["/", "/sa"]` — identical to the pre-leaf cover (path-order pick of the first covering member).
- Product failure it catches: union keyed on bare names (thin member skipped — the #805 sampling gap), or baseline selection disturbed.
- Test: same file › "the union keys on section plus state; with no attribute the cover is the same as before".
- Command: `bun test --isolate ./.claude/skills/test-verify/test/site-capture-by-unit.test.ts -t "union keys"`.
- Red at base (deliberate-break equivalent — the live code is the name-only union): `check thin-state-crit12-base-red: 1`, same log (`["/","/sa"]` missing `/sb`).
- Size: seconds. Rerun trigger: `site-capture.ts` selection path or the test changes.

### Criterion 3 — a `data-state` value change since the prior look counts as changed for the unchanged-render preference

- Observation A (preference): run-2 selected routes `[ "/", "/ca", "/za" ]` — `/ba`'s signature gained `state` since the prior bound look, so `/ba` loses `preferred` and the equal cover `{/ca,/za}` wins over `{/ba,/za}`. Boundary: `preferredRoutes`/`priorLightKey` + `minimalCover` ordering. Test: "a data-state value change since the prior look demotes the prior member". Command: `bun test --isolate ./.claude/skills/test-verify/test/site-capture-by-unit.test.ts -t "demotes the prior member"`. Red at base: same `thin-state-crit12-base-red` log (`["/","/ba"]` — union ignores state so `/ca` is redundant).
- Observation B (carry): `/about` gets `reused: false` and a new `render_key` after its signature's `state` flips, while untouched siblings stay `reused: true`. Boundary: `finishManifest` render key vs prior manifest + bound review. Test: `site-capture-reuse.test.ts` › "a data-state-only signature change on one looked-at page re-captures only that page". Command: `bun test --isolate ./.claude/skills/test-verify/test/site-capture-reuse.test.ts -t "data-state-only"`. Base run: `check thin-state-crit3-carry-base: 0` — `implementation/check-thin-state-crit3-carry-base-1795428210622-1388157.log` (already green; proves the existing comparison, kept as regression for the emit change).
- Size: seconds each. Rerun trigger: `site-capture.ts`, `page-measure.mjs` or the tests change.

### Plan verification (not done-criteria)

- `bun run skills:typecheck` — the `page-measure.d.mts` type edit. Seconds.
- `bun test --isolate ./.claude/skills/test-verify/test/site-capture-by-unit.test.ts ./.claude/skills/test-verify/test/site-capture-reuse.test.ts` — full files at implement end (guards sibling cases in the touched files). Minutes (real-browser describes included).

## Condition check per decision (traced through the criteria)

- D1 emit vs criterion 1's "empty/absent → no key": the guard is truthiness on the attribute; cases `sa.services` (absent) and `sa.contact` (`data-state=""`) assert `"state" in entry === false`. Break shown red (wrong attribute). No later consumer mutates `sections[]` entries before JSON.stringify; `evalOnPage` parses the whole returned JSON — traced.
- D3 keys vs criterion 2's "same as before" and "both members": the no-attribute arm asserts the pre-leaf set; `covers`/`domination` treat keys opaquely so pairs need no further handling — traced, no additional case. An entry with `state: ""` keys as `name\n` — distinct from `name` but unreachable through `EXPR_STRUCTURE` (emit suppresses it); injected `state: ""` is out-of-domain input, no case added.
- D3 keys vs criterion 3's demote: `preferred` feeds `ordered` sort before `undominated` filter and cover search; the run-2 case exercises exactly this order with a demoted member — covered by the criterion-3 case.
- D4 (no edit) vs criterion 3: `lightKey`/`priorLightKey` include `structure_signature` wholesale — state flips JSON equality; carry test proves at the manifest boundary; preference demote test proves at `preferredRoutes`+`minimalCover`. Both recorded.
- `priorLightKey` vs pre-leaf recordings: missing `state` keys read as absent and hash unequal to a state-bearing measurement — note (b) for review, consistent with "counts as changed".

## Doc checklist

- `.claude/skills/test-verify/subroutines/verify/finished-site-review.md` — manifest description (agent doc; updated per D5).
- `.claude/skills/test-verify/scripts/run-site-capture.ts` — header comment (agent doc; D5).
- `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts` — header + `minimalCover` comment (agent doc; D5).
- No human doc affected. `satellite-site-capture.ts`, `review-variants.mjs` ignore `state`; `finished-site-review.md` Step 2 reads `structure_signature` as model evidence unchanged.

## Blockers, credentials, grants

- `env_names: []`; `akrogon status thin-state-in-capture` prints no `Missing:` lines; the design names no credential variable. No operator blockers.
- No paid launches and no grants needed: all proof is local `bun test` (one headless-Chromium launch, Playwright-managed binary present).
- Restart boundaries: not a slow-run leaf; single wave, serial-safe.
