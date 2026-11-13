# review-A — resolver-log-path (initial review)

Base `b0af639281` · reviewed head `7076054569` · diff 102 files, +868/−490.

## Evidence

- Verified green receipt: `akrogon verify` on `707605456` printed `verify leaf …: green` (covers configured `checks` = `framework:verify:cheap`).
- `check c1-fill: 0`, `check c2-judges: 0`, `check c3-dispatch: 0`, `check c5-batch: 0`, `check c6-docs: 0`, `check c7-runbook: 0`, `check hooks-selftest: 0` (5110/0), `check skills-sweep: 0`, `check cheap: 0` — logs under `implementation/`.
- No covered operation or paid launch occurred; `grants[]` empty; no count lines owed. Run-check output kept and cited per the rule.

## Judgment against criteria and design

- **Builder/fill (c1, c2):** `skillLogPath` + `logBasename` live in `skill-registry.ts` beside `PREFIX_TO_CATEGORY` (final-shape check C). Lane segment is registry `skill.name` — alias cannot drift. `draft()` runs `validateOutputPaths` then fills only `=== undefined`; id comes from `existing.id || randomUUID()` upstream, so `skillLogPath(..., h.id)` is typed string. `batch-size-fit.ts` re-exports (consumers unchanged); `run-unit-outcome-proof.ts` copy deleted. `run-residue-triage-proof.ts` keeps `localToday` — design's final-shape check explicitly excludes it (D).
- **Judge (c3):** `log_path`-keyed `.md` values with `normalizePath` non-null are judged by `validateSpecPath` after security/policy checks; error names the judge message plus the builder-expected path when servable, message alone when not. `.json`/`run.json`, `.temp/`, and hook-state record fields unjudged — matches design Q5(ii) and D13. `pretool-skill` validates before mkdir; the committed end-to-end case proves refusal at admission, exit 2, expected path named, no folder created.
- **Docs (c6, c7):** caller docs teach omit/resolver-fill; batch docs show caller folder + `logBasename` name; worker docs point at `outputs.log_path`; `mini-blueprint-plan.md` + `admin-mini-blueprint/SKILL.md` teach the resolver fill and crash-resume reads `outputs.log_path` — the committed tests prove both modes. Doc-scan finds no refused example; a grep of `.claude/` docs and `docs/` finds no `.spec…logs…*.md` survivor outside scanned files.
- **Lesson (c4):** retired line removed; `Applied` appended naming the stop. The mechanism is stopped on every reachable path: resolver fills canonically, `validateOutputPaths` refuses malformed `.spec` `.md` at dispatch before folder creation — a loud refusal before harm. Non-`.spec` `.md` logs were never the lesson's mechanism. Retire exit satisfied.
- **Test changes:** every `.test.ts` fixture edit is canonicalization under the new judge — the cited source is the landed judge itself, an expectation the old values now violate. Missing-output parity split (resolver fills ⇒ `log_path` not missing; validator keeps raw contract) is faithful. `Test-Change:` citations exist for all changed recorded/added test paths (two trailer-only commits added missing reasons).
- **Deliberate-break rule:** the malformed-overlay and malformed-dispatch tests are the planted red that flipped green; red evidence is recorded in plan.md's "Recorded red" and the captured logs.
- AREA.md: none in the diff. B's trailer/trailer-source duty is B's.

## Findings

None at Fix or Nit level. Noted and judged out of scope: mid-file `import` in `batch-size-fit.ts` (works; hoisted); U5's combined-run env pollution reproduces on baseline and `hooks:selftest --isolate` is green; `check c5-batch` had one intermediate red from `-t` filtering inside a fixture-chained file — full-file run green, recorded in `implementation/report.md`.

## Verdict

`ready` — requesting `merge`.
