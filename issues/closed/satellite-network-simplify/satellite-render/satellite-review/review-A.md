# Review A: satellite-review (check.review)

Base: `17cfef2aa18dbb8679251114e6fe6f0c501dfb92`
Reviewed head: `cabf3f69fea8fd82795dd893f83975e0aedf9eb3`
Diff: 52 files, +6302/-522, worktree clean at review time.

## Verification evidence

- `bun run hooks:parity`: 17/17 pass.
- `bun run contracts:verify`: ok (warnings are pre-existing `test-audit-backlink-portfolio` output-shape warnings, unchanged).
- `bun run hooks:typecheck`: clean.
- `bun run skills:typecheck`: clean (new scripts wired in).
- `bun run test:audit-satellite-network`: 113 PASS / 0 FAIL (prep capture, 23-site split into 3 handoffs, reprep freshness, gate envelope, ASSIGNMENT_CONFLICT, RENDERED_MODULE_DEFECT, PAGE_CONTENT_REPAIR_REQUIRED, unknown kind, PEER_REVIEW_STALE, P2_COVERAGE_MISSING, dispatch flow, envelope passthrough via real batch-lane/advance-phase, metric synthetic DOMs, calibration arithmetic, cycle cases, 360-overflow P1, 11-site refusal).
- `bun run test:cast-satellite-status-report`: 36 PASS / 0 FAIL (review block, stale marking, no-DS render).
- `bun run hooks:selftest`: 1880 pass / 0 fail.
- `bun test satellite-review-records.test.ts`: 14/14; `page-measure.test.ts`: 3/3.
- All 52 changed files read against plan D1-D20 and criteria 1-17: records API verbatim from design; prep manifest/assignments/order correct; batch-lane create arg order verified against `batch-lane.ts` usage string; gate merge/coverage rules match D12/D13; approval branch matches D15 with legacy untouched; D16 removals complete (`operator_ds_root`, `ds_root_override`, preflight DS check, both halts, tokens.ts deleted); payload 3.1.0 + advisory list match D17; D18 sets no threshold; live-run artifacts (3 transcripts, worker prompt, 4 site reviews, 48 captures, envelope, STATUS) present under `implementation/live-run/`.
- `lint` is not a configured `checks` command; touched-file biome output shows one internalError for the deleted `tokens.ts` only. No new error-level findings.

## Findings

### F1 (Fix): stale "(stub)" claim in test-audit-satellite-network/SKILL.md

`SKILL.md` line 45 describes `phases/rendered-review-verify` as "Rendered-review gate (stub; script lands in the follow-up brief)". The gate script `scripts/verify-rendered-review.ts` is present and functional in this diff (468 lines, all gate cases passing). The page describing the changed behavior carries a wrong claim: a dispatcher reading the route table would believe the gate does not exist.

- Criterion: 7 (gate deliverable) plus the changed-behavior doc rule (wrong claim on the doc page describing changed behavior).
- Repair: replace "(stub; script lands in the follow-up brief)" with the real behavior, e.g. "Rendered-review gate: comparison rerun, review freshness, P2 coverage, envelope merge, pre-gate STATUS".

### F2 (Nit): reference-index skill count stale

`docs/reference-index.md` says "82 skills". Count was already wrong at base (84 SKILL.md files, unpinned skills included); this leaf adds a fifth skill (85 total). Index authorship belongs to B.

### F3 (Nit): capturePageSet drops `/` when it is not the first `home`-kind page

`satellite-site-capture.ts capturePageSet` treats "home" as "first page of kind `home`", not "url_path `/`". If a sitemap emitted another `home`-kind page before `/`, the front page would be skipped while criterion 1 demands home captured. All real producers emit `/` first with kind `home`, so this is an untested edge, not a current defect.

### F4 (Nit): site-review.schema.json leaves `findings` unconstrained

