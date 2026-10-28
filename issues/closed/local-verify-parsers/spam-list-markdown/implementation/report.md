# Report: spam-list-markdown

Serial-solo implement (plan holds one unit). No workers, no sub-briefs.

## Base / head

- Base (AKROGON_BASE): `9bc689ee5452d656d6532942cd01aa215794d6f3`
- Head: `ce6ec019e818119d6eff423b58e916615325c25a`
- Refresh: `git fetch origin` moved only `origin/release`; `origin/main` unchanged, no rebase needed.

## Changes

| Commit | Files | What |
|---|---|---|
| `85f97c5b5` | `.claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts` | Criterion tests (planned, red-first): CRLF kit parity vs LF, the four named checks on an isolated CRLF copy, missing/empty list refusal, stray-fence scoping. `Test-Change` trailer carried. |
| `ce6ec019e` | `.claude/skills/test-audit-backlink-portfolio/scripts/build-disavow.ts` | `loadSpamSignals` reads the `## Detection list` `text` fence via markdown-it (D1) instead of the `\n`-anchored regex; missing section, missing/empty fence → `RebuildRefusal("KIT_RESOLUTION_MISS", file)`; new `--spam-signals-path` flag parameterized on the loader (D2); CLI header comment updated. |

No other file changed. No dependency added — `markdown-it` was already a direct dependency.

## Proofs

| Criterion | Command | Commit | Result |
|---|---|---|---|
| 1 (four checks pass on CRLF copy; LF=CRLF outputs) | `akrogon run-check --name disavow-build -- bun test --isolate ./.claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts` | `ce6ec019e` | green, 23 pass — `check disavow-build: 0` (log `implementation/check-disavow-build-…-3681807.log`); the CRLF-copy case ran all four named checks inside the isolated tree |
| 1 (LF tree: other named checks) | `akrogon run-check --name toxicity-spam-kits -- python3 …/verify-toxicity-and-spam-signals-kits.py` | `ce6ec019e` | `check toxicity-spam-kits: 0` — "toxicity and spam-signal kits verified" |
| 1 (LF tree) | `akrogon run-check --name disavow-tail-build -- python3 …/verify-disavow-tail-build-fixtures.py` | `ce6ec019e` | `check disavow-tail-build: 0` — "disavow-tail-build fixtures verified" |
| 1 (LF tree) | `akrogon run-check --name backlink-audit-spine -- bun test --isolate ./.claude/hooks/tests/backlink-audit-spine.test.ts` | `ce6ec019e` | `check backlink-audit-spine: 0` — 50 pass |
| 2 (missing/empty list refuses `KIT_RESOLUTION_MISS` naming the file) | same disavow-build run | `ce6ec019e` | green — refusal case asserts exit 2 + `kit_resolution_miss` + basename for 4 mutants |
| 3 (stray fence never adopted) | same disavow-build run | `ce6ec019e` | green — `before`/`after` placements render only `domain:list-host.test` |

All commands sized seconds; no command exceeded minutes.

## Checks

- `akrogon verify` on `ce6ec019e`: `verify leaf ce6ec019e818119d6eff423b58e916615325c25a: green` (every configured `checks` command, including all four named checks on a fresh LF checkout).

## Red-first evidence (from plan.synthesis)

- Plan-era run `check plan-red disavow-build tests: 1` (log `implementation/check-plan-red%20disavow-build%20tests-…-3657486.log`): CRLF copy failed `test:backlink-toxicity-spam-kits` with `builder output differs from committed raw/toxic-links.csv` — the shipped regex silently read an empty list under CRLF.
- Deliberate-break for the scoping condition (unscoped fence regex, reverted): `before` case rendered `domain:stray-host.test`.

## Limitations

None. All three done-criteria proven; no unverified criteria, no operator blockers, no known-red outcomes.
