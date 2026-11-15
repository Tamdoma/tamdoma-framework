# Review A: block-changes

Base `c511720e62`, reviewed head `10d79e7a75` (test commit `9e90e6e09e` + U1 `73b4d714d5` + U2 `56059ddbd4` + U3 `10d79e7a75`).

## Evidence

- Full diff inspected against plan D1–D6 and criteria 1–5: all match. `routeKey` rule identical in shared module and writer inline copy; `resolveFamilies` groups on it and names both raw routes; `routeInBuiltSite` reads `.page-map.json` with absent-map skip and propagating parse; `writePageMap` throws `PAGE_MAP_BINDINGS_INVALID` on different-owner same-key pairs before writing, naming both routes/sources/data files; both docs updated as planned.
- Proof receipts on the reviewed head: `check proof-c1-c2: 0` (arch-url-depth 4/4, family-resolver 17/17), `check proof-c3: 0` (6/6 fixtures incl. page-map-collision/no-collision), `check proof-c4-c5: 0` (5/5 incl. real astro build exit non-zero), `akrogon verify` green on `10d79e7a75`.
- No `AREA.md` in the diff. Doc sweep: no other file repeats the old slash-count/combo rule or the old collision wording; `composition-validator.md`/`compute-content-batch-assignments.md` name error codes only (unchanged semantics); `post-build-gate.md` covers post-build checks (this refusal fires mid-build) — consistent with plan's doc list.
- Owner rule verified against producers: batch binding (route file, unit_id) + finalize binding (same `src/pages` file, `unit_id: null`) → same `src/pages/` set + ≤1 non-null id → pass; two rest members (same file, two ids) → throw. Matches criterion 4 and LR2-1.
- Count audit: `grants: []`, no paid/live launches; report records no count lines — none required.
- No red check met this pass; no rerun needed.

## Findings

- N1: `routeInBuiltSite` re-reads and re-parses `.page-map.json` once per declared route (~7 reads per reservation). Concern: wasted IO. Deferred: maps are small, one read per route at one call site, no measurable cost today. Promoted if a real project shows reservation slowdown or a map grows large.
- N2: a present but malformed/non-array `.page-map.json` propagates a `SyntaxError`/`TypeError` with no file context. Deferred: plan D4 pins propagate-not-swallow, and the writer is the only producer (hand-edited corruption is the only realistic source, already documented as unsupported). Promoted if a real corrupted map reaches reservation.
- N3: `architecture-url-depth.test.ts` asserts token presence (`non-empty path segments`, `at most 2`, `existing live url`) — an equivalent rewording would fail it. Deferred: the criterion pins these literals and design wrote the wording verbatim; wording coupling that does not fail today. No Fix.

No Fixes. No operator actions. No missing/bad test against a done-criterion — every criterion's proof ran green on the reviewed head through the commands plan.md names.

## Verdict

`nits`
