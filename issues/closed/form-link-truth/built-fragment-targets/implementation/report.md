# Implementation report: built-fragment-targets

Serial-solo run (every plan wave holds one unit). Base `45c0e04784` → committed head `022b74d06` (`748e82fb02` plus a trailer-only commit `022b74d06` citing `verify-href-gate.js` for `requireFrozenCitations`). Branch `built-fragment-targets`, rebased onto `origin/main` at pass start and again before verify; base unchanged (`AKROGON_BASE 45c0e04784` both times).

## Changed files and reasons

- `.claude/skills/dev-build-astro/scripts/lib/link-resolution.js` — `resolveHref`/`redirectOutcome` `ok` outcomes gain `resolved` (terminal pathname); new `pageIds(htmlFile)` sibling export reads `[id]` attributes into a `Set`. Commit `add631807f`.
- `.claude/skills/dev-build-astro/scripts/verify-href-gate.js` — imports `pageIds`; `fragmentId` extracts the decodable id (raw `''`/`top` and pure `:~:` directives pass; `URIError` falls back to raw); `checkFragment` runs only on `ok` outcomes resolving to a built page and on fragment-only same-page hrefs, emitting `missing-fragment` + grouped `<href>:<page>#<id>:<count>`; `SELF_TEST_CASES` gained `fragment-targets` (test commit `614427e32d`, before product code).
- `.claude/skills/dev-build-astro/scripts/fixtures/href-gate/fragment-targets/` — new fixture: 3 pages, `_redirects` with two 200 rewrites, a PDF, exercising every criterion-2 row.
- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` — both `href-gate` descriptions name the fragment rule and the remediation row gains the `missing-fragment` repair (restore target at its owner / fix link at origin; ids are server-rendered). Commit `748e82fb02`.

## Commands run (all through `akrogon run-check` except `akrogon verify`)

- `fragment-targets-red`: `bun .../verify-href-gate.js --self-test fragment-targets` on main → exit 1, gate emitted only `variant-of`, case expected 12 missing lines (`check-fragment-targets-red-1795258174492-879335.log`) — recorded red proof.
- `href-gate-selftest-baseline`: full self-test on main → exit 1, only `fragment-targets` failing (`check-href-gate-selftest-baseline-1795258179324-880790.log`).
- `href-gate-selftest` (first run, head `add631807f` code + unfixed fixture) → exit 1, two extra lines `#here` and `/products/widget-a#section` — fixture was missing `id="here"` and `id="section"`; fixture corrected in the same commit (`Test-Change` trailers), gate code untouched (`check-href-gate-selftest-1795258283837-909637.log`).
- `href-gate-selftest` rerun → **exit 0**, `[PASS] href-gate fixtures verified` (`check-href-gate-selftest-1795258291311-910946.log`). Proves criteria 1 + 2.
- `nav-closure-selftest` → **exit 0** (`check-nav-closure-selftest-1795258293503-911278.log`). Proves criterion 3.
- `akrogon verify` on `748e82fb02` → **green** (all `checks` on fresh checkout); head `022b74d06` adds only a commit message, so the verify receipt stands.

## Criterion → proof

| Criterion | Command | Commit | Result |
|---|---|---|---|
| 1 (`#missing`, `/about#gone` fail w/ grouped lines) | `bun .claude/skills/dev-build-astro/scripts/verify-href-gate.js --self-test` | `748e82fb02` | pass |
| 2 (pass/fail matrix) | same | `748e82fb02` | pass |
| 3 (nav-closure verdicts unchanged) | `bun .claude/skills/dev-build-astro/scripts/verify-nav-closure.js --self-test` | `748e82fb02` | pass |

Guard-condition violation is proven by the exact-array assertions: at the interim red run, unguarded-equivalent shapes (`#here`, `/products/widget-a#section`) each emitted one extra `missing-fragment` line and the case failed — the same assertion pins absence after the fix.

## Grants / env

No grants, no paid or live operations, `env_names: []` — nothing checked against `Missing:` lines.

## Known limitations

- An id rendered only by a `client:only` island counts as missing (server-rendered rule, stated limit from design).
- Malformed fragment escapes (`#%zz`) fail as `missing-fragment` rather than crashing (D4, `fileServed` precedent).
- EmDash crawl runs the same fragment check and has no remediation row (D C4).
- `verification-gates.json` descriptions unchanged per design scope.

## check.fix (2026-11-21, F1)

Reviewed head at handoff `022b74d06`; B's check.repair added `6b3d0d45e0` (F2 doc split, B's own repair). A's repair head `37b67b5d47`; base `45c0e04784` unchanged through both refreshes.

**F1 — Criterion 2 coverage gaps, repaired as a test commit `37b67b5d47`** (check.fix exception: cases on the existing runner B named, `verify-href-gate.js --self-test`):

- `dist/about.html` gains `<a href="#section:~:text=term">` — a text-directive fragment whose id part (`section`) is absent on that page; expected `HREF_TARGET_MISSING:/about:#section:~:text=term:missing-fragment` + grouped `#section:~:text=term:.../about#section:1`. Corrected C2 proof account: this is the directive fail-without-id case; the positive `#section:~:text=term`/`other` pair on index (`id="section"` present) covers pass-with.
- `dist/products/widget-a.html` gains `<a href="/about/#gone">` — trailing-slash variant carrying a fragment; expected `HREF_TARGET_MISSING:/products/widget-a:/about/#gone:variant-of:/about` + grouped `/about/#gone:.../about:1`, and zero `missing-fragment` for it (pinned by the exact `missing` array).

Deliberate-break reds before the test commit (each restored before commit):
- `check f1-break-directive: 1` (`check-f1-break-directive-1795258858673-1197173.log`) — `fragmentId` skipping every `:~:` fragment (the bug B described) makes `about:#section:~:text=term:missing-fragment` disappear; case fails.
- `check f1-break-variant: 1` (`check-f1-break-variant-1795258863962-1207653.log`) — `checkFragment` on `missing` outcomes makes `/about/#gone` and `/About#gone` emit `missing-fragment` instead of `variant-of` only; case fails.

Reruns on the repaired head: `check href-gate-selftest: 0` (`check-href-gate-selftest-1795258868718-1217253.log`), `check nav-closure-selftest: 0` (`check-nav-closure-selftest-1795258879216-1233385.log`), `akrogon verify` on `37b67b5d47` → green.
