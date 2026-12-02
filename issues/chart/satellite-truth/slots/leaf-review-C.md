# Leaf review: satellite-truth, slot C

Date 2026-12-02. Evidence tier is better-than-training (code read today) for every point. Paths are under `.claude/`.

Count: provider-site-citations 3 problems, audit-ttl-reader 1, trap-armed-evidence 3.

## provider-site-citations

### P1 · The repair rebuild does not write on the planned-network route

Lines: brief criterion 2 ("the named rebuild ... rewrites `citations.json`"), design "Drop sites" (names `runRecordedBuild` only).

Evidence: `build-pools.ts` `main` sends a recorded network that is not live and runs with `--pages plan` to `runProspectiveBuild`, not `runRecordedBuild`. That function skips `mergedCitations` when the observations hold no citations, returns before any write when `--ownership` is absent, and writes `citations.json` only when `mergedCitations` returned non-null. A planned, never-deployed network is the #998 reporter's state. A test on the live route passes criterion 2 while the reporter's route still cannot repair.

Smallest change: the design names `runProspectiveBuild` as the second caller of `mergedCitations` and says what it does with a drop-only result. The `--check` remedy names the exact rebuild command, including whether `--pages plan` is passed. Criterion 2 runs the command the remedy prints.

### P2 · No criterion covers a fresh provider-site citation on append

Lines: brief criteria 1 and 2.

Evidence: criterion 1 proves the fresh build. Criterion 2 proves a frozen URL with no new observation. `mergedCitations` builds the fresh part through `citationsPoolFile` separately from the frozen part. An implementation that filters fresh entries only in the fresh build and frozen entries only in the merge passes both criteria and still appends a new provider-site citation.

Smallest change: criterion 2's rebuild observations also hold one new citation on a provider site, one new citation whose `probe.final_url` lands on one, and one new unrelated citation. The rewritten file holds only the unrelated one.

### P3 · Missing consumer: `topic-facts.ts` publisher lookup

Line: design "Changed state and its consumers".

Evidence: `topic-facts.ts` `buildTopicFactsFile` takes a fact's publisher from the citation with the same URL, else from the capture, and halts `TOPIC_FACTS_INVALID` when both are missing. A frozen fact sourced from a now-dropped citation loses the first source. The refit the remedy orders can then halt on a fact that passed before.

Smallest change: one sentence in that paragraph naming this reader and its existing remedy (`--capture --url <url> --publisher <name>`). Open for the plan: whether a topic fact may keep a provider-site source at all.

Checked and fine: no `.md`, `.json` or `.yaml` under `.claude/` names `PROVIDER_WEBSITE_LINKED`, so criterion 4's grep is provable. `providers.schema.json` requires `client.website` and `geographies`. `search-pools-citations.md` is at the path named.

## audit-ttl-reader

### T1 · Criterion 2's gate half cannot be reached

Line: brief criterion 2 ("A configured TTL of 0, -1, 1.5 or a string is refused by the gate with a plain error naming `strategy.audit_evidence_ttl_days`").

Evidence: `approveSatelliteGate` reads the config through `readSatelliteConfig`, which validates against the schema first. The schema types the field `integer`, `minimum: 1`. All four values halt there with `SATELLITE_CONFIG_SCHEMA_MISMATCH` and never reach the reader. The audit half is reachable because `audit-io.ts` `readConfig` is a raw read.

Smallest change: prove the reader's refusal by calling the exported reader directly with those four values. Keep the audit half as written. Drop the gate half, or restate it as the schema refusal that exists today.

Checked and fine: `tsconfig.base.json` has `strict: true`, both typecheck scripts exist, and `hooks/tests/resolve-gate.test.ts` and `hooks/tests/harness/satellite-config-fixture.ts` exist.

## trap-armed-evidence

### A1 · Preload path is wrong

Lines: brief What 1, design "Owned surfaces" first bullet.

Evidence: the file is `workflow/scripts/lib/satellite-replay-fetch-trap.ts`. `workflow/scripts/satellite-replay-fetch-trap.ts` does not exist.

Smallest change: add `lib/` in both places.

### A2 · Criterion 3 cannot be proven "per runner at its trap read"

Lines: brief criterion 3, design "Runner refusals are proven at each runner's trap read with a scratch log, never by a full replay".

Evidence: the four reads sit inside functions no test can call without the run around them. `run-satellite-live-replay.ts` reads inside `runReplay` (not exported, the whole replay). `run-satellite-update-replay.ts` reads inside `stageFinalChecks` (not exported). `record-homepage-chain.ts` reads inline in its main flow. `run-satellite-cadence-capture.ts` reads inside `stageFinal`. The existing runner tests use consumers with an empty flag, so they never take the new branch.

Smallest change: the refusal is one exported function in `satellite-replay-consumer.ts` (hits, or a refusal when the flag is set and no armed line exists). Each runner calls it at its existing read. Criterion 3 is proven once at that function. The implementation report lists the four call sites, and cadence capture's stage-error condition gets its own case on the function its test already reaches.

### A3 · Criterion 1 holds a clause no test can show

Line: brief criterion 1 ("writes an armed line to the log before doing anything else").

Evidence: a test sees the log after the process ends. "Before anything else" has no observation.

Smallest change: "the script the process runs finds the armed line already in the log on its first line". The spawned test script reads the log and prints what it finds.

Checked and fine: `learnings/LESSONS.md` line 102 is the 2026-09-29 lesson. The fourth fake-flag stub, `run-satellite-update-replay.test.ts`, tests env building only and reaches no trap read.
