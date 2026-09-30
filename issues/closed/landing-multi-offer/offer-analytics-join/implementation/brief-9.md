# Brief 9: offer tracking checker (C8, C10)

## 1. Goal

Implement plan D6/D7-checker-half: new `scripts/verify-offer-tracking.ts`, a Playwright collect-capture checker proving per-offer tracking, tested on local fixtures.

## 2. Numbered acceptance criteria

1. `runOfferTrackingCheck({ baseUrl, measurementId, consentMode, offers, traceDir })` with `offers: Array<{ slug, routes, formKey, expected: Array<{ route, variant, events }> }>` visits, per offer, the offer route, one variant route, and `/<slug>/thank-you?form=<form-key>&variant=<variant>`. It matches `/g/collect` on any host, reads `en`, `dl`, `tid`, `ep.*` from the URL and from each line of a batched POST body, ignores collect requests with no `en`, and aborts every collect so no hit reaches GA4. Headless Chromium, trace on, no video, trace kept under `traceDir`; writes `offer-tracking.json`. Browser loaded via `await import('@playwright/test')` (static imports under `scripts/` are rejected by the browser policy scan).
2. Pass only when every planned event appears on its expected route with `tid` equal to the shared measurement ID, its own `offer_slug` and the right `variant`, and no offer's event appears on another offer's paths. With one offer it checks that offer alone and passes. CLI takes routes/formKeys from `offers.yaml`, expected events + `measurement_id` from each offer's `gtm-desired-state.json` (event tags carry `eventName`; offer tags match the ` - <slug>` suffix), consent mode from `privacy.consent.mode`.
3. Consent: `none` clicks nothing; `simple_banner` clicks the element marked `data-consent-accept`; `external_cmp` halts with `CONSENT_CMP_UNSUPPORTED`.
4. `--self-test` against local two-offer fixtures (hand-written collect-shaped requests, no form submitted) covers all eleven brief C10 cases: correct set (pass), offer-two event on offer-one path (fail), missing `variant` (fail), batched POST with two events (both read), no-`en` request (ignored), planned event never fires (fail naming it), wrong `tid` (fail), thank-you from variant `a` carrying `variant=a` (pass), one-offer fixture (pass), `simple_banner` clicked via marker (pass), `external_cmp` (halt).

## 3. Read-first list

- `issues/open/landing-multi-offer/offer-analytics-join/plan.md` (D6, D7) and `design.md` (S7 rule, variant-parameter rule)
- `.claude/skills/dev-build-astro/scripts/verify-variant-parity.ts` (dynamic playwright import l.30, trace-on/no-video, self-test + fixture-server pattern to copy)
- `.claude/skills/dev-build-astro/scripts/reserve-offer.ts` (`OfferEntry`: slug, routes, form_entries)
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/gtm-import/structural-pass/gtm-desired-state.json` (tag shape: `gaawe` + `eventName` param)
- `implement-issue` skill folder `ponytail.md`

## 4. Change list and needed interfaces

- `.claude/skills/arch-create-analytics-config/scripts/verify-offer-tracking.ts` (new).
- Fixture dir next to it (e.g. `scripts/fixtures/offer-tracking/`): two-offer pages + one-offer pages + consent pages.
- Chunks that must land first: none (`offers.yaml` schema and S7 rule are at base; `data-consent-accept` marker lands in U8 but this unit's fixtures define their own pages). Paths owned this wave: the two above.

## 5. Do-not, reasons and exceptions

- Do not submit any form or let a collect reach GA4 (abort all); exception: none.
- Do not static-import `@playwright/test` (policy scan rejects it); exception: none.
- Do not depend on U8's files; fixture pages are self-contained; exception: none.
- Do not change scope or interfaces on conflict; return a mismatch with evidence instead. Exception: a revised brief from A authorizing the change.
- Restated: abort-all, dynamic import, self-contained fixtures, mismatch-not-drift unless A revises.

## 6. Ordered steps

1. Fixture pages first (two-offer correct set + one fail case); show red via a scratch run (checker missing).
2. Checker core: routing, parsing, per-offer assertions (criteria 1-2).
3. Consent handling (criterion 3).
4. Remaining C10 fixtures + `--self-test` green (criterion 4).
5. Run section 7 command.

Advisory size: about 2 files plus fixtures, under 20 turns. Playwright 1.63.0 is a devDependency; browsers are pre-installed; `bun install` first.

## 7. Commands

```bash
export AKROGON_BASE=73a9111abcc9bb23309232d33373bb1632b6281f
bun .claude/skills/arch-create-analytics-config/scripts/verify-offer-tracking.ts --self-test
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Run `bun install` in the worktree before tests.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted self-test + section 7 output. Record wall time of the self-test (minutes-sized).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
