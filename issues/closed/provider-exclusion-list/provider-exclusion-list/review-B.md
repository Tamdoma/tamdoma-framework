# Slot B review

2026-11-19 · `check.review` · Verdict **fix**

Base `f491e9678f308cae631c51e3f430026684ea8f06`. Reviewed head `1a714c342e7d2da1b361d5fd797c8fbc04b424a5`.

## Fixes

- **F1. The top-up route stops after the first of two short cities.** Adding two list entries to the two-review-city network in `.claude/skills/arch-discover-providers/test/fixtures/` with the supported minimum of 12 yields `MISSING providers Austin`. After appending one qualifying observation for Austin, the next command prescribed by `SKILL.md:125` is the fresh build, which exits 1 with `PROVIDER_SEARCH_INSUFFICIENT` for Denver. The finalize procedure stops on that halt. A second preflight instead reports `MISSING providers Denver`, as D10 requires. In the C3/C6 route, recheck providers after the named-city top-up before the final build so the next short city can be reached. Keep the single-city verdict and the fresh-build halt.
- **F2. The top-up route sends saved ranking overrides into an avoidable dead end.** The destination's `fixture-network` provides both eight Tucson observations and a persisted `operator-ranking.json` with one evidence row per provider. This is a supported build input, also used on resume via the CLI default at `build-providers.ts:586`. Replaying the fixture with a canonical config and excluding Copper State Rooter yields `MISSING providers Tucson`. Appending a distinct valid observation restores the count to eight, but `rankWithOverride` at `build-providers.ts:370-387` correctly refuses because the new provider has no ranking evidence. The C3/C6 route at `SKILL.md:125` calls search and then build with the old override, with no step to surface the need for operator-supplied evidence for the additions. Preserve the ranking contract and make that dependency explicit in the top-up route.
- **F3. The C5 tests lack a main-branch baseline for output bytes.** `provider-exclusion.test.ts:235-249` derives the expected bytes from the same current `buildProviders` that produces the CLI output. The fixture runner's comparison at `run-fixture-network.ts:1655-1666,1692-1710` compares two executions of one checkout. A deterministic change to provider output common to the CLI and direct build, such as reordering `geographies[].providers` while preserving the ranking, can pass those comparisons and change the frozen bytes consumed by the fixture chain. The independent comparison in this review matched on both inputs. Keep an independent baseline in the C5 proof so the planned test catches this regression.

## Verification

- Read back `implementation/check-pel-tests-1795118008961-3434832.log` (11 pass), `check-pel-build-providers-1795118009322-3434962.log` (73 pass), `check-pel-repair-text-1795118009509-3435109.log` (18 pass) and `check-cheap-1795118039343-3436567.log` (exit 0, including the satellite fixture network, skill typecheck and skill scan). The report records the planned commands on the reviewed head. The criterion tests, fixtures and runner have no later changes that invalidate those runs. The C4 deliberate break in `check-pel-break-client-1795118009779-3435236.log` fails both client cases. Read back the base-red and compatibility-lock break logs named in the plan. No proof-command correction was recorded.
- `check pel-review-routes: 0` in `implementation/check-pel-review-routes-1795118191341-3574156.log` observed the two failing build routes above. It also compared base and head CLI stdout and `providers.json` bytes independently on the no-list canonical two-city input and the recorded `control/` fixture. Both matched. Fixture recordings have no changes in the diff. `git diff --check` passed.
- Read `docs/reference-index.md`, the skills area pointer and all four affected provider documents. The search rule agrees with the CLI's filename and parent-folder conditions, states the domain and name matching rules, and says to keep observations and add providers for the named city only. The provider skill and quick reference name the new exit 3 verdict. F1 and F2 cover the route gaps. The search session's adherence to the instructions remains unverified as stated in C6.

## Test-Change trailers and grants

- No `Test-Change:` trailers in `origin/main..HEAD`. The path rule in `src/test-files.ts` matches the new `test/provider-exclusion.test.ts`, and the diff contains no changes to existing test or fixture paths.
- The plan and report name zero grants and zero paid or live launches. The kept proof logs and timing records show local builds, tests and checks. Review exercised only local fixtures.

## 2026-11-19 · check.repair

Repair head `8ed067d620c2724841c31ca61885d2e7befb3387`.

