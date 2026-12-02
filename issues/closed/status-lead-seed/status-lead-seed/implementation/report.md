# Implementation report: status-lead-seed

## Outcome

All three done-criteria proven green on committed head `1af7c97c24` (base `db45017f0a`). Serial-solo run: one unit, implemented by A, no workers.

## Refreshes

- Opening refresh: prior base `c87d6f386f`, new base `db45017f0a`; prior head `f16b6f6048`, new head `20fdb8c974` (test commit replayed, no conflicts).
- Post-commit refresh: no movement, base unchanged.

## Changed files and reasons

| File | Change | Reason |
|---|---|---|
| `.claude/skills/dev-build-astro/kit/thank-you.astro` | deleted | brief item 1 / D1: the seed is a second, wrong copy of the lead rule holding the transport sniff |
| `.claude/skills/dev-build-astro/subroutines/analytics/ga4-direct.md` | line 247: "emitted by the thank-you page seed" → "emitted by `kit/status-lead.js`" | brief item 3 / D3 |
| `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md` | line 332: "(the thank-you lead seed)" → "(the `kit/status-lead.js` block)" | brief item 3 / D3 |
| `learnings/LESSONS.md` | removed the 2026-09-18 script-tag detection line | brief item 3 / D4, lesson rule Retire clause |
| `learnings/history/2026-09-18-script-tag-mode-detection-delayed-injection.md` | appended `Applied 2026-12-02 by kit/status-lead.js: the only sniffing copy (kit/thank-you.astro) is deleted and the emitter takes the transport as a stamped argument` | lesson rule Retire clause, same diff as the line removal |

Test files changed in the planning commit `20fdb8c974` (before any product code, `Test-Change` trailers carried): `open-event-items.test.ts` repoint, `thank-you-seed-removal.test.ts` new scan cases. No test was written or edited during implement.

## Scope guards verified

- `kit/status-lead.js` not edited: absent from the diff above.
- Committed recordings not edited: no path under `recordings/` in the diff.
- `kit/form-error.astro` untouched (design exclusion).
- No `src/pages/thank-you.astro` generated-page file, test or fixture touched (design exclusion); `generate-status-pages.mjs` untouched.

## Criterion proofs

### Criterion 1 — seed gone, `bun run test:open-event-items` passes reading `kit/status-lead.js`, deliberate break red

