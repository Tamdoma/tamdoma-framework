# Brief 1: offer rules module + serializer offer mode (C2)

## 1. Goal

Implement plan D1, D2, D4: the single rule source in `gtm-import-rules.js` and offer mode in `serialize-gtm-import.js`, with fixtures proving brief criterion 2.

## 2. Numbered acceptance criteria

1. `scripts/gtm-import-rules.js` exports `OFFER_NAME_SUFFIX(slug)` (` - <slug>`), `offerPathRegex(slug)` (source `^/<slug>(/|$)`), `SHARED_RESOURCE_NAMES` (exactly `GA4 - Config`, `Pageview - All Pages`, and one fixed shared variant-variable name of your choice satisfying `<Type> - <Subject>`), and `isOfferResource(resource, slug)` (true when the resource is offer-scoped: name ends with the suffix; shared names and built-ins are false). `scope` is added to `INTERNAL_KEYS`.
2. `serialize-gtm-import.js` accepts `--offer-slug` and `--before-export` (both required together; usage error otherwise) and threads `offer = { slug, beforeExport }` into `buildGtmImport(desiredState, path, offer?)`. Verified by fixtures under `scripts/fixtures/offer-import/` with prefix `serialize-*`:
   - first offer into an empty container: base included, IDs from 1;
   - second offer into a container holding offer one: shared base dropped, every kind's IDs above the highest ID of that kind in the before-export;
   - offer tag using an existing shared trigger + shared variable omitted from the import: references point at their before-export IDs;
   - drifted shared variable: halt `SHARED_BASE_DRIFT`;
   - offer trigger without the path condition: halt `OFFER_PATH_MISSING`;
   - offer resource without the name suffix: halt `OFFER_NAME_MISSING`.
3. Run without the new flags, all existing `verify-gtm-import.js --self-test` cases pass unchanged and legacy output is byte-identical.
4. The self-test runner in `verify-gtm-import.js` runs the new serializer fixtures (runner addition only; no gate-behavior change).

## 3. Read-first list

- `issues/open/landing-multi-offer/offer-analytics-join/plan.md` (D1, D2, D4, N2)
- `.claude/skills/arch-create-analytics-config/scripts/gtm-import-rules.js`
- `.claude/skills/arch-create-analytics-config/scripts/serialize-gtm-import.js`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/gtm-import/structural-pass/gtm-desired-state.json` (desired-state shape: `gaawe` event tags carry `eventName`; triggers carry `_trigger_ref`)
- `.claude/skills/arch-create-analytics-config/scripts/verify-gtm-import.js` (self-test runner pattern)
- `implement-issue` skill folder `ponytail.md` (copy the existing `GtmImportSerializationError` + fixture-runner patterns; no new abstractions)

## 4. Change list and needed interfaces

- `scripts/gtm-import-rules.js`: add D1 exports + `scope` in `INTERNAL_KEYS`.
- `scripts/serialize-gtm-import.js`: `parseArgs` flags; `sortedResources(kind, resources, idStart?)`; `buildGtmImport(desiredState, path, offer?)`; shared-drop by normalized equality (ignore IDs/paths/`fingerprint`); ref resolution against emitted set then retained before-export shared resources.
- `scripts/fixtures/offer-import/serialize-*`: one dir per case in criterion 2 (desired state + before-export + expected import or expected halt code).
- `scripts/verify-gtm-import.js`: self-test runner extension only.
- Chunks that must land first: none. Paths owned this wave: the four above (runner-only on the verifier). Report the chosen shared variant-variable name for later units.

## 5. Do-not, reasons and exceptions

- Do not change gate behavior in `verify-gtm-import.js` (U2 owns offer checks there next wave); exception: none, runner-only.
- Do not touch `verify-analytics-apply.js`, blueprints, docs, or templates (other units); exception: none.
- Do not invent a second rule source (docs cite this module); exception: none.
- Do not change scope or interfaces on conflict; return a mismatch with evidence instead. Exception: a revised brief from A authorizing the change.
- Restated: runner-only verifier edit, no neighboring surfaces, one rule source, mismatch-not-drift unless A revises.

## 6. Ordered steps

1. Fixtures first: write `serialize-*` fixtures for criterion 2; show red (`serialize-gtm-import.js` errors on unknown flags).
2. Rules module: D1 exports + `scope` key (criterion 1).
3. Serializer offer mode (criterion 2); run each fixture, confirm halt codes verbatim.
4. Wire fixtures into `--self-test`; run full self-test for criterion 3/4 green.
5. Run section 7 command.

Advisory size: about 4 files, under 16 turns.

## 7. Commands

```bash
export AKROGON_BASE=73a9111abcc9bb23309232d33373bb1632b6281f
node .claude/skills/arch-create-analytics-config/scripts/verify-gtm-import.js --self-test
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Run `bun install` in the worktree before tests.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted self-test + section 7 output. No end-to-end artifact beyond fixtures.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
