# Sub-brief 8: unit `gates-spine` — verdict pass on gates tests, spine, e2e + runner aggregation proof

## 1. Goal

Three tasks, one unit: (a) judge every assertion/scenario in your owned files per the locked verdict question (design fork 1a); (b) audit `run-gates.ts`, `spine.ts`, `verify-first-boot.ts` for first-failure-stops and add the criterion-3 two-failure proof (plan D5–D6); (c) give `e2e.spec.ts` a verdict (D7). Record the verdict table.

## 2. Acceptance criteria

1. Every `test(...)`/`it(...)` and assertion in `test/gates/{dist-dir,run-gates,script-execution-base-url,sitemap-emdash}.test.ts`, `test/spine.test.ts` carries one verdict: `keep | merge | replace | advisory | delete | open` — "if a real guarantee broke, would this check catch it?"
2. `e2e.spec.ts` gets a scenario-level verdict. Default keep: it proves the real conversion chain. Do NOT convert it to bun test (Playwright cannot register under Bun — the `underBun` skip is intentional).
3. Runner audit (plan D5): `run-gates.ts` prints every gate verdict then one summary (already aggregates); `verify-first-boot.ts` collects `findings` across checks 1–6; `spine.ts` is stage-ordered so stop-at-first-failed-stage is a dependency, not masking. If your audit finds any owned runner that reports only the first of two independent failures, fix it to report both and exit non-zero.
4. Criterion-3 proof (plan D6): add one case to `test/gates/run-gates.test.ts` — copy `fixtures/crawl-pass`, break two independent gates (delete `dist-emdash/404.html` and corrupt `sitemap.xml` or `robots.txt`), assert exit 1 AND stdout contains both `default-404: FAIL` and `sitemap-emdash: FAIL` (exact gate ids may differ — read `verification-gates.json` first; assert the two ids you actually broke). Reuse the existing `scratchCopy`/`runGates` helpers.
5. For every removed/replaced/advisory check: a kept or added test fails on a seeded source mutation and passes without it. Paste seeded break + red/green output. The D6 case itself needs no seeded break (it proves runner behavior).
6. Every changed file passes `bun test ./<file>`; `bun test ./.claude/skills/dev-build-emdash/test/gates/` exits 0.
7. `open` rows keep running unchanged and name the missing evidence.
8. No expected answer derived from the code under test.
9. `spine.test.ts` verdicts: its two cases take minutes (600 s timeout); if judged keep, leave unchanged; if any scenario is judged replace/advisory, name the replacement proof first.
10. `bun run test:e2e:emdash-conversion` — do not run it in this unit (Playwright run belongs to assembly); judge the spec by reading it and record verdict `open` only if you can show it cannot run in this checkout.

## 3. Read-first

- `.claude/skills/dev-build-emdash/test/gates/{dist-dir,run-gates,script-execution-base-url,sitemap-emdash}.test.ts`, `test/spine.test.ts`, `test/e2e.spec.ts` — your files.
- `.claude/skills/dev-build-emdash/test/gates/fixtures/` — your fixtures.
- `.claude/skills/dev-build-emdash/scripts/{run-gates,spine,verify-first-boot,verify-go-live,verify-emdash-compare,gate-script-execution}.ts`, `verification-gates.json` — code under test; `verification-gates.json` names the real gate ids.
- `.claude/skills/dev-build-emdash/test/recordings/` (read-only — spine replays them).
- `test/helpers/index.ts` — `copyFixture` (read-only).
- One existing pattern to copy: `run-gates.test.ts` (scratchCopy + spawnSync pattern you extend for the two-failure case).
- `ponytail.md` in `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: `test/gates/**`, `test/spine.test.ts`, `test/e2e.spec.ts`. May edit `scripts/{run-gates,spine,verify-first-boot}.ts` only if the audit finds first-failure masking (expected: none). `recordings/`, `helpers/`, `verification-gates.json` read-only unless a gate fixture verdict requires a change — record it for assembly instead.

Report: verdict table `| file | check | verdict | evidence | proof |`, mapping table for non-keep rows, and one line answering "which runners were audited and what did the audit find".

## 5. Do-not, reasons and exceptions

- Do not edit files outside your owned list — parallel units own the rest of `test/`.
- Do not touch `package.json`, `helpers/`, `recordings/`, `verification-gates.json`.
- Do not delete a check without replacement proven green first — locked design 3a.
- Do not weaken assertions to pass a seeded break.
- Do not run `spine.test.ts` or `e2e.spec.ts` casually: spine cases take minutes and spawn local servers; run the gates tests and, if you changed spine, one targeted `bun test ./.claude/skills/dev-build-emdash/test/spine.test.ts` only.
- Do not write verdicts into code comments.
- Return a mismatch with evidence instead of changing scope; exception: a revised brief from A.

Restated: stay inside owned paths, no shared-resource edits, replace-before-remove, budget the slow tests, mismatch over scope drift.

## 6. Ordered steps

1. Read `verification-gates.json`, `run-gates.ts`, the four gates test files, `spine.ts` header + `SPINE_STAGES`, `spine.test.ts`, `e2e.spec.ts` header, `verify-first-boot.ts` `verifyFirstBoot`.
2. Verdict each test/scenario with concrete evidence.
3. Write the D6 two-failure case in `run-gates.test.ts`; run it.
4. Known live flake at HEAD `455f7f042`: `spine runs four stages…` failed once with exit 1 in 33 s under parallel load (log `.temp/lane-dev-build-emdash-test2.log` in the main worktree; the failure text is not logged by the test — an observability gap you may fix cheaply by printing `result.out` on failure). If the spine browser path hits `daemon_start_failed`, apply the same repair conversion-a landed in `simple-banner.test.ts`: a short `BROWSER_CORE_RUNTIME_DIR` name (daemon socket paths overflow 107 chars under the akrogon TMPDIR) plus retry on `browser_launch_failed`/`daemon_start_failed`.
5. Apply remaining verdicts; replacements before removals.
6. Seeded breaks for every non-keep row; paste red, revert, paste green.
7. `bun test` per changed file + `bun test` on `test/gates/`; commit only your chunk; return report.

Advisory size: ~6 test files + runner audit, under 50 turns.

## 7. Commands

`AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c && bun run hooks:parity && bun run contracts:verify`

Run once at the end. Per-file: `bun test ./.claude/skills/dev-build-emdash/test/<path>`.

## 8. Done-when, evidence and report

All 10 criteria met; verdict + mapping tables pasted; runner-audit line answered; D6 case output pasted; seeded-break red/green pairs pasted; commit ID returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