- Green proof: `akrogon run-check --name open-event-items-final -- bun run test:open-event-items` on `1af7c97c24` tree state — `check open-event-items-final: 0 implementation/check-open-event-items-final-*.log`, 8 pass 0 fail including `builder constants are sent by their container component`. Confirmed again inside `akrogon verify` on the committed head: `test:open-event-items | (pass) builder constants are sent by their container component` in `check-cheap-1796212530998-1138512.log`.
- Deliberate break (brief's first form: the `generate_lead` literal renamed in a scratch copy): copied `kit/status-lead.js` to scratch, renamed the literal in the copy, temporarily pointed the real test's `seedCode` at the scratch copy and ran the real suite — `check open-event-items-break: 1 implementation/check-open-event-items-break-1796212464236-1105488.log`: `(fail) builder constants are sent by their container component`, 7 pass 1 fail. The sed edit was reverted immediately (`git checkout`); the scratch copy never entered the commit. This proves the emission check fails when the emitter loses the literal — the seed deletion alone cannot fake-pass it.
- A secondary inverted-probe demonstration is kept at `check-generate-lead-break: 1 implementation/check-generate-lead-break-1796212455485-1095538.log`; superseded by the direct form above, kept for completeness.
- Wall time: seconds, both runs.

### Criterion 2 — no `kit/thank-you.astro` reference under `.claude/` outside recordings; no seed phrasing on the three surfaces

- Grep proof as the brief names it, run on the committed head worktree: `grep -rn "kit/thank-you.astro" .claude/ | grep -v recordings` → empty except `thank-you-seed-removal.test.ts` itself, the scanner file holding the scanned literal by construction (plan D5's documented self-exclusion; the test skips itself so the scan cannot trivially pass). Full output: no other hits, grep exit 1.
- Scan proof inside `akrogon verify` on the committed head: `(pass) kit/thank-you.astro is deleted and no .claude file references it outside recordings` and `(pass) analytics docs and the open-event-items test carry no seed phrasing for the deleted file` in `check-cheap-1796212530998-1138512.log`.
- Wall time: seconds (scan case 0.74s).

### Criterion 3 — lesson line removed, `Applied` appended to history

- Scan proof inside `akrogon verify` on the committed head: `(pass) the 2026-09-18 script-tag detection lesson is retired with an Applied line in its history` in `check-cheap-1796212530998-1138512.log`.
- Spot check: `grep -c "script-tag-mode-detection" learnings/LESSONS.md` → 0; history tail shows the `Applied 2026-12-02 by kit/status-lead.js: …` line.
- Wall time: seconds.

## Checks

- `akrogon verify` on committed head `1af7c97c24`: `verify leaf 1af7c97c241ae5738d88d2ca0ab5d2659d59aba1: green` — setup 0 (`check-setup-1796212506118-1138512.log`), cheap 0 (`check-cheap-1796212530998-1138512.log`, 595 passing assertions across the suite). No `merge_checks` run (land run owns them). No advisory configured.

## Known limitations / unverified

- The scan skips files over 2 MB (13 such files under `.claude/` at base, all binary or large fixtures); a reference hidden inside one would be missed. Accepted in plan D5 as a size guard; the grep proof in this report has no size limit and found nothing.
- The recordings exclusion means recordings content is invisible to the scan by design, matching the criterion's own exclusion.
- Nothing else unverified; no credentials involved.

## Implementation notes

No deviation from plan D1–D6. No locked decision touched. No proof-command correction needed.

## check.fix repair — 2026-12-02 (F1)

**Finding repaired:** A F1 / B F1 — the scan test file `thank-you-seed-removal.test.ts` violated criterion 2's named observable (the brief's verbatim grep found exactly this file, 6 hits) and the design's locked `No new test or fixture` line. Plan D5/D6 retracted in plan.md `## Implementation notes` 2026-12-02.

**Refresh:** prior reviewed base `db45017f0a`, prior reviewed head `1af7c97c24`; handed-off base `4582ea625b`, handed-off head `6c2384f51f` (rebase replayed both leaf commits cleanly, no conflicts; repair commit cherry-picked from worker).

**Commits:** before `83ae2e8843` (rebased implement head) → after `6c2384f51f` — one repair commit cherry-picked from worker `sls-fix1` (original `af9058094e`): deletes `thank-you-seed-removal.test.ts` (97 lines), carrying the `Test-Change:` trailer citing criterion 2 and design's "No new test or fixture". Delegated per the check.fix wave rule, one unit one worker.

**Criterion proofs on the repaired tree (the brief's direct checks, replacing the retracted scan proof):**

- Criterion 1: `akrogon run-check --name open-event-items-post-fix -- bun run test:open-event-items` — `check open-event-items-post-fix: 0 implementation/check-open-event-items-post-fix-1796213666391-1794208.log`, 8 pass 0 fail. The deliberate-break evidence from implement stands unchanged (the test file and emitter are untouched by the repair).
- Criterion 2: the brief's verbatim grep through run-check — `check criterion2-grep-verbatim: 0 implementation/check-criterion2-grep-verbatim-1796213657383-1793942.log`: `grep -rn "kit/thank-you.astro" .claude/ | grep -v recordings` prints nothing, `grep-exit=1`. No exception, no self-exclusion: zero hits in the whole tree. Phrase check on the three surfaces: `ga4-direct.md` 0, `gtm.md` 0, `open-event-items.test.ts` 0 matches for `thank-you seed` / `thank-you lead seed` / `thank-you page seed`. `kit/status-lead.js` header and recordings untouched.
- Criterion 3: `grep -c "script-tag-mode-detection" learnings/LESSONS.md` → 0; `grep -c "^Applied " learnings/history/2026-09-18-script-tag-mode-detection-delayed-injection.md` → 1, the line being `Applied 2026-12-02 by kit/status-lead.js: …`.

**Changed-tests run after the cherry-pick:** `akrogon run-check --name analytics-config-post-fix -- bun run test:analytics-config` — `check analytics-config-post-fix: 0`, 91 pass 0 fail across the 3 remaining files in that suite (previously 4 with the scan file).

**Checks:** `akrogon verify` on repaired committed head `6c2384f51f`: `verify leaf 6c2384f51f255a9f5f203dea6378994a95b927af: green` — cheap exit 0 (`check-cheap-1796213693773-1794535.log`). No merge_checks run.

**Regression-guard consequence, stated honestly:** deleting the scan file drops the permanent regression guard for criteria 2 and 3. The brief's own proof design (grep in the report, repointed green test, deliberate break) is fully satisfied without it; future regression protection for criterion 1 lives in the repointed `builder constants` test, which fails if the `generate_lead` emission leaves `kit/status-lead.js`. No guard exists against a doc re-introducing the seed phrases — accepted, because the alternative violates both the brief's observable and the design's no-new-test line.

**Worker return validation:** commit contained exactly the one file deletion (97 deletions, `git show --stat`), correct trailer verbatim, clean worktree. The worker's self-reported grep evidence matches the independent run-check above.
