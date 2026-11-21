# Plan: reject-literal-removal (slot A, plan.synthesis)

Base: 91515098cceea44d948b894e1f402e4bc33082c3 (`AKROGON_BASE`). Worktree: `/home/ivan/.akrogon/worktrees/framework/reject-literal-removal`.

## Read-first

- `docs/reference-index.md` — grounding index; Skills entry applies (`.claude/skills/dev-build-astro/`).
- `.claude/skills/dev-build-astro/scripts/verify-script-execution.js` — the gate; `hasDataConsentReject` at ~:197, its print at ~:438-440, the four requires at :9-13.
- `.claude/skills/dev-build-astro/test/consent-ad-signals.test.ts` — `runGate` already returns `stderr`; `CASES` table covers all 12 fixtures.
- `.claude/skills/dev-build-astro/test/consent-ad-signals/accept-pass/` — fixture wiring reject via `closest('[data-consent-reject]')`, config `ad_signals: true`.
- `.claude/skills/dev-build-astro/test/consent-ad-signals/adsoff-pass/` — installed banner, no reject marker, `ad_signals` absent.
- `.claude/skills/dev-build-astro/test/consent-ad-signals/reject-fail|reject-expand-fail` — the reject-side fixtures criterion 2 pins.
- `learnings/LESSONS.md` — 2026-11-18 reject-marker-scanner line at :271.
- `learnings/history/2026-11-18-nonblocking-wiring-advisory-vs-runtime.md` — gets the `Applied` trailer.
- `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md:250` — documents `HALT: CONSENT_LIFECYCLE_OPEN` for `verify-consent-lifecycle.js`, a kept, distinct producer; not touched (design exclusion).
- `.claude/skills/dev-build-emdash/test/simple-banner.test.ts` — the emdash gate run criterion 2 keeps green.

## Decisions

- **D1 — delete the pin, keep every runtime check.** Remove `hasDataConsentReject` (verify-script-execution.js:194-211) and the `consent.mode === 'simple_banner' && !hasDataConsentReject(htmlFiles)` block with its `console.error` (:437-441). `listHtmlFiles` stays: it still feeds the `SCRIPT_EXECUTION_NO_HTML` check and the entry-page resolution. `CONSENT_REJECT_EXPRESSION` and `SCRIPT_EXECUTION_CONSENT_REJECT_MISSING` stay.
- **D2 — remove exactly the four orphan requires.** Grep confirmed `parseHtml` (`node-html-parser`), `babelParser` (`@babel/parser`), `traverse` (`@babel/traverse`) and `isExecutableInlineScript` are each referenced only inside `hasDataConsentReject`. Delete all four `require` lines; `package.json` dependencies stay (sibling scripts use Babel — design "Open for the plan" resolved: confirmed unused-after-deletion for each, other consumers exist).
- **D3 — stderr assertions go in the existing suite, not a Case field.** Add two tests to `consent-ad-signals.test.ts` after the saved-banner test, each a plain `runGate(fixture)` asserting `exitCode === 0`, `report.verdict === 'pass'`, and `stderr` does not contain `lacks data-consent-reject marker`:
  - `accept-pass: no reject-marker advisory on stderr` → criterion 1
  - `adsoff-pass: no reject-marker advisory on stderr` → criterion 3
  No new fixture, no `Case` interface change: fail fixtures still assert tokens through the existing loop.
- **D4 — the `Applied` line cites the leaf's product commit SHA, appended by a second commit.** A commit cannot cite its own SHA, and precedent confirms the pattern: `Applied 2026-11-17 by 79465165dc` was written by the separate commit `ac00e94130` (`chore: retire stopped lessons`) citing the earlier stop commit. So: commit 1 carries the script deletion plus the LESSONS.md line removal; commit 2 appends `Applied <date> by <commit1-sha>: removed hasDataConsentReject and its CONSENT_LIFECYCLE_OPEN marker print from verify-script-execution.js`. Both land on the leaf branch — the same diff, and `git show --name-only` on the pair still proves same-diff togetherness. (Correction from the plan's original single-amended-commit sequence, which was impossible.)
- **D5 — criterion 4 and 5 proofs are direct observations, no new test machinery.** Grep the script for the removed tokens and `git show --name-only` for the same-diff requirement; `test:script-execution-gate` (self-test, `node … --self-test`) proves the script still loads and passes after the require removal.

