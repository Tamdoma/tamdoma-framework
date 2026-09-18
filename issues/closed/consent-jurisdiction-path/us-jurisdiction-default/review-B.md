# Review B: us-jurisdiction-default

Base: `bb020aacf48ecc6b84f452ce777a9d4b6efe067d`
Reviewed head: `115d4b7ac` on `us-jurisdiction-default`
Diff: 28 files, +382/-27 (9 doc/schema files, package.json, new test/ suite)

## Verification evidence

- `bun run test:consent-jurisdiction` — 7 cases + doc-markers PASS, exit 0
  (run by B post-implementation).
- `bun run hooks:parity` — 17 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok` (pre-existing
  backlink-portfolio warnings only).
- `bun run hooks:selftest` — 1498 pass, 0 fail.
- Diff inspected in full against plan D1-D7, design owned surfaces and
  exclusions, and live consumers (`verify-consent-lifecycle.js`,
  `clarity-decision.md`, `gtm-templates`, `mpa-navigation` fixture).

## Findings

### F1 (Fix) — Step 2 pseudocode leaves `consent_regions` unbound on the attended path, and doc/runner diverge on a supplied `required` flag

`analyze-requirements.md` Step 2 (:222-226): the ELSE branch assigns
`consent = <mapped answer, same map as Step 0c>` but the code below reads
`consent_regions` and `consent_required` — neither is bound on that path.
The US-only branch binds `consent_regions` but sets
`consent_required_from_jurisdiction`, a variable nothing consumes. The spec
text is the deliverable (criterion 2: the check derives `regions` on both
entry paths); as written the attended path produces no `consent_regions`.

Same defect, other side: `run-fixtures.ts` `step2` sets
`baseRequired = checked.required` on the jurisdiction path, dropping a
supplied `consent.required: true`, while the doc ORs
`analytics_requirements.consent?.required` into `consent_required`. On
`{consent: {required: true}}` + US-only signals the doc yields denied and
the runner yields granted — the executable check and the spec disagree on a
reachable input, and dropping an explicit operator flag is the wrong side
to diverge on. Repair: bind `consent_regions`/`consent_required` from the
mapped answer in the doc's attended branch, and make the runner honor a
supplied `consent.required` on the jurisdiction path (add a fixture case
covering it).

### F2 (Fix) — `test:consent-jurisdiction` is not wired into `framework:verify:core`

`.claude/skills/AREA.md:25` documents the convention: fixture tests in
`test/run-fixtures.ts` "are wired into `framework:verify:core` in
package.json". The new suite follows the location convention but not the
wiring, and is not documented as an exception (the formspark Playwright
suite is the documented exception). Unwired, the leaf's only executable
guard against doc/runner drift (plan R3) never runs in verification and
rots silently. Repair: add `bun run test:consent-jurisdiction` to the
`framework:verify:core` chain in `package.json`.

### N1 (Nit) — `jurisdiction_source` logged but never assigned

Step 2's `Log` line emits `{jurisdiction_source}` with a comment describing
values, but no pseudocode line assigns it. Cosmetic spec noise; assign it
in the check branches or drop it from the log line.

### N2 (Nit) — runner `ad_tag_risk` uses `=== true`, doc says truthy

`run-fixtures.ts` checks `value === true` for unknown provider keys while
the doc says "truthy". Reachable only on exotic input (`providers:
{google_ads: "yes"}`); note-level mirror divergence.

## Verdict: fix

Two Fix findings (F1 spec/executable divergence and unbound variable,
F2 unwired suite). Nits N1-N2 ride along.
