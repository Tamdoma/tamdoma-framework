# Review A: status-page-schema-graph

Initial review, blind. Base `901d53ef75ce342bac843220f365dde570acefc1`; reviewed head `91161a929c65ade0e92d28444bccafb9fafb7478` (3 commits: tests `17887c39b6`, product `c40a88dd86`, citation `91161a929c`).

## Evidence

- Diff inspected whole: 8 files, +152/-14.
- Criterion 1 (read-only): Step 2.2's halt bullet names the exempt set — `/404` always; `/form-error`, `/thank-you` per owner `site` row, `/<slug>/thank-you` per owner `offer/<slug>` row — matching the generator's `targets` (`404` first, `thank-you` when any entry lacks `thank_you_path`, one per `pagePathOf`, `form-error` when entries exist) and `declare-forms.ts` stamping `thank_you_path = /<slug>/thank-you` for offer owners. `/thank-you` on an offer-only map falls outside the set and the halt survives. Consistent with D1.
- Criterion 2: fixture S asserts single `application/ld+json`, `set:html={jsonLd}`, the `<\\/script` escape (`!sty.includes('</script>"')`), the preserved-page `STATUS_PAGE_REPAIR:...:application/ld+json:page-batch`, and no graph on the unplanned 404. Self-test log `check-impl-selftest-*.log` exit 0. Escaping verified: double `JSON.stringify` emits `"<\\/script>"` in frontmatter, evaluates to `<\\/script`, `JSON.parse`-valid (independent node check).
- Criterion 3: `emittedRouteKey` → `canonicalRouteKey` keys `dist/404.html` (`/404`) and plan `/404`/`/404/` to `/404/` under `trailing_slash: always` + directory; `fileUrl` untouched. Stage-11 case A: real generator + `bunx astro build` + configured `schemaGate`, built `@graph` deep-equals injected `facts['/404'].graph`, gate exit 0. Case B: `dist/404.html` removed (unplanned index page keeps dist non-empty) → exit 1, `SCHEMA_PLANNED_ROUTE_MISSING:/404`. Log `check-impl-schema-spine-*.log` 35 pass / 0 fail; `check-impl-schema-selftest-*.log` exit 0 (`[PASS]` tail-cut, exit recorded).
- Deliberate-break evidence in plan.md red-run log: fixture S red on unmodified generator (2 FAILs); case A red pre-fix; case B red via removed `inspectRoutes` planned-route loop (gate exited 0), reverted before commit.
- `Test-Change:` trailers present for `schema-spine.test.ts` (test commit) and `generate-status-pages.mjs` (trailer-only commit `91161a929c`).
- No `AREA.md`, `LESSONS.md`, `outputs_written`, or gate-registry diffs. No credentials, grants or paid launches (`env_names: []`, `grants: []`); count audit clean — no `check-*.log` overrun vs `issues/timings.jsonl`.
- `akrogon verify` receipt: `verify leaf c40a88dd86...: green`; refresh: branch ahead 2+1 of unchanged `origin/main`.

## Findings

### N1 (Nit) — `post-build-gate.md` line 249 checklist wording stays "per indexable route"

Reproduction: read line 249 beside the edited line 140; the checklist PASS/FAIL line still claims indexable-only while the gate bullet and `verify-schema-conformance.js` check every planned route. Deferred: the brief locked the edit to the bullet's wording ("only the ... wording"), so changing 249 widens locked scope; recorded in plan.md D5 for this review. Promotes to Fix if the operator wants the checklist aligned (a real reader using the checklist under-reports what schema-conformance covers).

### N2 (Nit) — finalize checklist's `STATUS_PAGE_REPAIR` line does not name `application/ld+json`

Reproduction: the "Status pages were generated" checklist line still cites only `initStatusLead`/`noIndex` findings while Step 8 item 4 and the generator now add `application/ld+json` at planned routes. Deferred: same class as N1 — a checklist enumeration omission, not a behavior defect; the numbered step it checks against is correct. Promotes to Fix if a real finalize run is misjudged as missing the JSON-LD finding because the checklist never names it.

## Verdict

`nits` — no Fix found; behavior matches plan decisions D1–D6 and criteria 1–3, proofs green, no contract drift outside owned surfaces.
