# Implementation report: pagespeed-cause

## Mode and base

Subagent mode (`implement.mode: subagents` in `issues/config.yaml`): one wave of three workers (plan's file/criterion checklist holds three units), run in detached worktrees `pagespeed-cause-u1..u3` at the leaf's committed head, merged as one cherry-picked commit each in wave order. No paid sessions, no credentials, no outside writes, no live PSI/CrUX traffic.

- Base: `3349fa3e73` (origin/main at refresh; the branch was rebased from `7197f08c06` before launching workers — one unrelated seo-fix-finalize doc commit had landed)
- Test commit: `25d26013e9` (plan.synthesis, red-first, rebased)
- Worker commits: U1 `543d105ad2` → cherry-pick `68f67ecbb3`; U2 `a70fc8cb63` → `3ce3582308`; U3 `86e67394eb` → `fbe1662d23`
- Repair commit (test fix): `c70dc39d0c`; lesson commit: `27be2937ed`
- Committed head: `27be2937ed0efe04a40d47e4fb8f620745fae77c`

## Changed files and reasons

- `integrations/pagespeed/shared.ts` — `LabOpportunity` gains `urls?: string[]` (plan D1); parsers untouched.
- `integrations/pagespeed/commands/collect.ts` — `parsePsiMeasured` derives per-opportunity item URLs from `details.items[].url`: stripped via `new URL` to origin+pathname, deduped after stripping in first-seen order, capped at 3 (`urls.slice(0, 3)`), key omitted when empty (plan D2).
- `integrations/pagespeed/README.md` — one sentence on the item URLs inside the median-sample paragraph (plan D9).
- `.claude/skills/test-audit-technical-seo/scripts/rank-pagespeed.ts` — reads `pagespeed-samples.json` behind an `existsSync` guard, parses through `parsePagespeedSamplesFile`; `attachLcpSpread` attaches `lcp_spread {low, low_band, high, high_band}` (bands via existing `bandFor` with `rules.metrics.LCP`) to measured lab slots whose samples spread holds `largest-contentful-paint`, and `slowest_sample_opportunities` (verbatim array reference of the max-LCP counted measured attempt, uncounted and non-measured attempts skipped) only when the bands differ (plan D3–D6).
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` — the three `pagespeed` rows gain the four rules as appended guidance text exactly as the brief specifies (poor: all four; needs_improvement: element-naming, unstable, cross-run; good: unstable, cross-run). When/Class/Fixability untouched, banding on the metric's own `band` unchanged (plan D8).
- `integrations/tests/pagespeed.test.ts` — one A repair: `audit?.['details'] as ...` replaced with a non-null assertion (see Commands).
- `learnings/LESSONS.md` — one lesson written (see Lessons).

Files explicitly not edited: `ingest-spider-findings.ts` (plan D7 — the slot is copied whole, the criterion-3 guard is green), triage Process steps, `spider-findings-ingest.md`, `consumer-design-notes.md`, blueprints (plan D9), the top-5 cap and median projection.

## Worker returns and validation

All three workers returned Done with no mismatch. For each, A validated per the worker-protocol checklist: `git rev-parse HEAD` matched the reported commit, the worker worktree was clean (`git status` empty), the commit file list matched the unit's owned paths exactly (U1: 3 files; U2: 1 file; U3: 1 file), no test file was touched, no test-file diff existed, commit messages carried no `co-author`/`co-authored`/`noreply@anthropic`/`generated with` lines, the worker check citations exist under `implementation/` (`check-u1-collect-urls-1795885581499`, `check-u2-rank-samples-1795885589163` — U3's doc-only unit ran grep probes instead, counts 2/3/3/1 verified by diff inspection), and the targeted tests pass / coverage counts are nonzero. No worker worked outside its wave or owned files; nothing was reworked. No mismatch returned, so no test edit was asked of any worker. Worker worktrees were removed after cherry-picking; worker terminals stopped.

## Commands run and results

| Command | Result | Artifact |
|---|---|---|
| `git fetch origin` + `git rebase origin/main` | rebased `60482e5883` → `25d26013e9` onto `3349fa3e73`, no conflicts | — |
| U1: `akrogon run-check --name u1-collect-urls -- bun test --timeout=30000 --isolate ./integrations/tests/pagespeed.test.ts` | exit 0, 43 pass / 0 fail | `implementation/check-u1-collect-urls-1795885581499-1187241.log` |
| U2: `akrogon run-check --name u2-rank-samples -- bun test .../test/rank-pagespeed.test.ts` | exit 0, 23 pass / 0 fail; U2's `bunx tsc --noEmit -p tsconfig.skills.json` exit 0 | `implementation/check-u2-rank-samples-1795885589163-1188895.log` |
| U3: grep probes on the triage file | counts 2/3/3/1 as expected | worker report |
| `akrogon run-check --name impl-c1-collect-urls -- bun test --timeout=30000 --isolate ./integrations/tests/pagespeed.test.ts` on merged head `fbe1662d23` | exit 0, 43 pass / 0 fail | `implementation/check-impl-c1-collect-urls-1795885662448-1213877.log` |
| `akrogon run-check --name impl-c2-rank-samples -- bun test .../test/rank-pagespeed.test.ts` on merged head | exit 0, 23 pass / 0 fail | `implementation/check-impl-c2-rank-samples-1795885662926-1214035.log` |
| `akrogon run-check --name impl-c3-ingest-guard -- bun test .../test/ingest-spider-findings.test.ts` on merged head | exit 0, 12 pass / 0 fail — includes the two doc tests reading `spider-findings-triage.md` (`criterion 7`, missing-CSP row), green after the U3 edit | `implementation/check-impl-c3-ingest-guard-1795885667742-1214527.log` |
| first `akrogon verify` on `fbe1662d23` | **red**: cheap exit 1 — biome lint `noUnsafeOptionalChaining` error at `integrations/tests/pagespeed.test.ts:1248`, hidden by biome's diagnostics cap (identified by rerunning biome with `--max-diagnostics` high) | `implementation/check-cheap-1795885697156-1216356.log` |
| repair: `audit?.` → `audit!` in the test, `akrogon run-check --name impl-c1-collect-urls-rerun` | exit 0, 43 pass / 0 fail; biome lint of the file shows no error | `implementation/check-impl-c1-collect-urls-rerun-1795885884317-1292289.log` |
| `akrogon verify` on `c70dc39d0c` | green | `implementation/check-setup-1795885891141-1294911.log`, `implementation/check-cheap-1795885914688-1294911.log` |
| lesson commit `27be2937ed` (doc-only), final `akrogon verify` on committed head `27be2937ed` | **green**: setup 0, cheap 0 | `implementation/check-cheap-1795885991421-1323709.log` |

No command was sized minutes, hours or unknown, so no wall-time entries are owed. The one red check was not known-red: it was diagnosed (new-for-the-leaf — the base at `3349fa3e73` carries no `audit?.` line), repaired at its cause, and the rerun is green. No `merge_checks` run (the land run owns them; the leaf's brief names none).

## Done-criterion proof

### Criterion 1 — `collect` keeps at most 3 item URLs per kept opportunity, stripped of query and fragment, and an opportunity without items keeps no URL field

- Proof command (plan): `akrogon run-check --name impl-c1-collect-urls -- bun test --timeout=30000 --isolate ./integrations/tests/pagespeed.test.ts`, run on the merged head and again after the test repair (`impl-c1-collect-urls-rerun`).
- Result: **green** — 43 pass / 0 fail; both tests of describe `opportunity item urls` pass: `unused-javascript` carries exactly the three stripped first-seen URLs (gtag/js, gtm.js, fbevents.js — lens.tamdoma.ai dropped by the cap; the planted `?dup=1#frag` duplicate collapsed), `cache-insight` URLs carry no query or fragment, and the no-items audit carries no `urls` key. Red-before-commit evidence and the four violation demonstrations (no-cap, no-strip, no-dedupe, empty-urls) are recorded in plan.md.

### Criterion 2 — `rank-pagespeed` writes each lab slot's LCP low, high and their bands from the samples file, and a run folder without the samples file or without the new collect field still ranks as today

- Proof command (plan): `akrogon run-check --name impl-c2-rank-samples -- bun test --timeout=30000 --isolate ./.claude/skills/test-audit-technical-seo/test/rank-pagespeed.test.ts` on the merged head.
- Result: **green** — 23 pass / 0 fail; all three tests of describe `rank-pagespeed lcp sample spread` pass: the two-band spread carries `lcp_spread` (low 2400 `needs_improvement` / high 4800 `poor`) plus the highest-LCP counted sample's opportunities including their `urls` (the 9000 ms uncounted attempt never feeds the pick), the one-band spread carries `lcp_spread` with no `slowest_sample_opportunities`, and the committed old-shape fixture (no samples file, no `urls`) ranks unchanged. Red-before-commit evidence and the six violation demonstrations are recorded in plan.md.

### Criterion 3 — ingest carries the new slot fields into the pagespeed finding

- Proof command (plan): `akrogon run-check --name impl-c3-ingest-guard -- bun test --timeout=30000 --isolate ./.claude/skills/test-audit-technical-seo/test/ingest-spider-findings.test.ts` on the merged head.
- Result: **green** — 12 pass / 0 fail; the guard `pagespeed finding evidence carries lcp_spread and slowest_sample_opportunities verbatim` passes (green before and after the implementation, as the brief predicts — ingest copies the slot whole and needed no edit). The same run covers the two doc tests reading `spider-findings-triage.md`, green after the U3 edit, so criterion 4's stated supporting evidence holds.

### Criterion 4 — the triage pagespeed rows carry the four rules in What and the existing rows still band on the metric's own `band`

- Model-choice reading (plan.md, Implementation notes): what a model following the rows writes is a model choice, proven by no test and no paid call — the reviewing seat reads the rows.
- Mechanical support: the U3 diff appends the four rules to the rows' guidance cells exactly as the brief's text specifies (verbatim texts diff-checked against the brief at validation); When/Class/Fixability cells are byte-identical to the base, so banding on the metric's own `band` is unchanged; the grep probes count 2/3/3/1 (element-naming on two rows, unstable and cross-run on three, candidate-cause on the poor row only).

## Known limitations and unverified criteria

- Criterion 4's substance — whether a model following the new rules names the right component or cause — stays unproven, per the brief and the plan's scope note; the reviewing seat reads the text. No recording holds a pagespeed finding, so no 7a re-recording triggered.
- The stated top-5 limit stands: an `unused-javascript` audit whose LCP saving is 0 can fall out of collect's top-5 opportunities, so its URLs never reach triage (charting proof P1) — a stated limit, not a defect of this leaf.
- Worker U2's `attachLcpSpread` initializes `slowestLcp = 0` and compares `metric.value > slowestLcp` only after `slowest === null` short-circuits, so the pick is the true max over counted measured attempts; noted for the reviewer as a style nit, not a behavior difference.
- No other criterion is unverified.

## check.fix round 1 (2026-11-28)

### Input and refreshes

- Input: `review-B.md` `Handed to A` list after B's check.repair — F1 (inline CSS preview aborts collection) and F2 (api_error slot loses the counted spread), each as a product repair plus a regression case on existing tools.
- Prior reviewed base/head: `3349fa3e73` / `27be2937ed`. Opening refresh rebased onto `d568b9e2e0` (head `37e761e41c`); a second main commit (`a1eaa34974`, launch-doc-rules preflight — unrelated surface) landed during the pass and the final refresh rebased onto it. Handed-off base/head: `a1eaa34974` / `51cdfabfa5`. No conflicts either time; no assertion, fixture or recorded output changed by the resolutions.

### Plan revision

`plan.md` `## Implementation notes` gained two dated lines before any code edit: F1 refines D2's "entries" to parseable http(s) URLs only (locked results unchanged); F2 corrects D3's measured-status gate — spread attaches whatever the main slot's status, pick conditions unchanged. Neither weakens a criterion.

### Reproduction tests (A, red-first, before any fix)

- `5b46fd3cf4` (rebased) — F1 case in `integrations/tests/pagespeed.test.ts`. Red evidence: `check fix-f1-preview-red: 1 implementation/check-fix-f1-preview-red-1795886658978-1878508.log` — the throw is `TypeError: Invalid URL` (`ERR_INVALID_URL`) inside `parsePsiMeasured` at `collect.ts:244`, exactly review-B's mechanism.
- `e89deb53ab` (rebased) — F2 case in `test/rank-pagespeed.test.ts`. Red evidence: `check fix-f2-apierror-red: 1 implementation/check-fix-f2-apierror-red-1795886659446-1879193.log` — `lcp_spread` undefined on the api_error slot.
- Both commits carry `Test-Change:` trailers citing the findings' realistic sources (Lighthouse 13.x inline-style preview rows; the collector's api_error-with-counted-samples state covered by the existing collect test).