`writeSiteReview` validates against the schema where `findings` is `{ "type": "array" }`, so a review with malformed findings passes the atomic write and only fails later in `parseSiteReview` (gate's `SITE_REVIEW_INVALID`). Validation is deferred rather than absent; tightening the schema to the findings union would fail earlier.

## Verdict

`fix` — F1 is a wrong claim on the doc page describing changed behavior.

## Unresolved questions

None blocking. Reviewer-only notes: stub capture (`SATELLITE_REVIEW_CAPTURE_STUB=1`) is a test seam used by fixtures and the dispatch flow; live criterion-14 evidence exists under `implementation/live-run/` and shows the real-browser path.

## Re-check after check.fix r1 (cabf3f69f -> 8c440f18c)

Repair diff reviewed head: `8c440f18c`. Scope: `satellite-site-capture.ts` (+6/-2), `admin-satellite-approve/SKILL.md` (+2), `test-audit-satellite-network/SKILL.md` (1 line), `run-fixtures.ts` (debug-helper removal + new case), `docs/reference-index.md` (count 82->85).

### Earlier findings

- F1 Fix: resolved. SKILL.md route table now describes the real gate ("comparison rerun, review freshness, P2 coverage, envelope merge, pre-gate STATUS"), accurate to `verify-rendered-review.ts`.
- F2 Nit: resolved. `docs/reference-index.md` reads 85, matching the actual SKILL.md count at head.
- F3 Nit: resolved. `capturePageSet` now prefers url_path `/` then falls back to first `home`-kind page; new runner case "rendered-review prep captures / when another home-kind page precedes it" covers it.
- F4 Nit: unchanged (findings schema stays unconstrained at write; parse-time validation unchanged). Non-blocking.

### New findings introduced by repair

None. The home-capture change preserves first-of-kind dedupe (`seenKinds.add(home.page_kind)` prevents the `/` and the first `home` page double-capturing); the approve SKILL.md addition is accurate to `assertReviewedBuilds` (hash equality, fresh passing review, empty repairs, pair coverage); the `run-fixtures.ts` catch/`reviewDebug` removals are semantically equivalent and cases still pass.

### Verification evidence (re-run for the code change)

- `bun run test:audit-satellite-network`: 114 PASS / 0 FAIL.
- `bun run hooks:parity`: 17/17. `bun run contracts:verify`: ok (pre-existing warnings only).
- `bun run hooks:typecheck` and `bun run skills:typecheck`: clean.

### Re-check verdict

`ready`

## Merge pass (slot A)

Rebase target: `origin/main` = `d0e9191a4b0df8398e8ea67758943f4f8aef8dd1` (content-batch merge).
Prior reviewed head: `8c440f18c` (old base `17cfef2aa18dbb8679251114e6fe6f0c501dfb92`).
Resolved head: `4755f583e`.

Conflicts resolved keeping both true sides:

- `audit-core.ts`: upstream `weaveManifestSlugs` + `manifestSlugs` filter kept; my `export async function buildPayload` + 3.1.0 comment kept.
- `run-fixtures.ts`: upstream `manifestShingleSelectionCase` kept before my rendered-review helper section; both function bodies closed correctly.
- `docs/reference-index.md`: upstream had 86 from its own pin bump; resolved to 87 (my worker skill adds the 87th SKILL.md).
- `skill-effort-pins.test.ts`: table updated to 87 pins, medium 71 (upstream 86 + `test-rendered-satellite-batch`).

Merge-forward fix: upstream `buildPayload` halts `WEAVE_MANIFEST_MISSING` without `04-content/weave-manifest.json`; `rendered-pairs-test.ts` now writes one with dist-slug-mapped entries (`index` for `/`, else path without leading slash) matching `slugForHtml`.

`git range-diff 17cfef2aa..8c440f18c d0e9191a4..4755f583e`: only expected deltas — pin table 85->86 becomes 86->87, `manifestShingleSelectionCase` context, weave-manifest fixture add, index count 86->87 on the check.fix commit.
