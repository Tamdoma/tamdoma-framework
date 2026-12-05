# Plan: provider-path-resolve

Plan synthesis, slot A, 2026-12-03. Source: brief.md + design.md (Exits fork Q3 3a plus the 2026-12-03 final-shape correction narrowing the escape rule, signposts 3a/4a). The brief and the design agree; two factual errors inside the design are noted for review below, neither reopens locked scope.

## Notes for review

- **Design error, `--recording`.** The design's leaf-architecture parenthetical lists `--recording` among the path flags. In `topic-facts.ts` `--recording` takes inline JSON (`--recording <json>`, `readRecording` parses the value itself at `topic-facts.ts:512-525`), not a path. Resolving it would corrupt a non-path input. D6 therefore resolves every listed path flag except `--recording` and records this correction here; the locked decision (every *path* argument resolves once at parse) is kept whole.
- **Design line references are stale** (`build-providers.ts:595-597` is now the `defaultRankingPath` join at :595 in a 744-line file whose parse-error exit-2 block sits at :695-699; `build-pools.ts:1530-1536` is the parse catch at :1531-1536). Substance matches the live code; no conflict.
- **`build-providers.ts --check` with observations present and an unreadable config already exits 1 today** (the observations verdict passes, then the config read halts). The #1005 bug bite is the observations-*absent* combination, where the `MISSING` verdict fires first and exit 3 routes the skill to a full research session. Criterion 1's proof covers both combinations.

## Decisions

