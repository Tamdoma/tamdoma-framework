# Implementation report: provider-dossier (slot B)

- Base: `e75bc9a61`
- Head: `921e2dc3c` ("provider-dossier: arch-discover-providers skill and network-provider-discovery phase")
- Mode: delegated, 5 sequential workers (briefs 1-4 implementation, brief 5 full-suite repair) + B direct fix (`min_providers` default) + B verification.

## Changed files and reasons

New skill `.claude/skills/arch-discover-providers/` (brief 1 + 2):

- `schemas/providers.schema.json`: `providers.json` shape per design.md, `_schema_version` const `"1.0.0"`.
- `schemas/provider-observations.schema.json`: observations input shape.
- `scripts/build-providers.ts`: deterministic boundary; exports `buildProviders`, `main(argv, stdout, stderr)`, `HaltError`; Ajv 2020-12 validation; `stableJsonForHash` writes; stdlib CLI parsing; `HALT: <CODE>: <detail>` to stderr + exit 1, comparison table to stdout on `CLIENT_NOT_RANKABLE`.
- `SKILL.md`: handoff skill, `allowed-tools: [Read, Write, Bash, WebSearch]`, routes default = discovery then finalize (B added explicit `default: 12` on `min_providers`).
- `subroutines/discovery/search-providers.md`: config scan, per-city `<industry> in <city>` WebSearch, sourced observations write, inactive skip.
- `subroutines/finalize/build-providers-file.md`: CLI run, halt surfacing, output check.
- `kit/quickref.md`: required kit file.
- `test/build-providers.test.ts` + 8 fixtures: 18 cases, each reading only its named fixture.

Blueprint wiring (brief 3):

- `.claude/workspaces/seo/blueprints/satellite-network.md`: phase `network-provider-discovery` after `foundation-init`; blocking row `satellite-foundation-provider-config` (`PCC-SAT-028`).
- `.claude/workspaces/seo/satellite-network/runbook.md`: Phase Reference row 2 + renumber, one Failure Modes row.
- `.claude/workspaces/seo/satellite-network/phase-input-map.json`: `network-provider-discovery` entry.
- `test/fixtures/satellite-network-blueprint-handoff.json`: phases list insert.
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts`: `expectedPhases`, five `phaseIndex` 14 to 15, nineteen-phase walk.

Wrapper + AREA (brief 4):

- `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts`: exported `resolvePhaseInputPath` with `00-network/` branch; `phaseInputPaths` delegates.
- `.claude/hooks/tests/orchestrator-wrapper.test.ts`: two-site-roots same-path test.
- `.claude/skills/AREA.md`: one Key-files bullet (34 lines, four sections intact).

Generated + repair:

- `.claude/workflow/skill-dependencies.yaml`: regenerated (`providers_path`, `observations_path` rows).
- `.claude/hooks/tests/resolve-gate.test.ts` (brief 5): six gate-index 14 to 15.
- `.claude/hooks/tests/validate-handoff-schema.test.ts` (brief 5): `arch-discover-providers:operator_ranking` added to `KNOWN_OBJECT_INPUT_DEFECTS`.

## Commands run with results

Worker red/green: skill test red first (`Cannot find module`), then green 18 pass / 0 fail; byte-identity shown by two CLI runs with clean `diff`.

B final verification (worktree root, `AKROGON_BASE=e75bc9a61...`):

- `bun run hooks:selftest`: 1541 pass, 0 fail, 101 files.
- `bun run hooks:parity`: 17 pass, 0 fail.
- `bun run contracts:verify`: `contracts: ok` (only pre-existing `test-audit-backlink-portfolio` warns in an untouched file).
- `bun test ./.claude/skills/arch-discover-providers/test/build-providers.test.ts`: 18 pass, 0 fail.
- `bun run test:satellite-network-blueprint`: all PASS incl. `nineteen-phase-walk: walked=19`.
- `bun run skills:scan`: compliant=83, failures=0.
- `bun run test:satellite-network-paths`: ok.
- `tsc --noEmit --strict` on script + test (worker): clean.

Artifact paths: briefs at `<leaf>/implementation/brief-1.md` through `brief-5.md`; fixtures at `.claude/skills/arch-discover-providers/test/fixtures/`; worker transcripts in the session dir.

## Known limitations

- `operator_ranking` evidence is shape-checked only; `source_url` values are never fetched (plan's open limitation).
- Semantic ranking invariants live in `validateProviders`, not JSON Schema (inexpressible there); the script self-checks its own output.
- Null-rated providers are excluded from evidence and the printed table, sorting last in `order` by name.
- Blocking-row artifact cells reuse the PCC-SAT-001 pair (runbook to phase-input-map); `contracts:verify` resolves both.

## Unverified criteria

- C3 live-search half: no real WebSearch invocation was recorded. This seat has no harness search tool, and every reachable engine was bot-walled from this environment (DDG 202 challenge, Bing bot page over HTTP and headless Chromium, Google "unusual traffic" captcha in headless Chromium, Mojeek/Startpage captcha, Ecosia 403, YellowPages 403, Nominatim empty, Overpass 406; only Marginalia answered and its index returns no usable provider homepages). No URLs were fabricated. Re-run action for a WebSearch-capable seat: invoke `arch-discover-providers` on `test/fixtures/config-two-review-cities.json`, keep the resulting `provider-observations.json` under `test/evidence/`, and confirm each record cites its result URL.
- All deterministic C3 parts (fixtures, halts, byte-identity) are verified green. All other criteria C1, C2, C4-C7 verified.

## Repair round 1 (check.fix)

- Before: `921e2dc3c`; after: `1dfe30aa4` ("provider-dossier check.fix: runbook phase number, ranking guard, live-search evidence").
- R-B/F1: runbook §Partial Deploy Recovery "phase 17" fixed to 18; grep confirms no other stale numeric reference.
- R-B/F3 + R-A/N1: `rankWithOverride` now rejects a non-object ranking, non-array `evidence`, non-object entries, and bad `direction` with `HALT: PROVIDERS_SCHEMA_INVALID`; new `operator-ranking-malformed.json` fixture + test (skill suite 19 pass).
- R-B/F2 + R-A/F1: C3 evidence recorded. R-A's Bing-curl probe was re-checked and does not work (all 164 page hrefs are Bing-internal filler; zero external result URLs). Brave Search HTML over curl does return real provider URLs and was used instead, executing `discovery/search-providers` manually: 6 queries (template + follow-ups per city), 32 observations (17 Austin, 15 Denver, one client each), all `source_url` values present in the recorded results, ratings `null` as genuinely unavailable. Kept at `.claude/skills/arch-discover-providers/test/evidence/` (`provider-observations.2026-09-22.json`, `queries-2026-09-22.txt`, `run-2026-09-22.log`). Real CLI outcome: exit 1, `HALT: CLIENT_NOT_RANKABLE` (null client rating), reproduced verbatim by B. B independently verified: schema valid, counts, all 31 non-client source URLs in the queries file.
- Verification after repair: skill suite 19/19, parity 17/17, contracts ok. Note for re-check: the search tool used was Brave-via-curl, not the harness WebSearch; the observations file proves real cited result URLs.
- Remaining limitation: no ranked `providers.json` from live data, since Brave exposes no rating data; a WebSearch-capable seat with Google access could extend the evidence file with observed ratings.