## Interfaces needed

None new. `runGate` in `consent-ad-signals.test.ts` already exposes `{ exitCode, stderr, report }`; `stderr` is the assertion surface both new tests use.

## Waves

**U1 — one unit, serial-solo.** Owns `.claude/skills/dev-build-astro/scripts/verify-script-execution.js`, `.claude/skills/dev-build-astro/test/consent-ad-signals.test.ts`, `learnings/LESSONS.md`, `learnings/history/2026-11-18-nonblocking-wiring-advisory-vs-runtime.md`. One diff carries script + learnings per the lesson rule's same-diff clause; the run is serial-solo (one unit total, no workers per implement-issue's rule). Shared test resource: real `blepsis` on loopback through `mintBrowserRuntime` — local only, no outside call, no grant needed.

## Checklist (files and criteria)

- [ ] `verify-script-execution.js`: `hasDataConsentReject`, its call block and the four requires deleted; nothing else changed.
- [ ] `consent-ad-signals.test.ts`: the two D3 tests added.
- [ ] `learnings/LESSONS.md`: the 2026-11-18 reject-marker-scanner line (:271) deleted.
- [ ] `learnings/history/2026-11-18-nonblocking-wiring-advisory-vs-runtime.md`: `Applied <YYYY-MM-DD> by <sha>: …` appended per D4.
- [ ] No other doc: `post-build-gate.md` and `consent-lifecycle.md` do not name the marker line (design, grep 2026-11-21 rechecked — consent-lifecycle.md:250's `CONSENT_LIFECYCLE_OPEN` documents `verify-consent-lifecycle.js`, kept). No agent doc affected.

## Criterion proofs

Each row: behavior → real boundary, before/after, failure caught, command, size, rerun trigger. Condition checks (what must not happen between value creation and last use) are traced beside the criterion.

### Criterion 1 — accept-pass gate run passes, stderr holds no `lacks data-consent-reject marker`. Red on main.

- Observation: `runGate('accept-pass')` on the leaf — the real gate process over the real fixture, which wires reject through `closest('[data-consent-reject]')`. Before: exit 0 but stderr carries `CONSENT_LIFECYCLE_OPEN: … simple_banner lacks data-consent-reject marker` (readiness proof: the line prints on all twelve fixtures today). After: exit 0, verdict pass, stderr free of the marker string.
- Product failure it catches: the source-literal pin printing on a correct banner.
- Command: `bun run test:consent-ad-signals` (suite); planning red run scoped via `bun test --isolate ./.claude/skills/dev-build-astro/test/consent-ad-signals.test.ts -t "accept-pass: no reject-marker advisory"`. Test: `accept-pass: no reject-marker advisory on stderr`.
- Size: one gate run, seconds-to-a-minute (local browser). Rerun trigger: any edit to the script or the fixture.
- Condition check: the run must pass *and* stay silent — D1's deletion cannot reintroduce a print because no code path writes it; deliberate violation = the current pre-deletion state, shown red live at planning (recorded below).

### Criterion 2 — every *-fail fixture still fails under its named case; self-test and emdash run stay green.

- Observation: the 12-fixture CASES loop (existing tests: reject-fail→`reject_saved`, reject-expand-fail→`reject_scope_expand`, accept-fail→`accept`, accept-scope-fail→`accept_scope_change`, legacy-fail→`legacy_granted`, adsoff-fail→`accept`), plus the two deliberate-break tests and the saved-banner test. Plus `node verify-script-execution.js --self-test` (`test:script-execution-gate`) and the emdash run.
- Product failure it catches: the deletion breaking a real reject/restore gate or the script's own fixtures (e.g. a stale require crash at load).
- Commands: `bun run test:consent-ad-signals`; `bun run test:script-execution-gate`; `bun test --isolate ./.claude/skills/dev-build-emdash/test/simple-banner.test.ts`.
- Sizes: minutes (16+ local-browser gate runs); seconds; up to ~10 min (600s budget, real browser + build chain). Rerun triggers: script, fixtures, or gate-runner edits.
- Condition check (traced, no new case): `hasDataConsentReject`'s result feeds only `console.error` — verdict, exit code and report JSON never consume it (verify-script-execution.js:437-441, `finish()` ignores it), so its deletion cannot flip a case outcome; the removed requires are leaf-local and a missing one would crash at load, caught by the self-test. Existing CASES assertions stand as the per-condition cases.

### Criterion 3 — adsoff-pass still passes, no marker line.

- Same shape as criterion 1 on `adsoff-pass`: the installed banner with no reject marker. Before: exit 0 plus the marker line. After: exit 0, verdict pass, silent stderr.
- Test: `adsoff-pass: no reject-marker advisory on stderr`; command `bun run test:consent-ad-signals` (red at planning scoped with `-t "adsoff-pass: no reject-marker advisory"`).
- Size: one gate run. Rerun trigger: script or fixture edits. Condition check identical to criterion 1 — the print sat on every simple_banner local-dist run; adsoff-pass is the ads-off instance the consent-ad-signals design says may carry no marker.

### Criterion 4 — no Babel parse of inline scripts; no requires only the pin used.

- Observation: grep the post-leaf script — `grep -n "hasDataConsentReject\|babelParser\|@babel\|node-html-parser\|script-references\|isExecutableInlineScript" .claude/skills/dev-build-astro/scripts/verify-script-execution.js` returns no match; `test:script-execution-gate` green proves the file still parses and runs (a deleted-but-still-referenced require would throw at load).
- Product failure it catches: a half-deleted pin — orphan requires or a surviving Babel path.
- Size: seconds. Rerun trigger: any edit to the script.
- Condition check (traced): D2's grep output above records each require's only use; the self-test is the running case for "nothing else referenced them".

### Criterion 5 — LESSONS.md line gone, history ends `Applied …`, same diff.

- Observation: `grep -n "reject-marker scanner\|nonblocking-wiring-advisory" learnings/LESSONS.md` → no match; `tail -1 learnings/history/2026-11-18-nonblocking-wiring-advisory-vs-runtime.md` → `Applied <YYYY-MM-DD> by <sha>: <what stops it>`; `git show --name-only <product-commit>` lists the script, LESSONS.md and the history file together.
- Size: seconds. Rerun trigger: edits to either learnings file.
- Condition check: "same diff" is the only between-condition — D4's commit-amend sequence makes the two learnings edits and the script deletion one commit; the `git show` observation is its case.

## Test plan and commit order

1. Add the two D3 tests to `consent-ad-signals.test.ts`; run each red via `akrogon run-check` (outputs recorded below); commit on the leaf branch with a `Test-Change` trailer naming `consent-ad-signals.test.ts` and why the cases were added (criteria 1 and 3 stderr assertions — the advisory prints on main).
2. Product commit: D1+D2 script deletion, LESSONS.md line removal, history `Applied` append per D4 (one amended commit).
3. Full proofs per criterion table.

## Red-run records

- Criterion 1, `accept-pass: no reject-marker advisory on stderr`: `check c1-accept-pass-no-marker-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/consent-reject-pin/reject-literal-removal/implementation/check-c1-accept-pass-no-marker-red-1795262843641-3039500.log` — fails on `expect(run.stderr).not.toContain("lacks data-consent-reject marker")`; stderr shows `CONSENT_LIFECYCLE_OPEN: … simple_banner lacks data-consent-reject marker`.
- Criterion 3, `adsoff-pass: no reject-marker advisory on stderr`: `check c3-adsoff-pass-no-marker-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/consent-reject-pin/reject-literal-removal/implementation/check-c3-adsoff-pass-no-marker-red-1795262849749-3040726.log` — same assertion fails, same marker line on stderr.
- Test commit (pre-product): `a696a97d5a` with the `Test-Change` trailer. An earlier scoped run failed on `Cannot find package 'js-yaml'` before `bun install`; dependencies are now installed.

## Blockers / grants

No credentials named by the design; `akrogon status` shows no `Missing:` lines. No paid or live launches: every command is local (grep, node/bun tests, `blepsis` on loopback fixtures). `grants: []` — none required.

## Implementation notes

- 2026-11-21: D4 corrected in place — the planned "one amended commit" was unexecutable (a commit cannot cite its own SHA). Repo precedent (`ac00e94130` appending `Applied 2026-11-17 by 79465165dc`) is two commits: the stop diff, then the `Applied` append citing it. Criteria unchanged; criterion 5's "same diff" still holds across the leaf branch's diff.
- 2026-11-21: For F1, cite and inspect the surviving removal site by `file:line` in the `Applied` entry, as required by `brief.md:17` (criterion 5), so the citation survives a merge rebase.
