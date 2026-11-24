# Final-shape check 2 B: analytics-port (2026-11-22)

Defects only, all in CHANGED live-clause 1a. CHANGED apply-proof-gaps 1a: none. SK = `.claude/skills/arch-create-analytics-config`. R1 = Buffalo `12d61837f`.

- E1. Steps (2) and (4) cannot call the content check with what R1 exports.
  - Fact: `contentDiff(expected, version)` takes an `Expected`. Only `expectedOf` builds one from an import file, and `expectedOf` and `importFileSchema` are module-private in `SK/scripts/apply-gtm-api.ts`. The R1 test imports only `builtInApiType`, `runApply`, `SIGNATURE`, `toApiResource`.
  - Consequence: the leaf either rewrites `expectedOf` in its test and its seat step (a second copy of the rule, against 3a) or makes an unnamed edit to the product script.
- E2. Step (2) checks half of the rule that decides the run kind.
  - Fact: `runApply` `ours` is `description === SIGNATURE` and an empty `contentDiff`. Step (2) names only `contentDiff` and the key events.
  - Consequence: a live version with the same content and another description (a hand re-publish as version 11) passes step (2). Step (3) then takes `build` and publishes on Buffalo's container (6a).
- E3. The committed test in (4) has only one of its inputs in the repo.
  - Fact: step (2) reads Buffalo's saved `gtm-container-import.json` by path in the Buffalo repo. The line commits the recording only.
  - Consequence: the replay test fails on any other checkout and in the `git archive HEAD` consumer that verify builds.
- Fix for E1, E2 and E3 together: steps (2) and (4) run `runApply` itself, not `contentDiff`, with a client that answers each GET from the recording and throws on POST and DELETE. Expected result is `run: readback-only` and `matched: true`. This uses the real rule with no new export and makes a write impossible. It needs two additions to the line:
  - the recording holds every GET on that path: `containers:lookup`, `dataStreams`, `keyEvents`, `versions:live`, `version_headers:latest`.
  - copies of Buffalo's saved `analytics-apply-branch.json`, `gtm-container-import.json` and `gtm-desired-state.json` are committed beside it (5a allows copies of the walk's saved data).