- **D1 (one shared resolver inside the skill's scripts, signpost 3a).** New module `.claude/skills/arch-discover-providers/scripts/path-args.ts` exporting `resolveRepoPathArg(flag: string, value: string): string`. It applies `normalizePath` semantics from `repo-paths`, classifies the input as absolute when it starts with `/` or `//` or matches `^[A-Za-z]:/` (mirroring `resolveRepoPathWithOps`'s own classification), and for a relative input strips no-op leading `./` segments and then refuses when the first remaining segment is `..`. Every leading-`..` input escapes the repo through `resolveRepoPathField` for every non-`.spec` input, so nothing that resolves inside the repo is ever refused; `.spec/...` inputs never carry a leading `..`, so they pass (the correction's X4). Refusal throws `new Error('HALT: INPUT_PATH_REFUSED: ' + flag + ': a relative path with a leading .. segment is refused: ' + value)`. All other inputs return `resolveRepoPathField(value)`. `resolveRepoPathField` itself and its other callers are unchanged (exclusion).
- **D2 (resolve once at the end of parse).** Each script's `parseArgs` validates required flags, combinations and enum/scalar values exactly as today, then resolves every present path flag through `resolveRepoPathArg` in one pass as its last step. Path flags per script: `build-providers.ts` — `--network-config`, `--observations`, `--output-dir`, `--operator-ranking`; `build-pools.ts` — `--network-config`, `--observations`, `--output-dir`, `--ownership`, `--about-titles`; `dilutor-fit.ts` — `--network-config`, `--output-dir`, `--out`, `--judgments`; `topic-facts.ts` — `--network-config`, `--output-dir`, `--out`, `--judgments`. `topic-facts.ts --recording` is inline JSON and never resolved (D6). `--pages`, `--now`, `--url`, `--publisher`, `--min-providers` are not paths and never resolved. In `build-providers.ts` the `defaultRankingPath` join and its `existsSync` probe run after resolution so they use the resolved `--output-dir` (design: paths resolve before `defaultRankingPath` joins).
- **D3 (the refusal reaches the exit-1 HALT path, never exit 2).** The resolver throws a plain `Error` whose message starts with `HALT: `. Each script's parse catch gains one preceding branch: when the caught error's message starts with `HALT: `, print the message to stderr and return 1 with no usage line; otherwise the existing usage-plus-exit-2 behavior stands. This answers the design's open question uniformly across all four scripts and matches how dilutor-fit/topic-facts already route runtime `HALT: `-prefixed errors to exit 1.
- **D4 (config before observations verdict in `--check`).** `build-providers.ts` `runCheck` reorders to: read and `validateConfig` `--network-config`, then `readExclusionList`, then the observations existence verdict (`MISSING provider-observations.json`, exit 3), then read/validate observations, then the rest unchanged. An unreadable or unparseable config therefore always exits 1 with `HALT: PROVIDERS_SCHEMA_INVALID: input file not found: <path>` (or the parse line) naming the resolved path, and no `MISSING` line can print. A missing `--output-dir` stays unrefused: the derived observations path simply does not exist, which is exactly the exit-3 verdict criterion 2 keeps (the design rejects requiring the output parent to exist).
- **D5 (docs run from the repo root).** Every documented invocation of a skill script is rewritten to the repo-root form `bun .claude/skills/arch-discover-providers/scripts/<script>.ts`, and every "run from the skill directory" instruction is removed; where a lead-in sentence is needed it says the commands run from the repo root. Affected pages: `SKILL.md` (step-2 preflight commands and steps 5-8), `kit/quickref.md` (preflight, probe-source, finalize lines), `subroutines/finalize/build-providers-file.md`, `subroutines/finalize/build-pools-file.md`, `subroutines/finalize/dilutor-fit.md`, `subroutines/finalize/topic-facts.md`, `subroutines/discovery/about-titles.md`, `subroutines/discovery/topic-ownership.md`, `subroutines/discovery/search-pools-citations.md`. `subroutines/discovery/search-providers.md` carries no script commands and stays unchanged. Exit-code routing prose is untouched; SKILL.md step 2's exit-3-to-research routing stays exactly as written (it is truthful once criterion 1 lands).
- **D6 (`--recording` is not a path).** See notes for review. Resolution never touches it; no test case asserts on it beyond the non-path scan below (traced in C4's condition trace: reaching the recording read requires a full bound network, and the only violation — path-resolving inline JSON — corrupts before any read, which the `--pages` non-path case already demonstrates for the resolution loop's flag selection).
- **D7 (test style, standing design).** All proofs spawn the scripts as child processes (`spawnSync(process.execPath, ...)`, the `topic-ownership-check.test.ts`/`probe-source.test.ts` style). Criterion 3 stages the pilot-trials snapshot under a fresh `mkdtemp` project root passed to the child through `CLAUDE_PROJECT_DIR` plus `TAMDOMA_TEST_SPEC_ROOT` (never through parent-process env mutation), so `.spec/...` arguments resolve to a spec base outside the repo root — the exact input-vs-resolution split the correction demands. All other criteria use absolute temp paths. `build-providers.test.ts`'s existing `exits 3 when provider-observations.json is absent` case stays true and unchanged.
- **D8 (waves).** Two units in one wave; not serial-solo.

## Read-first paths

- `docs/reference-index.md` — grounding index (configured); `.claude/skills/AREA.md` — skill-area commands and the arch-discover-providers entry.
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `resolveRepoPathField` (:148-166), `resolveRepoPathWithOps` (:129-146), `normalizePath`, `REPO_ROOT_MARKERS`, `specBaseDir`/`TAMDOMA_TEST_SPEC_ROOT`, the `CLAUDE_PROJECT_DIR` repoRoot honor (:75-83).
- `.claude/skills/arch-discover-providers/scripts/build-providers.ts` — `parseArgs` (:650-691), `runCheck` (:650-699 area, the reorder target), `main` parse catch (:695-699), `HaltError`, `exclusionListPath` (:430-436).
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts` — `parseArgs` (:1244-1281), `main` parse catch (:1531-1536), `runCheck`/`runRecordedCheck` (:1074-1156).
- `.claude/skills/arch-discover-providers/scripts/dilutor-fit.ts` — `parseArgs` (:60-98), `main` parse catch and HALT routing (:232-268).
- `.claude/skills/arch-discover-providers/scripts/topic-facts.ts` — `parseArgs` (:150-192), `readRecording` (:512-525, the `--recording` evidence), `main` (:613-675).
- `.claude/skills/arch-discover-providers/test/topic-ownership-check.test.ts` — the child-process + snapshot staging style; `.claude/workflow/scripts/fixtures/pilot-trials/snapshot/files` — the staged network (control root under `.spec`, artifacts under `seo/`).
- `.claude/skills/arch-discover-providers/test/build-providers.test.ts` — existing `--check` cases (:263-379) that must stay green.
- `.claude/skills/arch-discover-providers/SKILL.md`, `kit/quickref.md`, `subroutines/**/*.md` — the doc surface of criterion 5.
- `.claude/workflow/scripts/run-satellite-live-replay.ts` (:1431-1447) — the cross-directory consumer passing absolute paths; unaffected, verify only.
- `learnings/LESSONS.md` — consulted. Relevant: `bun test <path>` needs the `./` prefix (2026-09-13 — both proof commands carry it); `Test-Change:` trailers are single lines citing each touched test file (2026-10-24 — the test commit follows it); plan every claim in a page describing a changed surface (2026-09-26 — D5 rewrites every skill-directory instruction and command path in each touched page, not one); grep sibling docs for a corrected claim (2026-09-12 — criterion 5's scan test does this mechanically over every `.md` under the skill).

## Needed interfaces

- New: `resolveRepoPathArg(flag: string, value: string): string` in `scripts/path-args.ts` (D1) — the single implementation both the refusal and the resolution go through in all four scripts.
- Unchanged: `resolveRepoPathField` from `_shared/libraries/repo-paths` (exclusion), each script's `main`/`parseArgs` signatures, every exit-code contract documented in the skill (1 HALT, 2 usage, 3/4 verdicts), `HaltError` in build-providers/build-pools.
- No schema, fixture or handoff contract changes.

## Units

### U1 — parse-time path resolution, refusal and the `--check` reorder

**Owns:** `.claude/skills/arch-discover-providers/scripts/path-args.ts` (new), `build-providers.ts`, `build-pools.ts`, `dilutor-fit.ts`, `topic-facts.ts`.
**Shared test resources:** none (all proofs use private `mkdtemp` trees; the committed tests are already on the branch).
**Depends on:** nothing.
**Work:** D1-D4 plus D6. Proves criteria 1, 2, 4 and the script half of 3.

### U2 — documentation rewrite to repo-root commands

**Owns:** `.claude/skills/arch-discover-providers/SKILL.md`, `kit/quickref.md`, `subroutines/finalize/build-providers-file.md`, `subroutines/finalize/build-pools-file.md`, `subroutines/finalize/dilutor-fit.md`, `subroutines/finalize/topic-facts.md`, `subroutines/discovery/about-titles.md`, `subroutines/discovery/topic-ownership.md`, `subroutines/discovery/search-pools-citations.md`.
**Shared test resources:** none.
**Depends on:** nothing (the doc command form `bun .claude/skills/arch-discover-providers/scripts/x.ts` is correct independent of when U1 lands).
**Work:** D5. Proves criterion 5.

## Waves

- **Wave 1:** U1, U2 (disjoint owned paths, no shared test resource, no dependency).

## Criterion proofs

One command proves the leaf's new tests; the existing `--check` suite case proves criterion 2's other half:

- **`akrogon run-check --name ppr-criteria -- bun test ./.claude/skills/arch-discover-providers/test/provider-paths.test.ts ./.claude/skills/arch-discover-providers/test/provider-paths-cwd.test.ts`** — size: seconds (red run took 1.75 s for 16 tests). Rerun trigger: any of the four scripts, `path-args.ts`, the two test files, the snapshot fixture, the doc pages.
- **`akrogon run-check --name ppr-existing-missing -- bun test ./.claude/skills/arch-discover-providers/test/build-providers.test.ts -t "exits 3 when provider-observations.json is absent"`** — size: seconds. Rerun trigger: `build-providers.ts` `runCheck`/`parseArgs`, the fixture pair.

No paid, live or network operation anywhere in this leaf. No restart boundaries (no slow runs).

### C1 (done-criterion 1) — unreadable `--network-config` exits 1 HALT naming the path, never MISSING

- **Mechanical behavior:** `runCheck` reads and validates `--network-config` before the observations verdict; an unreadable config throws `HaltError` before any `MISSING` print and exits 1.
- **Observation:** child-process spawns of `build-providers.ts --check` against absolute temp paths. (a) observations absent, config nonexistent: exit 1, stderr contains `HALT:` and the config path, neither stdout nor stderr contains `MISSING`. (b) observations present in a real output dir, config nonexistent: same assertions. Before: (a) exits 3 printing `MISSING provider-observations.json` (the #1005 reproduction); (b) already exits 1.
- **Test:** `provider-paths.test.ts` describe "criterion 1". **Command:** `ppr-criteria` above.
- **Condition trace:** "never prints MISSING" — the assertions forbid `MISSING` on both streams in both combinations; the violation is the current order itself, so (a) fails red at planning with no injection. "naming that path" — asserted by `stderr` containing the exact passed config path. The reorder can also break the config-*readable* path (criterion 2), covered there.
- **Red at planning:** natural — exit 3 `MISSING provider-observations.json` with empty stderr for case (a). Recorded in the red-run log below.

### C2 (done-criterion 2) — readable config, no observations: `MISSING provider-observations.json`, exit 3, including a nonexistent `--output-dir`

- **Mechanical behavior:** the config read passing, the observations existence verdict fires before any output-dir-dependent step; a missing `--output-dir` is never an error.
- **Observation:** (a) the existing in-repo case `exits 3 when provider-observations.json is absent` in `build-providers.test.ts` stays green — the explicit `--observations` path form, proven by `ppr-existing-missing`. (b) new child-process case in `provider-paths.test.ts`: `--check` with a readable config and a `--output-dir` that does not exist (no `--observations`, so the default `<output-dir>/provider-observations.json` derivation is exercised): exit 3, stdout contains `MISSING provider-observations.json`.
- **Test:** `provider-paths.test.ts` describe "criterion 2" plus the existing case. **Commands:** `ppr-criteria` and `ppr-existing-missing`.
- **Condition trace:** "including when `--output-dir` does not exist" — the new case names exactly this condition. The violation (refusing or erroring a missing output-dir) does not exist in current code, so the case is green at planning and was shown red by temporary edit: inserting `if (!existsSync(args.outputDir)) throw new HaltError('PROVIDERS_OUTPUT_DIR_MISSING', args.outputDir)` at the top of `runCheck` produced `Expected: 3 / Received: 1` in this test (log `ppr-c2-violation`, below); the edit was discarded. The reorder itself can move the verdict behind a crash (e.g. reading exclusion state before the verdict): the case would exit 1, so it covers the reorder's reach into this criterion — traced, no second injection needed since any such regression is the same assertion.

### C3 (done-criterion 3) — same result and same reads from repo root and skill directory; absolute paths pass through

- **Mechanical behavior:** every path argument resolves once at parse through `resolveRepoPathField` against the detected repo root (`CLAUDE_PROJECT_DIR` in the test child), independent of cwd; absolute inputs are never repo-rooted.
- **Observation:** the pilot-trials snapshot staged under a fresh temp root; children spawned once with `cwd` = the temp root and once with `cwd` = `<root>/.claude/skills/arch-discover-providers`, repo-relative `--network-config .spec/workspaces/seo/satellite-network/<id>/satellite-network-config.json` and `--output-dir seo/satellite-network/<id>/00-network`, `--pages plan` where documented. Per script, `{status, stdout, stderr}` from the two cwds must be exactly equal and must equal the deep verdict the snapshot deterministically produces, which proves the reads reached the fixture files rather than failing identically: `build-providers.ts` — exit 4 `STALE providers.json` (the snapshot's frozen dossier predates the current build output; the verdict is still a deep read of config, observations and frozen dossier); `build-pools.ts` — exit 0 `OK 16 files pass`; `dilutor-fit.ts` — exit 0 `OK 75 pages`; `topic-facts.ts` — exit 0 `OK 42 pages`. The absolute-passthrough case: config and observations copied to a temp dir outside the repo root, `--check` from both cwds gives exit 4 `MISSING providers.json` — an implementation rooting absolutes inside the repo would instead report the config as missing.
- **Test:** `provider-paths-cwd.test.ts`. **Command:** `ppr-criteria`.
- **Condition trace:** "same result from any working directory" — strict `toEqual` over both runs per script; the violation is current behavior, so all four cases fail red at planning with no injection. "absolute paths pass through unchanged" — green at planning (already true); the violation is an implementation that repo-roots absolutes, which is a new branch no injection can exist before — traced: the case's deep-verdict assertion (`MISSING providers.json`, not `input file not found` for the config) fails under any such implementation because the rooted config path would not exist. ".spec inputs must keep resolving to the spec base even though it is outside the repo" — the snapshot control root lives under the child temp root's `.spec` while `TAMDOMA_TEST_SPEC_ROOT` points there; a resolution-based escape refusal would refuse or misplace these inputs and turn all four snapshot cases red, so the cases themselves are the condition's proof (the correction's X4).
- **Red at planning:** natural — root run reaches the deep verdict while the skill-cwd run exits 1 `input file not found` or `MISSING <artifact>` per script. Recorded below.

### C4 (done-criterion 4) — leading `..` refused exit 1 HALT naming the argument, in all four scripts

- **Mechanical behavior:** `resolveRepoPathArg` tests the input string (D1) and throws at parse; D3 routes it to exit 1 with the HALT line, never exit 2.
- **Observation:** child-process spawns, one per path flag per script (build-providers 4, build-pools 5, dilutor-fit 4, topic-facts 4 — 17 cases) plus a `./../x` case. Each case's input is `../escaped-<n>` run from `<tmp>/child` with a file or directory *existing* at `<tmp>/escaped-<n>`, so the refusal is pinned to the input string rather than any missing input: exit 1, stderr contains `HALT: INPUT_PATH_REFUSED` and the flag name, stderr does not contain `usage:`.
- **Test:** `provider-paths.test.ts` describe "criterion 4". **Command:** `ppr-criteria`.
- **Condition trace:** "in each of the four scripts" — the matrix covers every path flag of every script, so a missed flag or script fails its own case. "never the parse-error exit 2" — the exit-1-plus-no-`usage:` assertions fail if the refusal lands in the usage path. "tests the input, not the resolved location" — the existing-file arrangement: a resolution-based refusal would still fire here, so the discriminating half is the `.spec` acceptance proven in C3's snapshot cases (traced across criteria; one test file cannot both refuse and accept the same input). `./` hiding — the `./../escaped.json` case fails if the implementation matches only a literal `../` prefix. Non-path flags — `--pages ../x` exits 2 with no `INPUT_PATH_REFUSED` (already green at planning; guards the resolution loop's flag selection; `--recording` traced under D6).
- **Red at planning:** natural — stderr carries downstream verdicts (`POOLS_SCHEMA_INVALID: network config missing network_id`, `MISSING dilutor-eligibility.json`, …) or exit 2/3, never `INPUT_PATH_REFUSED`. Recorded below.

### C5 (done-criterion 5) — no doc routes to the skill directory; documented commands run from the repo root

- **Mechanical behavior:** doc content only; no script behavior.
- **Observation:** a scan over every `.md` file under `.claude/skills/arch-discover-providers/` (a) rejects any `skill directory` phrasing case-insensitively, and (b) rejects any documented `bun` invocation of one of the five skill scripts whose path does not start with `.claude/skills/arch-discover-providers/scripts/`. The executable proof that the rewritten command form works from the repo root is C3 itself: the criterion-3 children run the scripts by repo path resolution from the repo root, and U2's doc rewrite is mechanical text replacement of the same paths the tests execute.
- **Test:** `provider-paths.test.ts` describe "criterion 5". **Command:** `ppr-criteria`.
- **Condition trace:** "no file" — the scan enumerates the whole tree, so a missed page (the 2026-09-12 sibling-docs lesson) fails the scan. "each documented command" — the matcher covers all five scripts including `probe-source.ts`; a command split across a line break is still matched (`\s` spans the newline). No injection possible on unwritten text — red is natural at planning.
- **Red at planning:** natural — 7 files carry `skill directory` phrasing and `bun scripts/…` commands. Recorded below.

## Red-run log

Tests committed on the leaf branch before product code: `c04295a93a`.

- `check ppr-criteria-red: 1` — `implementation/check-ppr-criteria-red-1796293863707-313952.log`. 4 pass, 12 fail, exactly the planned distribution:
  - criterion 1 observations-absent case: fail (exit 3 `MISSING provider-observations.json` — the #1005 reproduction); observations-present case: pass (already exit 1 today, noted above).
  - criterion 2 missing-output-dir case: pass at planning (the behavior the design keeps; violation shown separately below).
  - all 17 + 1 refusal cases in the four per-script matrix tests and the `./../x` test: fail — no `INPUT_PATH_REFUSED` exists; pre-fix stderr carries downstream verdicts instead, proving the arrangement files were read.
  - `--pages ../x` non-path case: pass (exit 2 already; guards the future flag selection).
  - both criterion-5 scans: fail — 7 files name the skill directory and every documented command is `bun scripts/…`.
  - all four criterion-3 same-result cases: fail — root cwd reaches the deep verdict (`OK 16 files pass`, `OK 75 pages`, `OK 42 pages`, `STALE providers.json`), skill cwd fails inputs (`HALT: POOLS_SCHEMA_INVALID: input file not found: .spec/…`, `MISSING dilutor-eligibility.json`, `MISSING topic-facts.json`, `MISSING provider-observations.json`).
  - absolute-passthrough case: pass (already true today; guards the resolution implementation).
- `check ppr-c2-violation: 1` — `implementation/check-ppr-c2-violation-1796293903982-315733.log`. Criterion-2 violation injection: a temporary `HaltError` on missing `args.outputDir` at the top of `runCheck` turned the missing-output-dir case red with `Expected: 3 / Received: 1`. Edit discarded; `git status` clean on the scripts directory after the revert.

## Doc checklist

One line per affected doc; criterion 5's scan enforces the mechanical half.

- `.claude/skills/arch-discover-providers/SKILL.md` — rewrite step-2 preflight commands and steps 5-8 `bun scripts/…` to the repo-root form.
- `.claude/skills/arch-discover-providers/kit/quickref.md` — rewrite the preflight, probe-source and finalize command references.
- `.claude/skills/arch-discover-providers/subroutines/finalize/build-providers-file.md` — drop "Run from the skill directory", rewrite the build command.
- `.claude/skills/arch-discover-providers/subroutines/finalize/build-pools-file.md` — same for preflight, build and title-freeze commands.
- `.claude/skills/arch-discover-providers/subroutines/finalize/dilutor-fit.md` — same for preview/freeze/check commands.
- `.claude/skills/arch-discover-providers/subroutines/finalize/topic-facts.md` — same for preview/capture/freeze/check commands.
- `.claude/skills/arch-discover-providers/subroutines/discovery/about-titles.md` — drop "Run every command from the skill directory", rewrite both commands.
- `.claude/skills/arch-discover-providers/subroutines/discovery/topic-ownership.md` — same for the stock-freeze command.
- `.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md` — rewrite the probe-source and build invocations.
- `.claude/skills/arch-discover-providers/subroutines/discovery/search-providers.md` — checked: no script commands or skill-directory phrasing; unchanged.
- `.claude/skills/arch-discover-providers/schemas/*` — checked: JSON schemas, no docs; unchanged.
- `.claude/skills/AREA.md` — checked: names the skill and its artifacts, no run location or command claims; unchanged.
- `.claude/workspaces/seo/satellite-network/runbook.md` — checked: references the skill's subroutines by name only and its own commands already use repo-root form; unchanged.
- Script-internal USAGE strings — checked: they name the script basename with no working-directory instruction; not reader docs routing through the skill directory, unchanged.
- No agent doc outside the skill names these script invocations (`run-satellite-live-replay.ts` passes absolute paths programmatically and is unaffected by design).

## Environment / blockers

`akrogon status provider-path-resolve`: `env_names` carries `GOOGLE_OAUTH_REFRESH_TOKEN`, `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET` with no `Missing:` lines — the design names no credential and no proof touches the network or any paid surface; everything is local child-process spawns. `readiness.yaml` has empty `inputs`/`produces`/`grants`. No operator blockers.

## Implementation notes

(none yet)
