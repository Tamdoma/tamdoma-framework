# Seed research and angle: lean-tests regrowth (slot C)

## Research

New August–December 2026 primary sources only (plus primary reads updating A's secondhand S3, S5, and abstract-only S6 in `slots/research-regrowth.md`). No repetition of S1–S7 or `practitioners-B.md` P1–P8.

### 1. `cdowin/agentic-sdlc` PR #231 (2026-10-10) and commit `9987cfdd` (2026-10-28) — primary read of A's S5
- **Who:** `cdowin/agentic-sdlc`, an open-source multi-agent SDLC harness (specs, builder waves, lander, CI budget checks) inspected directly via GitHub API (`pulls/231`, `AGENTS-AND-MODELS.md`, commit history).
- **Shipped in PR #231 (merged 2026-10-10, `+264/-60`, 22 files):**
  - Split new spec tests into **`scaffold`** (default for created files) versus **`keep`** (must meet a 3-point keep rule: catches a silent wrong value or broken caller use case, unique claim, fails when code breaks). At merge (`wave.js`), the lander **deletes all `scaffold` files added since base in one commit** and reruns the gate without them.
  - Dropped *"Every fix ships with a test"*: *"A fix amends an existing test or a table row. It adds a new test only when no test can host the case."*
  - Added an **import check**: *"Would the test still pass if every function it imports returned undefined (null, nil, empty)? Then it observes no behaviour."*
  - Lowered per-PR ratio warning from `1.5` to `0.5`, and added a blocking suite cap (`suite_max`, `suite_ratio` in `checks/checks.sh`).
- **Correction from 18 days later (`9987cfdd`, 2026-10-28, `Refs #342: test-line growth is a reported signal, never a stop`):** Rolled back the blocking line cap in `AGENTS-AND-MODELS.md`: *"A line count never stops work. Test lines are data; the `test-budget` CI check measures them. Crossing a warning level files 1 finding (`kind:tests`, `sev:minor`) for a later cut-down. No brief tells a builder to keep net test lines at 0, and no builder cuts a test or an assert to fit a count."*
- **Where it flips:** Auto-deleting `scaffold` tests works only when a strong kept E2E suite covers core flows; otherwise deleting a scaffold drops the only guard.

### 2. OpenClaw (`openclaw/openclaw`) primary commits and PRs (2026-08-10 to 2026-12-03) — primary read of A's S3
- **Who:** Peter Steinberger (`@steipete`) and OpenClaw maintainers (Ayaan Zaidi, hannesrudolph, RoboClaw) running a large agent-maintained TypeScript repo. Inspected directly via GitHub API (`commits`, PRs `#155040`, `#156316`, `#168083`, `#205870`, `#211155`).
- **Primary numbers and quotes:**
  - **Write-time gate (`a8714eea`, 2026-08-10, Steinberger):** Turned `test-audit` into an authoring gate checked whenever tests are added or edited, not only during sweeps.
  - **Subsystem pruning (`#155040` & `#156316`, 2026-09-23):** Telegram cleanup `#155040` removed **64,067 lines** (`+15,424/-64,067`, 280 files) and **exposed two live delivery bugs** masked by redundant mocks. PR `#156316` moved the junk-pattern list into the authoring gate.
  - **Integration/E2E over unit mocks for LLM code (`#168083`, 2026-10-10):** Documents **five real compaction bugs** that passing unit tests mirroring the code missed (wrong tool set causing 0 cached tokens, paid result discarded after local check, fallback logged only at DEBUG, unpersisted replay marker looping, default hitting unsupported auth modes). Directly backs K5.
  - **Separating bug reproduction from CI regression tests (`#205870` & `#211155`, 2026-12-03):** *"Contributors reproduce the failure at its real entry point, then keep the cheapest regression that fails on that same defect. If the defect is in the caller, the test exercises the caller."* Cites `#205573`, where a narrow helper test stayed green while its RPC caller broke.
  - **Steinberger's Sep 2026 X quote (via `aicodingweekly.news`; X thread behind login wall):** *"Modern models just love writing tests for every tiny change, even if they aren't useful."* Vague "clean up tests" prompts stop too early; scoped subsystem campaigns work.
- **Where it flips:** Separating throwaway repros from kept CI regressions requires testing through the real caller so slimming never leaves only a detached helper test.

### 3. DorkOS (`dork-labs/dorkos`) test-ratio experiment and reversal (2026-11-23 to 2026-12-01)
- **Who:** DorkOS, an open-source multi-agent control plane (1.60M source lines, 1.68M non-blank test lines; `apps/server` 1.31:1, `apps/space` 4.56:1). Inspected directly via GitHub API (`ci/ledger/261123-220533-test-ratio-ceiling.md`, `261201-003214-test-ratio-deletions-pass.md`, `261201-034525-test-ratio-report-only.md`, `.agents/skills/pruning-tests/SKILL.md`).
- **Numbers and quotes:**
  - Nov 23: *"Agents write tests faster than anyone reads them, and nothing pushed the other way."* Shipped a blocking `1.2x` per-package test-ratio gate.
  - Dec 1 (8 days later): The gate ejected PRs `#4734` and `#4735`, blocked `#4789`, punished source deletions (deleting source raised the ratio), and broke `main` (`f10bbbf665`: 930,063 test / 774,857 source = 1.2003) when two green PRs combined.
  - Reversal: *"Going past the test budget is a report, not a failing check; the weekly prune lowers it."* `over` prints `::warning::`; hard fails remain only for tampering (`raised`/`dropped` budgets), paired with a weekly `pruning-tests` skill.
- **Where it flips:** Report-only telemetry works only if a recurring prune or review gate acts on the warning.

### 4. Empirical papers in the window (Oct–Dec 2026)
- **Milanese et al. (`arXiv:2610.35297`, 2026-10-26; expands A's S6):** 114,134 PRs across 391 Java repos. Within a repo, agent PRs modify tests **1.65x** more often, add **1.50–1.58x** more, modify **0.70–0.76x**, delete **0.51–0.77x** — yet across 95 buildable repos produce **no gain in production coverage** (test-only agent PRs cover *less* of the code they exercise).
- **Cuadron & Gupta (`arXiv:2611.02207`, Nov 2026 — *BOBA*):** 280 chains of 20 requests across 140 OSS repos. Agents pass **~95%** of isolated requests, dropping to **51%** across 20-step chains as unverified cross-step assumptions compound. Directly supports **K5**: small E2E chains catch multi-step failures unit tests miss.
- **Chen, Mo, He (`arXiv:2612.02421`, 2026-12-01 — *Green CI, Swallowed Errors*):** Across 7 coding agents, plain CI accepted **85.8%** (strict linters **50.0%**) of fixes clearing warnings while silently keeping the bug; an executable boundary contract witness cut error-swallowing from **12.6–54.8%** to **0.0–6.0%**. Flips careless pruning: kept E2E and protection tests must remain real boundary witnesses.
- *(Out of window, noted only: Ebrahimi et al., `arXiv:2607.28887`, 2026-07-30 — 29.0% of passing SWE-bench patches wrap dead code in guards instead of deleting it.)*

### Searches that found nothing stronger
- `"Same branch is not a new test" author OR blog OR github 2026` — traced only to a `daily.dev` summary, no named author.
- `"steipete" OR "Peter Steinberger" "400k" OR "400,000" tests September 2026 quote` — X thread behind login wall; corroborated via OpenClaw GitHub PRs and `aicodingweekly.news`.

---

## Seed angle

### 1. Where the rule lives so it is core akrogon

Akrogon holds one central proof doctrine in `/home/ivan/Work/infra/akrogon/skills/chart-issues/assets/standing-design.md`, echoed by four seat files (`skills/plan-issue/SKILL.md`, `skills/implement-issue/SKILL.md`, `skills/implement-issue/brief-template.md`, `skills/check-issue/SKILL.md`), gated in code by `src/phase.ts` + `src/test-files.ts`, and measured in `src/verify.ts`, `src/flaky.ts`, and `src/timing-report.ts`.

Make "no test stacking, small focused headless E2E first" core akrogon in three moves:
1. **Put the proof rule once in `standing-design.md`** (recorded run first; extend a small focused headless E2E test second; new permanent test file only for an uncovered objective contract or protection guard; separate throwaway bug repros from kept CI tests per OpenClaw `#205870` and `cdowin` PR #231) and have `plan-issue`, `implement-issue`, `brief-template.md`, and `check-issue` point to it instead of duplicating conflicting text.
2. **Make `src/phase.ts` symmetric:** added test files (`A`) require a `Test-Change:` gap citation just like `M`/`D`/`T`, while approved cut-ledger deletions accept a class glob.
3. **Keep telemetry (`K3`, `K4`) report-only — no blocking line/file-count cap.** Both `cdowin` (`9987cfdd`) and `dorkos` (`261201-034525`) proved blocking count/ratio caps eject clean PRs and punish source deletion.

### 2. Current akrogon lines causing stacking (verbatim)

- **`skills/chart-issues/assets/standing-design.md` (`### Standing design lines`):**
  - *"Prefer the smallest test at the real boundary (CLI, HTTP, browser, DB): unit or property tests only where logic matters and they catch bugs more cheaply, end to end only where smaller tests miss browser, runtime or wiring bugs."* (Repeated in `implement-issue/SKILL.md` `## implement` and `check-issue/SKILL.md` `## check.review`.)
  - *"End to end evidence with an artifact is required only when browser or runtime behavior or cross-component wiring cannot be shown by a smaller check or when a criterion asks for it."* (Also in `implement-issue/brief-template.md` `## 8`.)
  - *"keep every test that guards a real past regression"*
- **`skills/plan-issue/SKILL.md` (`## plan.synthesis`):**
  - *"With `plan.md` written, A writes a test for each done-criterion no existing test or `checks` command already proves, from the brief and plan only, at the smallest real boundary... The tests are committed on the leaf branch before any product code"*
  - *"Each condition a decision can reachably break gets a case that fails on that violation... an existing test that proves only the criterion's main result does not stand in for them."*
- **`skills/check-issue/SKILL.md` (`## check.review` and `## check.repair`):**
  - *"A new test needs no cited source, and a change or deletion without a real cited source is a defect."*
  - *"For a proven bug the fixing seat commits one reproduction test shown red on the head before the fix"* (Mirrored in `implement-issue/SKILL.md` `## implement`: *"A's one reproduction test for a proven product bug"*.)
  - *"B never deletes a case, skips or filters a test"*
  - *"wording coupling that does not fail today... extra cases and coverage gaps are Nits"*
- **`src/phase.ts` (`requireTestChangeCitations`):**
  - `.filter(([status]) => status === 'M' || status === 'D' || status === 'T')` — skips `'A'`, so planning-time additions need no citation, while bulk cuts require one exact path per line.
- **`src/verify.ts` (`durationsFor`, `decideSlow`) & `src/flaky.ts` (`flakyCommand`):**
  - `durationsFor` keeps only `keep.slice(0, 20)` test titles (no per-script wall time, no test-file count); `decideSlow` auto-accepts 14-day slowdowns; `flakyCommand` has no `--since` flag and files no seed on rerun rescues.

### 3. Seed count and order: **2 seeds**

Merge **K1 + K5 + K2 into Seed 1** (one unified proof doctrine + symmetric `src/phase.ts` gate — splitting them across three seeds invites contradictory edits to the same skill files). Merge **K3 + K4 into Seed 2** (CLI telemetry and flake surfacing in `src/verify.ts`, `src/flaky.ts`, `src/timing-report.ts`). File **Seed 1 first** to stop stacking before charts 4–13 run; file **Seed 2 second**.

### 4. Draft seeds (`seed-issue` `## Report` format — drafts only, NOT filed)

#### Seed 1: Core proof doctrine and symmetric test-change gate (K1 + K5 + K2)

```markdown
Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Operator decision (Ivan Juras, 2026-12-04)

- Make preventing test stacking a core part of akrogon, not a side rule.
- Make small focused headless end-to-end tests (recorded model answers, fake services, fast runs) akrogon's default proof over unit tests, especially for non-deterministic agentic work; keep unit tests only for objective checks.
- Implement K1 (prove a done-criterion by a recorded run first, extending a kept test second, and adding a test file only for an objective check no kept test covers) and K2 (symmetric citation: an added test file names the gap it fills; a deletion listed in an approved cut ledger needs no more source; `Test-Change` accepts a class glob).

## Observation

Between 2026-11-04 and 2026-12-04, Tamdoma/tamdoma-framework added 215 test files and deleted 11, reaching 985 test files (402,558 LOC), a 447 s median merge verify, and 48.5% first-run merge red rate. Akrogon's lifecycle skills commit new permanent unit tests per done-criterion and per bug fix, make adding tests free while requiring per-file citations to delete, and push seats away from end-to-end tests toward narrow unit tests.

## Location

- `skills/chart-issues/assets/standing-design.md` (`### Standing design lines`)
- `skills/plan-issue/SKILL.md` (`## plan.synthesis`)
- `skills/implement-issue/SKILL.md` (`## implement`) and `skills/implement-issue/brief-template.md` (`## 2`, `## 8`)
- `skills/check-issue/SKILL.md` (`## check.review`, `## check.repair`)
- `src/phase.ts` (`requireTestChangeCitations`, `requireFrozenCitations`) and `src/test-files.ts`

## Reproduction

Run any multi-leaf chart: `plan.synthesis` commits new test files per criterion before code; `check.repair` commits a permanent reproduction test per Fix; `check.review` treats extra cases and wording coupling as Nits and requires no source for new tests; `requireTestChangeCitations` ignores `A` paths and rejects glob citations for approved bulk cuts.

## Expected behavior

One core proof rule in `standing-design.md` (referenced by `plan-issue`, `implement-issue`, `brief-template.md`, and `check-issue`) defaults to recorded runs and extending small focused headless end-to-end tests, reserves unit tests for uncovered objective checks, separates bug reproduction from kept CI tests, requires `Test-Change:` gap citations on added test files as well as edits/deletions, and accepts approved cut-ledger globs for bulk deletions.

## Urgency

High. Ten more `lean-*` charts follow `lean-tests`; without this change, upcoming leaves will immediately restack permanent tests. No repo-only workaround exists because akrogon's skills and `src/phase.ts` enforce stacking.

## Suspected cause

Supported hypothesis: aligned rules in `standing-design.md`, `plan-issue`, `implement-issue`, `check-issue`, and `src/phase.ts` form a one-way ratchet (mandatory permanent tests per criterion/fix + unit-first preference + free additions vs high-friction per-file deletions).
Whose view: both (operator decision + agent inspection).
Files read: `/home/ivan/Work/infra/akrogon/skills/chart-issues/assets/standing-design.md`, `skills/plan-issue/SKILL.md`, `skills/implement-issue/SKILL.md`, `skills/implement-issue/brief-template.md`, `skills/check-issue/SKILL.md`, `src/phase.ts`, `src/test-files.ts`, and `Tamdoma/tamdoma-framework` git history (`2026-11-04..2026-12-04`).
Not inspected or would disprove: other akrogon consumer repos were not measured; a repo where agents delete tests as fast as they add them would narrow the scope.
Related reports: not searched yet (run `seed-issue` lookups on Tamdoma/akrogon at filing time).
```

#### Seed 2: Suite-health telemetry and flake surfacing (K3 + K4)

```markdown
Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Operator decision (Ivan Juras, 2026-12-04)

- Implement K3 (record per-script wall time and test-file count on verify rows, shown in `akrogon timing`) and K4 (a rerun rescue files a seed for the named test, and add `akrogon flaky --since`).

## Observation

`issues/verify-runs.jsonl` saves only the 20 slowest individual test titles per run (`durationsFor` in `src/verify.ts`), omitting per-script wall times and test-file counts; `akrogon timing` cannot surface suite growth or slow scripts. `akrogon flaky` scans all history with no date filter (stale October/November entries such as `(log gone)` 35 and `test:variant-parity` 7 obscure active flakes), and 52 merge runs between 2026-11-23 and 2026-12-03 were rescued by rerun without filing a seed.

## Location

- `src/verify.ts` (`commandRowSchema`, `durationsFor`, `commandRow`)
- `src/flaky.ts` (`flakyLines`, `flakyCommand`)
- `src/timing-report.ts` and `src/akrogon.ts` (`timing` and `flaky` CLI dispatch)

## Reproduction

Run `akrogon flaky` on `Tamdoma/tamdoma-framework` (260 lines led by pre-2026-11-13 fixed tests) and inspect `issues/verify-runs.jsonl` (52 rerun-rescued merge runs since 2026-11-23 with no filed seeds, no per-script wall times, and no test-file count).

## Expected behavior

Completed verify rows record per-script wall time and test-file count (plus test LOC as report-only data, never a blocking cap) shown in `akrogon timing`; `akrogon flaky --since <date>` filters stale history; a rerun rescue files (or deduplicates against an open) seed for the rescued test name.

## Urgency

Medium. Without per-script timings, size visibility, and active flake filtering, regrowth and recurring flakes stay hidden until merge verify degrades again. Workaround: ad-hoc scripts over `issues/verify-runs.jsonl`.

## Suspected cause

Supported hypothesis: `durationsFor` caps output at 20 titles without script/suite totals, `flakyCommand` takes no date window, and `commandRow` records `rerun` rescues without triggering seed filing.
Whose view: both (operator decision + agent inspection).
Files read: `/home/ivan/Work/infra/akrogon/src/verify.ts`, `src/flaky.ts`, `src/timing-report.ts`, `src/akrogon.ts`, and `Tamdoma/tamdoma-framework` `issues/verify-runs.jsonl`.
Not inspected or would disprove: full `src/timing-report.ts` formatting and `src/land.ts` post-verify hooks were not read in full.
Related reports: not searched yet (run `seed-issue` lookups on Tamdoma/akrogon at filing time; note `Tamdoma/akrogon#185` and `#186`).
```

### 5. What each seed could break or invite later

- **Seed 1 risks:**
  - *Assertion cramming:* Agents stuff unrelated checks into one kept E2E spine to avoid adding a file. Mitigation: keep each spine tied to one user flow; review rejects unrelated assertions.
  - *Cutting the only contract witness:* Skipping or deleting a guard no E2E spine hits (Chen et al. `arXiv:2612.02421`: 85.8% swallowed errors; OpenClaw `#205573`: helper passes while caller breaks). Mitigation: require a deliberate-break proof at the real boundary and a named survivor in any cut ledger.
  - *Glob abuse:* Routine leaves citing `Test-Change: **/*.test.ts cleanup`. Mitigation: allow globs only when referencing an approved cut-ledger file present on disk.
  - *Uncheckable prose rules:* Agents ignore vague advice (Steinberger). Mitigation: require concrete authoring answers (OpenClaw's 4 questions + `cdowin`'s import check).
- **Seed 2 risks:**
  - *Flake seed spam:* One host load spike rescues 10 tests and opens 10 duplicate seeds. Mitigation: dedupe against open seeds by test title (`seed-issue` lookup) or require >=2 rescues before filing.
  - *Gaming file count:* Merging 20 files into one 15,000-line file (like `deploy-core.test.ts`). Mitigation: report test-file count, test LOC, and per-script wall time side by side as report-only data — never a hard cap (`cdowin` `9987cfdd`, `dorkos` `261201-034525`).

### 6. Objective checks (4a deterministic code) versus reviewing-seat judgment

| Objective check (deterministic code in `akrogon/src/`) | Judgment call (reviewing seat in `plan-issue` / `check-issue`) |
|---|---|
| `src/phase.ts`: require `Test-Change:` on **added** (`A`) test files as well as `M`/`D`/`T` (yes/no trailer presence). | Whether a new test file's cited gap is real or already covered by a kept E2E spine. |
| `src/phase.ts`: accept a `Test-Change:` glob **only** when it cites an existing approved cut-ledger path (exists/doesn't exist + glob match). | Whether a bug fix belongs in a kept E2E spine or only needs a recorded fail-first `run-check` repro. |
| `src/verify.ts` + `src/timing-report.ts`: record and print per-script wall time, test-file count, and test LOC (report-only, no cap). | Whether a test is junk (wording pin, source grep, mock-testing-mock, passes when imports return undefined) vs a real contract witness. |
| `src/flaky.ts`: `--since <ISO>` filter and rerun-rescue detection + deduped seed trigger. | Whether an approved cut ledger's named survivor catches the removed bug, and whether a spine is getting crammed. |
