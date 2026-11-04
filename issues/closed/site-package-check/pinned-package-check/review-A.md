# Review A: pinned-package-check

Base `f1e713afee933317098c3cc25ae49815dcc7286c`, reviewed head `7ff8a83641` (test commit `223dafc453` + fix commit).

## Evidence

- `check criterion-tests: 0 implementation/check-criterion-tests-1793798287675-2098734.log` — all 4 check-site-design suites, 51 pass / 0 fail on the reviewed head (criterion tests + pre-existing cases).
- `check consumer-sweep: 0 implementation/check-consumer-sweep-1793798320457-2103362.log` — site-design.test.ts + design-instructions.test.ts + package-output-signatures.test.ts, 48/0.
- `check typecheck: 0 .../check-typecheck-1793798221309-2096827.log` — `render-sites.ts` strict-clean.
- `check lint: 0 .../check-lint-1793798227123-2097238.log` — biome on both edited files.
- `akrogon verify`: green on head.
- Manual confirmation (run under my own session, output kept as text): upgrade pin `1.11.0` prints `SITE_PACKAGE_VERSION_UNSUPPORTED: ... (renderer 1.11.0 via <upgrade path>)` exit 1 — the catch's version hint lands; record-pin floor prints the explicit gate line naming the record path; both single-line.

## Findings

The diff implements every plan decision (D1–D11) with no scope growth: resolution reuses `resolveRendererVersion`, the copy excludes `06-images`/`07-build`, persona staging happens on the copy, `--network` untouched, docs updated (one placement correction inside the rules-block-verbatim test's reach, already fixed and re-verified).

Criterion coverage is complete: C1–C4 have dedicated planned cases (all were red at planning per the recorded log, green now); C5 is carried by the unchanged 33 pre-existing cases plus the consumer sweep. No proof-command corrections were needed.

Nits held (none blocking):
- N1. The C3 test comment says "shared `00-network`" but the two staged sites sit in separate `mkdtemp` parents, so the "unlisted site of the same network" leg is proven by site-2's build record rather than by a literally shared file. The criterion's outcome (listed vs unlisted resolution) is still proven; the comment wording is off. Deferred: assertion outcome is correct today; a Fix would need the comment or the staging changed, cosmetic only.
- N2. A `stagePersonasFor`/copy ENOENT surfaces as `RENDER_CHECK_FAILED` (error has no `.code`). Reachable only on malformed site roots (e.g. no `01-persona`), where a violation line is anyway emitted; no test asserts its text. Promote to Fix if a real save-check consumer parses codes and treats unknown codes differently.
- N3. `runFrozenPrepare`'s stdout `JSON.parse` throws a raw `SyntaxError` on non-JSON stdout, mapped to `RENDER_CHECK_FAILED` — adequate per D9 but loses the raw stdout content in the detail. Not reachable with current bundles.

## Verdict

`ready` — all done-criteria are proven by planned tests that ran green on the reviewed head, verify is green, and no Fix-level defect found.

Phase call: `akrogon phase pinned-package-check merge --slot A --verdict ready`
