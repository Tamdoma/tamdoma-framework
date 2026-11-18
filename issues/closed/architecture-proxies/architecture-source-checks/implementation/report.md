# Report — architecture-source-checks

Base: `e8ba3d4cd99c3b7392a037bd1f0b69979798b8e2` (refreshed from `10f779e460` during this pass; leaf rebased clean, T1 replayed as `33ee200cef`). Committed head: `7283e9e4cc`.

## Commits

1. `33ee200cef` `test: architecture-source-checks criterion tests (fail-first)` — A, plan.synthesis.
2. `8760ee46c6` `feat: architecture-source-checks verifier deletions and verdict trims (U1)` — worker Legolas.
3. `4bf540fe92` `feat: architecture-source-checks generated default 404 (U2)` — worker Aragorn.
4. `7283e9e4cc` `docs: architecture-source-checks rule-text alignment (U3)` — worker Gimli.
5. `69c1231c6` `chore: cite test-surface changes on the branch` — trailer-only empty commit; per-file `Test-Change:` lines for every deleted fixture file plus the three product scripts the T1 self-test touched (the phase guard requires exact paths in one final trailer block; directory-level lines on U1's commit did not satisfy it).

Worktrees `architecture-source-checks-u1/u2/u3` removed after cherry-pick.

## Changed files and reasons

- `scripts/verify-astro-architecture.js` — removed checks 10/11/12/13/24 dispatch, imports, summary lines, `checkInlineUrlSynthesis` export; check 7 prints ratio with no floor; `--self-test-source-checks` added (test commit); `--self-test-markdown-fields` trimmed to the check-8 fixture pair.
- `scripts/lib/architecture/{structure,rendering,composition}-checks.js` — deletions and check-17 trim per D1.
- `scripts/lib/architecture/url-synthesis-check.js`, `scripts/verify-route-source-fixtures.js`, `test/route-source-fixtures/`, `test/markdown-field-fixtures/{pass,fail,fail-missing-map,check12-*}` — deleted with their checks (Test-Change trailers on U1).
- `scripts/verify-astro-data-granularity.js` — `--max-json-kb`, budget print, `[OVER BUDGET]` and FAIL arm removed; bad-bundle list, index.ts warn, largest-files print kept; `selfTest` `over-budget` renamed `large-json-passes`.
- `scripts/generate-status-pages.mjs` — unconditional `{ rel: 'src/pages/404.astro', kind: 'not-found' }` target + `STATUS_COPY['not-found']`; self-test expectations updated (`D`→404-only, new `N` block, `A`/`G`/`B` lists gain the 404 outputs).
- `verification-gates.json` — `data-granularity` args drop `--max-json-kb 200`; `architecture-compliance`/`data-granularity` descriptions reworded (`raster`+`site-media-map` tokens kept for the raster self-test).
- `test/composition-page-map.test.ts` — `.split` break test deleted (removed arm).
- `.claude/hooks/tests/deferred-gates-enable.test.ts` — `breakArch` injects `import RichBlocks` (kept check 9); expected finding `RichBlocks`.
- `package.json` — `test:sb-arch-source-checks` added; `test:sb-route-source` + its `framework:verify:rest-c` reference removed.
- `kit/contracts.md`, `libraries/prohibitions.md`, `kit/pattern-page-template.astro`, `subroutines/phases/{page-assembly,component-build,post-build-gate,whole-skill-default}.md`, `subroutines/finalize/page-assembly-finalize.md`, `SKILL.md` — D10 dispositions; `COMPONENT-CHOICE` line (D5) in `component-build.md`; `EVIDENCE-CHOICE` Step-5 line + no HALT (D6) in `whole-skill-default.md`; finalize Steps 2-3 collapsed into the Step-8 generator (D3/D4); Step-4 affordances block deleted with the template (it prescribed page-file links — the same check-2 violation class).

## Verdicts (done-criterion 5)

- Check 1 `pages.json` — KEEP, literal contract `libraries/prohibitions.md` (prohibited centralized bundles). Formerly failing `src/data/pages.json` still fails (`pages-json-fails` `[FAIL]` inside the self-test, proven red-by-violation during planning).
- Check 4 `index.ts` bulk re-exports — KEEP, same source. `index-reexport-fails` stays failing.
- Check 7 80% floor — floor REMOVED, check kept as print. `coverage-ratio-strict`/`normal` exit 0 with `Component coverage: 0/4 (0.0%)`.
- Check 9 `RichBlocks` — KEEP, literal contract `prohibitions.md` "NEVER use a `RichBlocks` intermediate". `richblocks-fails` stays failing.
- Check 10 truncation literals — REMOVE: no contract names `.substring(0,`/`.slice(0,`/`blocks[0]`/`split()[0]`; `.slice()` partitioning is explicitly licensed by `prohibitions.md`. Formerly failing source (`Clip.astro` with `.slice(0,`/`blocks[0]`) now exits 0.
- Check 11 `.filter(b =>` — REMOVE: filter-to-partition is the prescribed pattern; no source names the literal. `NewsPageContent.astro` `.filter()` overlay now exits 0.
- Check 12 proseClasses pin — REMOVE: `proseClasses`/`contentAreaClasses` are map/convention names, not contract. `Prose.astro` with arbitrary classes now exits 0.
- Check 13 markdownFields → `md()` — REMOVE: built-page markdown is owned by `markdown-leak-dist`; `Bare.astro` `{note}` now exits 0; `// plain-text` escape convention removed from `component-build.md` with it.
- Check 17 — KEEP, trimmed to `page-assembly.md:204` markup arms (accordion `<details>/<summary>` — `check17-accordion-fails` stays red; readmore `aria-expanded`/`aria-controls`). `.split` arm, `overflowHtml` variable-name arm, `subsection` default arm removed.
- Check 24 inline URL synthesis — REMOVE: contract exists (`post-build-gate.md`) but the detector only matches `.replace`/template+slug operands — a proxy; broken sibling hrefs are caught by `href-gate` on built dist. `LocalHref.astro` `.replace()` overlay now exits 0; runner, check file, fixtures deleted.
- 200 KB cap — REMOVE: no source (`build-verify.md` names it as an example only). `large-json-passes` fixture (2 KB > old 1 KB test budget and analogous to the 200 KB cap) exits 0; sizes still print as evidence.

## Criterion map

- C1: `--self-test-source-checks` — `check source-checks-final: 0` (11/11 `[PASS]` on `7283e9e4cc`); markdown-leak fail fixture still red → `check markdown-leak-final: 0`.
- C2: `coverage-ratio-{normal,strict}` pass; `COMPONENT-CHOICE` line added in `component-build.md` Output section (function checks only). The choice itself: unproven — the leaf runs no build producing a low ratio; the reviewing seat reads the instruction text.
- C3: HALT text gone; Step-5 `EVIDENCE-CHOICE` line added, shape consumed by `check-extracted-entries.js --coverage-log`. The choice itself: unproven — no extraction run happened under this leaf.
- C4: `404-emitted-passes` (generated page: JSON import, components-only body, `noIndex={true}` + `<StatusPanel>`, checks 2/3 silent) + `contract-page-fails` (checks 2 and 3 still fail a `<h1>`/`<p>` no-import page) + `check status-pages-final: 0` (`N` fixture) + `check verify404-final: 0` (unchanged gate).
- C5: verdicts above; kept-check cases `pages-json-fails`, `index-reexport-fails`, `richblocks-fails`, `check17-accordion-fails` all `[FAIL]` correctly inside the green self-test; `check granularity-final: 0`.
- C6: gap named — **nothing mechanical catches truncated content on built pages**: `markdown-leak-dist` detects raw markdown, not dropped content; the obligation stays advisory (`contracts.md` "render all entries"). Stated here for the reviewing seat.

## Commands run

- Refresh: `git fetch origin` + `git rebase origin/main` — `10f779e460` → `e8ba3d4cd9`, 1 leaf commit replayed clean.
- `check source-checks-final: 0` / `check status-pages-final: 0` / `check granularity-final: 0` / `check markdown-fields-final: 0` / `check markdown-leak-final: 0` / `check verify404-final: 0` / `check composition-page-map-final: 0` (10 pass) / `check deferred-gates-final: 0` (16 pass) / `check sb-arch-selftests-final: 0` — all on head `7283e9e4cc`.
- `akrogon verify` on committed head → `verify leaf 7283e9e4cc66c387eeb2fe975381a12fc0e1f185: green` (receipt for check.review; head then `69c1231c6`, an empty trailer commit — tree unchanged).

## Grant/count lines

- Worker launches: 3 subagent launches (U1/U2/U3), plan units 1-3, all returned with commits and kept `check` lines. No paid operation named or run; design line "No paid call" observed — no grant consumed beyond the seat's own launches.

## Known limitations / unverified criteria

- `COMPONENT-CHOICE` and `EVIDENCE-CHOICE` record instructions exist; the recorded *choices* take no test (model-choice reading, recorded in plan.md Implementation notes) and no run under this leaf produced one — stated unproven per criterion.
- `pattern-page-template.astro` comment lost its `blocks[0]` wording (the removed rule it named).
- Not owned, still carrying `200KB`/`max_json_kb` or proseClasses text: `build-verify.md` (example rows), `content-rendering-helpers.md` and `apply-change.md` (kept design contract), `markdown-field-coverage.md` (map-side validator, unaffected).
- U2 deleted the finalize Step-4 "Evidence-Bound Affordances" block along with the template — it prescribed adding links to the 404 page file, a check-2 violation class; the generated StatusPanel carries the homepage link.
- Steps 3-4 of `page-assembly-finalize.md` collapsed into Step 2 leaving a numbering gap, consistent with the check-numbering-gap convention.

## 2026-11-17 — Slot B check.repair update

Repaired head: `03017ccc1`, from reviewed head `69c1231c6`.

- F1: `b44ab8b2f` makes whole-skill-default reuse finalize/coverage.md's existing record contract and coverage-log validation. The prior inline extract/omit/defer schema was incompatible. The existing CLI accepted the corrected record against its tracked dropped-block fixture: `check repair-coverage-record: 0` (full path and invocation evidence in review-B.md). This is record-shape proof, not a recorded model choice. C2/C3 semantic choices remain unproven without a build/extraction recording.
- F2: `03017ccc1` removes the budget rule, deleted flag, input and related report/checklist/recovery requirements from build-verify.md and its SKILL.md row. That route is no longer a known-stale budget instruction. `check repair-granularity: 0` confirms the unchanged size-reporting and centralized-bundle behavior. This supersedes the earlier description of build-verify's budget lines as examples.

No product scripts, test expectations, grants or locked decisions changed. Both Fixes are repaired in separate commits. See review-B.md for before/after evidence and final verification.

Final repair verification: `akrogon verify` on `03017ccc1b9ec8fc57b736b569fe3d261e93781f` is green. Configured cheap check exited 0, kept at `implementation/check-cheap-1794944647915-1403677.log`.

## 2026-11-17 — check.fix after red merge (slot A)

Rejected merge run: `28daa7e9-4c26-4387-b65e-11b310412ce8` (attempt `576c557d-2e84-4f33-9bc1-544b2614b6a8`), failing command `bun run framework:verify` exit 1, naming `verify-aliases > framework:verify closure preserves fast steps, base verify files and base verify names` and `(script) test:lead-trigger`. Rejected base `90ce3d5eb9c9ece0e054c21fa18850f18e66b236`, rejected head `ec371f9e114679cbb3ced3c6c6922b2821ccefb6` — the branch already sat on that top; the opening refresh was a no-op.

Handed from review-B.md: F3 (verify-closure guard missed the `node` runner word) and F4 (lead-trigger fixtures expected pre-404 generator output), plus R1 (`test:remote-image` diagnostic) to judge.

### Reproduction (red on rejected head `ec371f9e11`)

- `check fix-verify-aliases-red: 1` — `env AKROGON_BASE=90ce3d5e... bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts` — 1 fail: closure preserves names (`missingNames: ["test:sb-route-source"]`).
- `check fix-lead-trigger-red: 1` — `bun run test:lead-trigger` — all three projects' `written` arrays missing `src/pages/404.astro`.
- `check fix-remote-image-red: 0` — `bun run test:remote-image` — retry of R1: still red inside (`CONNECT cdn.shopify.com:443`), wrapper exit 0; no leaf-touched file or plausible cause (leaf diff names no remote-image product, fixture or helper). Recorded `inconsistent` after `akrogon verify` ran it green inside the fresh-checkout closure — see below.

### Repairs

- F3 `de35ca3fba`: `verify-aliases.test.ts` `runsOnlyDeletedFiles` counts `node` as a runner word alongside `bun`/`python3`, with deleted/kept/mixed cases. Green: `check fix-verify-aliases-green: 0` (30 pass).
- F4 `5b87a929bd`: each lead-trigger project lists `src/pages/404.astro` in `generated` and expected `written`; authored route-mirrored `404.json` added per project (keeps `findings.length === 0` honest — an absent file would seed `STATUS_DATA_SEEDED`); `.gitignore` lines cover the emitted page. Green: `check fix-lead-trigger-green: 0` — full e2e suite: generate → astro build → playwright per project, `lead-trigger: ok`.
- No product change was made to satisfy stale expectations; the generator and its 404 contract are unchanged.

### Proof and verification

- `akrogon verify` on committed head `5b87a929bd`: `verify leaf 5b87a929bd...: green` — receipt `b02f5331-9a16-4343-8f64-65f062ee033d`. The fresh-checkout closure ran `test:remote-image` green, so R1 is recorded `inconsistent` (red run `check-fix-remote-image-red` + green closure run), not repaired — no cause in the leaf's diff, no base red proven.
- Other done-criterion proofs retain their reviewed green evidence: `verify-aliases.test.ts` is the guard, not a leaf proof target; lead-trigger fixtures exercise the same unchanged generator.

## 2026-11-17 — check.fix, second red merge round (slot A)

Rejected merge run `99f7b26d-133b-47e0-b9dd-c55d58093c1d` (attempt `0d48f793`, initial run `36517ff4`): `bun run framework:verify` exit 1 on base `d7797f48acdb6e4e0058dd5237e7d25f1629b242`, head `4f9cd10780cf0789ed15303728db7688f15fca6d`. The retry's sole failing real test: `emitted code decode > an assembly-only finding needs a record to compile` — tsc subprocess killed at the 5000ms test timeout, empty output, `finding-records.test.ts:213`. Base ran green, so no known-red cover.

### F5 repair — `23f5eca7a`

- Narrow reproducer on the rejected head ran green (12 pass, compile case 1097ms): `check fix-finding-records-red: 0` — the failure is parallel-load timeout, not a defect.
- Both `tsc`-subprocess tests in `finding-records.test.ts` now take the shared `SLOW` `{ timeout: 120000 }` budget (same shape as `deferred-gates-enable.test.ts`). Compile contract and assertions unchanged; the two originally failing tests (`form-action block`, `session-ended close`) were not touched — they passed on the retry and are not this leaf's.
- Green: `check fix-finding-records-green: 0` (12 pass).

### Verification

`akrogon verify` on committed head `23f5eca7a`: `verify leaf 23f5eca7a288589a2dd518b617c2e967fd873420: green` (`check cheap: 0`). A narrow green does not substitute for the full merge suite; the next merge attempt owns that rerun per review-B.md.