- **F1 repaired** in `13fc7670be902610032184d9beeff0e4d32db3db`. Step 2 previously sent a named-city top-up straight to the build. It now says to rerun the same provider preflight before building and follow a different city verdict. A repeat verdict for the same city falls through to the build once to surface the shortfall. The search procedure counts only eligible providers, and the quick reference and checklist agree with step 2. The local route check followed Austin, Denver, `STALE providers.json`, then a successful build and `OK providers.json`, with 12 kept providers in each city.
- **F2 repaired** in `8ed067d620c2724841c31ca61885d2e7befb3387`. The Top-up section previously only instructed search to preserve observations and add providers. It now directs a missing-evidence halt to the operator, naming the providers and the effective override, and resumes at preflight with the saved observations once the updated override is supplied. The local route check reproduced the missing-evidence halt with the persisted fixture override, then supplied one evidence row and observed `STALE providers.json`, a successful build and `OK providers.json`. The saved observations were byte-identical on resume.

The route evidence is in `implementation/check-pel-repair-routes-1795118516463-3780735.log` (exit 0). The first local probe used a 4.5-rated replacement that exposed a separate Google-rating tie-order refusal. After matching that refusal on base and head, the route check used a 4.8-rated replacement with a distinct rating for the successful resume. The related diagnostic logs are `check-pel-repair-routes-1795118466082-3767549.log` and the base section of the passing route log. The existing ranking sort falls back to provider name on a score tie while validation also uses review count.

Read the C6 routes and their reference on the repair head. The planned `pel-repair-text` command passed all 18 tests (`implementation/check-pel-repair-text-1795118465348-3767548.log`). The C1–C5 code, tests and fixtures have the same inputs as the earlier runs. `git diff --check` passed. No grants or live launches.

### Handed to A

- **F3** changes an existing C5 byte expectation. Use the planned Bun CLI cases and capture independent base bytes for the no-list and fixture-control inputs so they can detect a deterministic output change. Cite C5's main-branch equivalence requirement in the `Test-Change:` trailer and run the proof on the updated head.

## 2026-11-19 · check.review after repair

Verdict **ready**. Base `f491e9678f308cae631c51e3f430026684ea8f06`. Reviewed head `2c6006d8aa9342b84b9417c14c30d34f5f2c3941`. Range diff from the original review shows the F1 and F2 docs commits and the F3 test commit following the original four unchanged commits.

- **F1 closed.** The skill, checklist and quick reference agree on rechecking after the named-city top-up. The recorded local route reaches both short cities and then builds.
- **F2 closed.** The linked Top-up section gives the operator the missing names and the effective ranking input, then resumes at preflight with the saved observations. The recorded local resume rebuilds and preserves observation bytes. Search-session adherence remains unverified as specified in C6.
- **F3 closed.** All three original C5 cases compare the CLI output against the committed main-branch bytes. The deliberate provider-order reversal failed all three cases in `implementation/check-f3-c5-break-reorder-1795118606838-3814473.log`. I regenerated the exact synthetic baseline from the base CLI and confirmed a byte match, then ran both CLIs against the recorded `control/` fixture and compared output bytes. The recorded fixture files have no diff from base. See `implementation/check-pel-review-c5-baseline-1795118712095-3834940.log` (exit 0).

Current proof logs report 11 passing criterion tests (`check-pel-tests-1795118616371-3815365.log`), 18 passing doc checks (`check-pel-repair-text-1795118616529-3815521.log`), and green configured `cheap` including the satellite fixture network (`check-cheap-1795118639558-3815646.log`). The existing provider suite's 73-pass proof remains current for its unchanged inputs. No planned cases were removed or skipped and no proof command changed. The worktree is clean and `git diff --check` passed. Checks and timing records show local runs only, with no grant use.

Two `Test-Change:` trailers appear in `origin/main..HEAD`, both on `2c6006d8a`:

- `.claude/skills/arch-discover-providers/test/provider-exclusion.test.ts` cites the brief's C5 equivalence requirement and F3. The independent expectation now catches the regression the earlier test could miss.
- `.claude/skills/arch-discover-providers/test/fixtures/providers-exclusion-main-baseline.json` cites the base build, inputs and minimum. The regenerated bytes confirm that source. The fixture is newly added.