### Repairs (one wave, two workers, disjoint paths)

- F1 worker `d4cdbeecc4` → cherry-pick `3027f9b6b1` (rebased `a8122643c8`): `parsePsiMeasured` skips non-parseable and non-http(s) item URLs in a local try/catch guard inside the items loop; strip/dedupe/cap/omit unchanged; skipped entries never consume cap slots. Worker return validated per the protocol: commit matches report, worktree clean, exactly the owned file, no test edit, check citation exists, 44/44 green, no co-author lines.
- F2 worker `edffecbeec` → cherry-pick `f8e1a72739` (rebased `51cdfabfa5`): one-line repair dropping the measured-status early return in `attachLcpSpread`; pick conditions and `bandLabSlot` untouched. Same validation, 24/24 green.
- Worker citations: `implementation/check-f1-collect-repair-1795887115813-2272507.log` (exit 0, 44 pass), `implementation/check-f2-rank-repair-1795887113850-2299671.log` (exit 0, 24 pass). Both workers reported needing `--leaf` explicitly because their worktree names don't auto-resolve — information only, the kept output landed in the leaf folder correctly.
- Worker worktrees removed after cherry-picking.

### Proof after repair (committed head `51cdfabfa5`)

| Command | Result | Artifact |
|---|---|---|
| `akrogon run-check --name fix-c1-collect-urls -- bun test --timeout=30000 --isolate ./integrations/tests/pagespeed.test.ts` | exit 0, 44 pass / 0 fail — reproduction green, all prior cases green | `implementation/check-fix-c1-collect-urls-1795887172307-2348292.log` |
| `akrogon run-check --name fix-c2-rank-samples -- bun test --timeout=30000 --isolate ./.claude/skills/test-audit-technical-seo/test/rank-pagespeed.test.ts` | exit 0, 24 pass / 0 fail — reproduction green, all prior cases green | `implementation/check-fix-c2-rank-samples-1795887172737-2348803.log` |
| `akrogon run-check --name fix-c3-ingest-guard -- bun test --timeout=30000 --isolate ./.claude/skills/test-audit-technical-seo/test/ingest-spider-findings.test.ts` | exit 0, 12 pass / 0 fail | `implementation/check-fix-c3-ingest-guard-1795887177302-2349232.log` |
| `akrogon verify` on committed head `51cdfabfa5` | green (setup 0, cheap 0) | `implementation/check-cheap-1795887220898-2350998.log` |

No command was sized minutes, hours or unknown. No red check occurred after the repairs. Criterion 4 is unchanged (docs untouched in this round). No new lessons: F1/F2 are ordinary defect repairs, and the boundary-parsing pattern is already covered by standing parse-at-the-boundary practice.
