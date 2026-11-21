# Review A: provider-exclusion-list

check.review, slot A, 2026-11-19. Blind initial review (B's review not read).

- Base: f491e9678f308cae631c51e3f430026684ea8f06
- Reviewed head: 1a714c342e7d2da1b361d5fd797c8fbc04b424a5
- Diff: 7 files (script, new schema, new test file, 4 docs). No `AREA.md` in the diff. No `Test-Change` trailers (no existing test file changed). No grants or paid launches.

## Verification evidence

From `implementation/report.md`, all run on head 1a714c342:
- `check pel-tests: 0` (11/11) proves C1-C5.
- `check pel-break-client: 1`: both client cases go red with the client halt disabled. That is C4's deliberate break.
- `check pel-build-providers: 0` (73/73): main behavior is unchanged.
- `check pel-repair-text: 0` (18/18).
- `verify leaf 1a714c342...: green` (`cheap`, which includes `test:satellite-fixture-network`, typecheck and skills scan).

No code changed since those runs, so I reran nothing.

## Criteria against the diff

- C1. `excludedObservations` drops matching observations. `buildProviders` groups kept observations only, before `shortCity` and ranking. Host matching uses `===`/`endsWith('.' + d)` and name matching uses normalized equality (no substring match). Holds.
- C2. `runCheck` passes `excluded` into the rebuild. STALE comes from the existing comparison. No drop lines under `--check`. Observations are never written. Holds.
- C3. `shortCity` takes the first short review city in config order, so `--check` exits 3 only when that city has exclusions. A fresh build adds the excluded count only when n > 0, so the no-list text is unchanged. Holds.
- C4. The client halt and the URL halt both sit in `excludedObservations`, which `buildProviders` calls before the no-review early return. URLs are parsed only when a domain entry exists. Holds.
- C5. `exclusionListPath` checks both conditions. An absent file gives `[]`. Callers that pass no list are unchanged. Holds.
- C6. I read the docs:
  - `search-providers.md` step 4 states the path, both conditions word for word, the never-record rule and the match rule. The Top-up section keeps recorded observations and tops up the named city only.
  - SKILL.md step 2 and the checklist route `MISSING providers <city>`.
  - quickref Flow and the Halts row name the verdict and the halt.
  - None of the docs claim the search session complies with the list.
  - Holds.
- Design exclusions are respected: no config schema change, no `validateProviders` change, no observations schema change, no recorder.

## Docs

The changed behavior is documented on the pages the plan names. No other documented behavior changed.

## Findings

### Nit N1: a domain entry written as a URL is silently ignored
- Reproduction: list `{"entries":[{"domain":"https://www.lone-star-plumbing-co.example.com"}]}` in a canonical tmp layout. Build over `observations-two-cities.json` exits 0, and `providers.json` still holds "Lone Star Plumbing Co" (4 matches).
- Concern: the list is hand-written by the operator. A pasted URL would bring back the #730 harm (a listed business ranked) with no signal. The schema accepts any non-empty string for `domain`.
- Why deferred: the design defines the field as a domain. This is a handcrafted input, and no real list file written this way exists yet.
- Would promote to a Fix: a real `excluded-providers.json` holding a URL- or path-form domain. The function-check fix is a schema `pattern` refusing `/` and `:` in `domain`.

### Nit N2: no human-facing doc shows the list file's shape
- Concern: the operator creates the file, but its shape (`{entries:[{domain?,name?,reason?}]}`) lives only in `schemas/excluded-providers.schema.json`. `search-providers.md` gives the match rules, not the shape.
- Why deferred: no criterion names an operator doc. A malformed file halts `PROVIDERS_SCHEMA_INVALID` loudly, naming the path.
- Would promote to a Fix: an operator unable to write a valid list from the docs.

### Nit N3: build-path config validation moved first
- `main` now runs `validateConfig` before the observations are validated (needed for `network_id`). When both inputs are invalid, the config error is reported first. The code is the same. This is recorded in the report. No consequence for valid inputs.

## Verdict

nits
