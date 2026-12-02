# Plan: status-lead-seed

## Read-first

- `brief.md`, `design.md` (this leaf)
- `.claude/skills/arch-create-analytics-config/test/open-event-items.test.ts` — the test to repoint
- `.claude/skills/dev-build-astro/kit/status-lead.js` — the shipped emitter; holds `gtag('event', 'generate_lead', lead)` and the never-sniff comment
- `.claude/skills/dev-build-astro/kit/thank-you.astro` — the seed to delete (holds the transport sniff)
- `.claude/skills/dev-build-astro/subroutines/analytics/ga4-direct.md` line 247 — `generate_lead` note
- `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md` line 332 — placement note naming the seed
- `learnings/LESSONS.md` line 75 and `learnings/history/2026-09-18-script-tag-mode-detection-delayed-injection.md` — the lesson to retire
- `package.json` — `test:open-event-items` (line 83), `test:analytics-config` (line 84), `framework:verify:cheap` (line 195)

## Decisions

- **D1** — Delete `.claude/skills/dev-build-astro/kit/thank-you.astro`. Locked verbatim in design (Q3 a). Verified on the live surface: the only file under `.claude/` referencing `kit/thank-you.astro` outside recordings is the test's `seedCode` read; `generate-status-pages.mjs` inlines `kit/status-lead.js` (`DEFAULT_STATUS_LEAD`, line 51) and never the seed; all other `thank-you` matches name the generated `src/pages/thank-you.astro`, a different file the exclusions keep.
- **D2** — Repoint `seedCode` in `open-event-items.test.ts` to `.claude/skills/dev-build-astro/kit/status-lead.js` and rewrite its comment to say ga4-direct documents `generate_lead` as emitted by `kit/status-lead.js`. The check body (`emits(seedCode, event)`) is untouched: `GA4_DIRECT_BUILDER_EVENTS` is `['page_view', 'generate_lead']`; `page_view` is covered by `ga4Doc`'s `gtag('config'`, and `status-lead.js` holds the exact `gtag('event', 'generate_lead'` literal at the same sites the seed served, so coverage is identical. This is the test change criterion 1 itself defines; because the emitter already carries the literal the repoint cannot be red, and criterion 1's required deliberate break is its demonstration (see criterion 1 below).
- **D3** — Reword `ga4-direct.md` line 247 to name `kit/status-lead.js` as the `generate_lead` emitter, and `gtm.md` line 332 to name the `kit/status-lead.js` block in place of the seed parenthetical, keeping each sentence's original meaning (emission fact; head-slot ordering fact).
- **D4** — Retire the 2026-09-18 lesson: remove LESSONS.md line 75 (`detecting the active analytics transport by probing for an injected script tag …`) and append `Applied 2026-12-02 by kit/status-lead.js: the only sniffing copy (kit/thank-you.astro) is deleted and the emitter takes the transport as a stamped argument` to `learnings/history/2026-09-18-script-tag-mode-detection-delayed-injection.md` in the same diff. Retirement is legitimate per the lesson rule: the sniffing mechanism existed in exactly one file (the seed), which is deleted, and the replacement emitter states transport is the stamped argument only — the mechanism is stopped on every reachable path. (`kit/form-error.astro` was checked: no such sniff; the design's exclusion stands.)
- **D5** — (RETRACTED — see Implementation notes 2026-12-02) Criterion-2/3 proofs get permanent scan cases in a new file `.claude/skills/arch-create-analytics-config/test/thank-you-seed-removal.test.ts`: it scans `.claude/` recursively (skipping `recordings` path segments and files over 2 MB), checks the three surfaces for the seed phrases, and checks LESSONS.md/history state. A separate file because scanning `open-event-items.test.ts` from inside that file would be circular — the scanner file holds the scanned literals. The file runs under `test:analytics-config` (which ignores only `open-event-items.test.ts`) inside the blocking `cheap` check. No machinery: plain `fs` reads inside a test, which standing-design explicitly excludes from machinery.
- **D6** — (RETRACTED — see Implementation notes 2026-12-02) No test is written for criterion 1 beyond the repoint itself: the criterion locks the repoint plus its passing run, proven by the test run, plus one deliberate break shown in the report. A permanent test that the test file reads `status-lead.js` is the scan case `open-event-items.test.ts` contains the literal `kit/status-lead.js` (one line in the new scan file), which keeps the repoint locked against drift.

No `Open for the plan:` questions exist in the design. No model-choice criteria; every proof is a file/string/script check with a literal source. No credentials are needed (`Missing:` lines of `akrogon status` do not block anything here: the OAuth names serve other checks in the cheap suite, already declared).

## Waves

Serial-solo: one unit, implemented by A with no workers.

- **U1 (wave 1, sole unit)** — owned paths: `.claude/skills/dev-build-astro/kit/thank-you.astro` (delete), `.claude/skills/dev-build-astro/subroutines/analytics/ga4-direct.md`, `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md`, `learnings/LESSONS.md`, `learnings/history/2026-09-18-script-tag-mode-detection-delayed-injection.md`. Shared test resource: none. Landed-first prerequisite: the test commit (repoint + scan cases) precedes product code on the branch per the lifecycle order; that is intra-run ordering, not a wave dependency.

## Doc impact

- Agent docs affected: `dev-build-astro/subroutines/analytics/ga4-direct.md` (one sentence), `dev-build-astro/subroutines/analytics/gtm.md` (one sentence). Human docs: none — `docs/` holds no reference to the seed (grep-verified at planning: zero matches for `kit/thank-you` outside `.claude/`).

## Criterion proofs

### Criterion 1 — seed gone; `bun run test:open-event-items` passes reading `kit/status-lead.js`; deliberate break shows failure

- Observation: the test process reads the real `open-event-items.ts` script outputs and the real emitter file; before implementation the seed exists and the test reads it, after implementation the seed is absent and the test passes against `status-lead.js`. Product failure caught: a builder constant (`generate_lead`) with no real emitter — the config script would keep treating it as sent while no site ever sends it.
- Proof command (exists at base, one direct invocation): `bun run test:open-event-items`, run through `akrogon run-check --name open-event-items -- bun run test:open-event-items`.
- Deliberate break (implementation-time, recorded in report): copy `kit/status-lead.js` to a scratch path, rename the `generate_lead` literal inside the copy, point a scratch copy of the test's `emits(seedCode, 'generate_lead')` probe at it (or point `seedCode` at an empty file per the brief) and show the expectation red; restore nothing — the scratch never enters the commit. The brief's break alternatives are explicitly unlocked means, so either form satisfies it.
- Conditions traced: none beyond the locked result — no freshness/retry/refusal windows exist; the value (`generate_lead` literal) is static source text read once per run.
- Size: seconds. Rerun trigger: any change to `open-event-items.test.ts`, `open-event-items.ts`, `kit/status-lead.js`, or the analytics docs; free, runs in `cheap` at merge.

### Criterion 2 — no `kit/thank-you.astro` reference under `.claude/` outside recordings; the three surfaces carry no seed phrasing for the deleted file

- Observation: recursive scan of `.claude/` (the real boundary — the same tree the brief's grep names) before: `open-event-items.test.ts:163` matches and the seed exists; after: zero matches, zero phrase matches. Product failure caught: a doc or test re-citing the deleted seed as truth, re-establishing the wrong second copy of the lead rule.
- Proof command: `bun test --isolate ./.claude/skills/arch-create-analytics-config/test/thank-you-seed-removal.test.ts` — plus the report-side literal proof the brief names: `grep -rn "kit/thank-you.astro" .claude/ | grep -v recordings` printed empty in the implementation report.
- New scan cases, each shown red at planning with output recorded below:
  - C2a `kit/thank-you.astro` absent from disk and unreferenced: the scan reads every `.claude/` text file (skips `recordings` segments, >2 MB files, and itself for the reference string only by construction of being the sole legitimate holder — see D5 circularity note) and asserts zero hits plus `fs.existsSync` false on the seed path.
  - C2b surfaces clean: `ga4-direct.md`, `gtm.md`, `open-event-items.test.ts` contain none of `thank-you seed`, `thank-you lead seed`, `thank-you page seed`, and `open-event-items.test.ts` contains `kit/status-lead.js` (D6).
- Red-at-planning output: recorded below after the run.
- Conditions traced: the exclusion conditions the criterion states — `kit/status-lead.js`'s header comment and committed recordings are not edited. These are implementation-scope guards, not runtime behavior: verified in review by reading the leaf diff (`git diff` paths), recorded here as a traced reason — no test case can observe an edit that never happens, and the scan's recordings exclusion means recordings content is invisible to it by design. Traced, no case.
- Size: seconds. Rerun trigger: any change under `.claude/` outside recordings; free, permanent regression guard in `cheap`.

### Criterion 3 — lesson line removed, `Applied` appended to its history file

- Observation: `learnings/LESSONS.md` and `learnings/history/2026-09-18-script-tag-mode-detection-delayed-injection.md` before: line present, no `Applied`; after: line absent, `Applied` trailer present. Product failure caught: a stopped lesson staying listed as active, diluting the lesson list, or a living one removed silently.
- Proof command: same scan file as criterion 2.
- New scan cases, shown red at planning:
  - C3a LESSONS.md contains no `2026-09-18` line whose text mentions `script-tag-mode-detection` (matches the exact history slug the line cites, immune to the ten other legitimate 2026-09-18 lines).
  - C3b the history file holds a line matching `/^Applied \d{4}-\d{2}-\d{2} by .+/m` — a shape check: the lesson rule locks the format, and the implementation date is not known to a test run, so no exact date is asserted (the skill's time-invariance rule; the lesson rule requires only that `Applied <date>` be appended).
- Red-at-planning output: recorded below after the run.
- Conditions traced: the retirement precondition — mechanism stopped on every reachable path — is verified once at planning (grep for the sniff pattern repo-wide, below) and again observable through C2a's permanent scan: any reintroduced `kit/thank-you.astro` reference fails C2a. The sniff pattern itself (`script[src*="googletagmanager.com/gtm.js"]`) is not scan-guarded: it is a legitimate pattern for other purposes (the GTM loader script tag exists in real pages); the lesson's harm was branching transport on it, which only the deleted seed did. Traced, no extra case.
- Size: seconds. Rerun trigger: any change to `learnings/`; free, in `cheap` via the same file.

## Red-at-planning records

Run: `akrogon run-check --name thank-you-seed-removal-red -- bun test --isolate ./.claude/skills/arch-create-analytics-config/test/thank-you-seed-removal.test.ts`
Kept log: `check thank-you-seed-removal-red: 1 implementation/check-thank-you-seed-removal-red-1796212323574-978477.log` — 0 pass, 3 fail. Red output per case:

- C2a red: `error: kit/thank-you.astro must be deleted / Expected: false / Received: true` at thank-you-seed-removal.test.ts:53 — the seed still exists at base. The unreferenced scan behind it is validated by construction: its loop is the same `collectClaudeFiles` walk the grep in D1 ran manually, which found exactly one hit (`open-event-items.test.ts:163`) at base; after the repoint commit the only remaining hit is this scan file itself, excluded as the literal-holder.
- C2b red: `error: .claude/skills/dev-build-astro/subroutines/analytics/ga4-direct.md must not say "thank-you page seed" for the deleted file / Expected: false / Received: true` at line 76 — ga4-direct.md:247 carries the phrase at base.
- C3a red: `error: LESSONS.md must not list the retired script-tag detection lesson`, Received quoting the full line 75 text (`detecting the active analytics transport by probing for an injected script tag …`) at line 88 — the lesson line is present at base.
- C3b red: not reached in the same run because C3a's earlier expect aborts the test first; the history file holds no `Applied` line at base (grep-verified at planning), so the case is red for its own reason once reached. Both assertions sit in one test because they prove one criterion state.

Repoint green run (criterion 1's pass shape, confirmed at planning since the emitter already carries the literal): `akrogon run-check --name open-event-items-repoint -- bun run test:open-event-items` — kept log `check open-event-items-repoint: 0 implementation/check-open-event-items-repoint-1796212330138-986407.log`, 8 pass 0 fail including `builder constants are sent by their container component`.

## Verification at planning

- Repo-wide sniff check (`grep -rn 'script\[src\*=' .claude/skills/dev-build-astro/kit/`): only `thank-you.astro` matches; `status-lead.js` does not — supports D4's every-path claim. Evidence: run at planning, output below.
- `.claude/` references to `kit/thank-you.astro` outside recordings at base: exactly one — `open-event-items.test.ts:163` (grep output recorded above in D1 verification).

## Implementation notes

- 2026-12-02 (check.fix, handed by B): D5 and D6 are retracted. The scan test file `thank-you-seed-removal.test.ts` violates the design's locked `No new test or fixture` line (design § standing-design interpretation) and criterion 2's named observable — the brief's grep for `kit/thank-you.astro` finds the scanner file itself (6 hits), so the observable `no file under .claude/ names kit/thank-you.astro` never holds while it exists. Plan D5's self-exception has no basis in the brief. Criteria 2 and 3 are proven instead by the direct evidence the brief names: the empty verbatim grep recorded in the implementation report, the repointed green emitter test, the deliberate break, and the LESSONS.md/history diff itself, read in review. Executable check for the corrected rule: `grep -rn "kit/thank-you.astro" .claude/ | grep -v recordings` run verbatim must print nothing (exit 1) — run in this pass and recorded in report.md.
