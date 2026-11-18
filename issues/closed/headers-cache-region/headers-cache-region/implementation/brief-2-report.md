# brief-2 report — headers-cache-region unit 2 (verifier region compare)

Commit: adca5f43d8602f3203e8d32d0f6424f293f79de5 (detached HEAD, one commit on bf8f523b3f, owned file only)

## Changed files and reasons

- .claude/skills/dev-build-astro/scripts/verify-csp-freshness.ts — the whole unit:
  - Imports checkHeadersRegion, readHeadersRegion, REGION_BEGIN/REGION_END, type HeadersRegion from write-policy.
  - run() unchanged through the CSP_STALE block: parse args, read .build-origin.json, no_recorded_csp, collect contributions, parseSecurityHeadersFromYaml, renderHeaders (reserved security.headers keys refuse here, exit 1 naming file+key), sha/header compares — record-first order kept because the brief pins "the existing hasCspRecord sha/header compare and CSP_STALE order as today" and the spine CSP_STALE scenario stays green this way.
  - Shipped validation replaces the whole-file compare, never adopts and never writes: missing → HEADERS_STALE reason=missing; readHeadersRegion null → reason=no_region; throw → reason=malformed_markers with the marker detail; region ≠ render → reason=drift naming the first differing line's header (header=NAME, line=N fallback when no side carries a header name); then checkHeadersRegion(before+after, expectedRegion, <project>/public) — a thrown refusal prints 'verify-csp-freshness: <detail>' exit 1, never reason=drift.
  - expectedRegion is the renderHeaders output (markers included); the shipped region body is compared against the slice between REGION_BEGIN/END per readHeadersRegion's exclusive-markers contract.
  - New local helpers regionHeaderName/firstRegionDrift for the drift name; doc comment updated to region semantics.

## Tests run

- akrogon run-check --name 'u2-typecheck' -- bun run hooks:typecheck
  -> check u2-typecheck: 0 .../check-u2-typecheck-1795022500396-889476.log — clean.
- akrogon run-check --name 'u2-region-tests' -- bun test ./.claude/hooks/tests/csp-headers-region.test.ts
  -> check u2-region-tests: 1 .../check-u2-region-tests-1795022503163-890032.log
  17 pass / 1 fail. All writer tests green (the adoption assertion now counts '/*' line-equality, fixed at HEAD). All my verifier cases green except the no_region test, red on a harness bug, not the product (mismatch below).
- akrogon run-check --name 'u2-freshness-tests' -- bun test ./.claude/hooks/tests/csp-headers-freshness.test.ts
  -> check u2-freshness-tests: 0 .../check-u2-freshness-tests-1795022514107-890888.log — 4 pass / 0 fail.
- akrogon run-check --name 'u2-spine' -- bun test ./.claude/hooks/tests/csp-spine.test.ts
  -> check u2-spine: 1 .../check-u2-spine-1795022517842-891216.log
  19 pass / 1 fail: only the predicted startsWith('/*\n') pin at line 445 (unit 3 rewrites it). The CSP_STALE changed-contribution scenario and stage-4/5 passes confirm the kept CSP_STALE order.

## Mismatch returned to A (not fixed — test file owned elsewhere)

- .claude/hooks/tests/csp-headers-region.test.ts:381 'a shipped file with no region fails HEADERS_STALE without drifting to adoption': mkProject() never runs write-policy, so ship() reads a nonexistent csp-policy.json and the test dies at line 105 ENOENT before the verifier runs. Fix on the test side: run the writer first (or drop the csp block like the freshness suite's no-inputs case). Verified out-of-band: with a real csp block the verifier exits 1 'HEADERS_STALE reason=no_region ... owner=build-owner action=return_to_build_owner' and leaves the shipped file byte-exact.
- No ponytail.md exists under .claude/skills/dev-build-astro (or anywhere under .claude) — the brief's read-first item was absent; noted for all leaf units.

## Known limitations

- drift names only the first differing line's header; when that line is a path/comment/blank on both sides it reports line=N instead. No current test or caller needs more.
- Drift/compare order inside shipped validation: drift is reported before the foreign-collision check (brief section 4 order), so a file that both drifts in-region and collides outside reports reason=drift.
- An unmarked shipped file fails no_region without adoption; foreign lines are only collision-checked when the file is well-marked (checkHeadersRegion needs the region boundary).
- No fallback behavior changed: exit codes remain 0/1/2; CSP_STALE reasons unchanged.

## Unverified criteria

- reason=no_region via the planned test only: blocked by the harness bug above; verified via an equivalent manual replay (documented under mismatch).
- Everything else verified by u2-region-tests, u2-freshness-tests and u2-spine as logged.
