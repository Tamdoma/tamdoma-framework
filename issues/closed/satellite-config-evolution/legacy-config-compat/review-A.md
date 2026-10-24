# Review A: legacy-config-compat

Base `5ee9b5236` (origin/main). Reviewed head `41eb645cb`. Scope: full diff `origin/main...HEAD` (9 files), judged against plan D1–D11, the brief's seven done-criteria, and the design's exclusions. No AREA.md touched; doc check below.

## Findings

No Fixes.

### Nits

- N1 — The engine-level malformed-file leg covers a wrong `domains` shape but not unparseable JSON; the parse branch is only unit-proven via `bannedOutboundDomains`. Deferred: both arms throw `INVALID_INPUT` before any write through the same boundary; promotion evidence would be a SyntaxError escaping the resolver's `try/catch`, which the code structure rules out.
- N2 — `.spec`-prefixed legacy paths resolve through `repoRoot()` rather than `resolveRepoPathField`, so a consumer running under `TAMDOMA_TEST_SPEC_ROOT` resolves them to repo root, not the test spec root. Deferred: historical configs used repo-relative paths; the spec-root override exists for test sandboxing only. Promotes to a Fix if a real config names a `.spec/`-prefixed path under a divergent spec root.
- N3 — `## Drip Cadence Contract` still says the block declares "the `banned_outbound_domains` policy" without naming the legacy path source; the new `## Schema Version` sentence covers it. Deferred: the paragraph is not false, just incomplete; plan D9 scoped the README to Schema Version.

## Evidence

- Frozen fixtures verified byte-identical to their sources: `inline-0-6-0` = `HEAD:fixture-network/control/satellite-network-config.json`; `pre-dda95eaaa` = `dda95eaaa~1:` same path.
- Report's proof runs confirmed on `41eb645cb`: `legacy-config-readers` 9/9, `legacy-config-cadence` smoke ok, `test:satellite-network` 87/0, `test:drip-cadence` green, `test:satellite-network-plan` 174/0, `satellite-config-gate` 6/0, `fixture-network` and `satellite-network-paths` green, `akrogon verify` green (`verify leaf 41eb645cb: green`).
- Test corrections reviewed under the proof-command/expectation rules: `run-fixture.ts` corrections are A's planned-test fixes — write ordering after `regenerate()` and the dry-run `sites` assertion — each committed with `Test-Change` trailers and no expectation weakening; the corrected file's green run (`check-legacy-config-cadence-1792447738326-1652246.log`) postdates the latest change.
- `run-satellite-update-replay.ts` unchanged per D5 (verified in diff); its consumer config is the inline-shaped pilot-trials snapshot.
- No new `checks`/`merge_checks` entries; schema `additionalProperties: false` retained; resolver refusal codes keep the `banned_outbound_domains` substring contract.

## Verdict

nits — three deferred observations, no blocking defect.
