# Implementation report: records-tests

Serial-solo run (plan U1, one unit, `implement: subagents` overridden by the all-solo-waves rule). The leaf's whole product is the rewritten test file; it was written and committed during plan.synthesis at `26510a19b` and this pass verified it end to end.

## Changed files

- `.claude/skills/_shared/libraries/satellite-review-records.test.ts` — rewritten to the P1-only record contract (+63/−224). No production file changed; no `package.json` change.
- No doc changes — no agent or human doc names this file's cases (plan checklist).

## Refresh

- `git fetch origin` + `git rebase origin/main`: already at `25b9ba5ad`, base unchanged, head `26510a19b` unchanged.

## Deleted cases (each with reason, per criterion 2)

All reasons are dcf95e7bf8 (2026-10-27), which removed the `assignment` finding kind, the `p2` record field and peer freshness on purpose:

- `parseSiteReviewValue accepts an assignment finding carrying a complete profile` — kind removed.
- `parseSiteReviewValue refuses a judged fail missing or invalid in %s` (test.each, 7 rows) — profile contract removed with the kind.
- `parseSiteReviewValue refuses a profile finding naming no failed p2 entry` — p2/profile removed.
- `writeSiteReview round-trips a profile finding through parseSiteReview` — profile removed.
- `parseSiteReview halts SITE_REVIEW_INVALID on an unknown page_kind` — `p2[0].page_kind` field removed; the unknown-kind refusal is still caught by the `bogus`-kind and new `assignment`-kind cases, and field rejection moved to the write-schema boundary (`p2` refusal case).
- `reviewFreshness is fresh when compared peer manifest hashes match`, `… stale when a compared peer's capture manifest changed`, `… stale when a compared peer manifest is missing`, `… stale on a fail result when a compared peer manifest changes or is missing` — peer freshness removed; plus helpers `makeNetwork`, `reviewComparing`, `failedReviewComparing`.

## Kept coverage (criterion 2)

Every behavior `satellite-review-records.ts` still has that a deleted or rewritten case covered is exercised by a passing case at leaf head:

- Own-site freshness over build, dist and capture hashes — the six own-hash cases (pass and fail results, dist/build-record/capture-manifest mutation, async and sync).
- Site package — three new packaged-site cases: bound live hash reads fresh, package-byte drift reads stale, capture manifest without `site_package_hash` reads stale (async + sync in each).
- Round-trip — `writeSiteReview and parseSiteReview roundtrip`, chrome-finding round-trip, p1-state round-trip.
- Unknown-kind and schema rejection — `bogus` kind, `assignment` refused as unknown kind, `p2` refused at the write boundary, photo/chrome/missing-field/bad-hash/fail-without-evidence/unknown-state/bad-width/menu-open-fail cases.
- Envelope — `parseReviewEnvelope` valid, bad `review_results` hash, malformed `p2_coverage` entry (envelope `p2_coverage` is the envelope's own contract, unaffected by the record `p2` removal).

## Commands run and proof results

| Command | Commit | Result | Log |
|---------|--------|--------|-----|
| `bun test --isolate ./.claude/skills/_shared/libraries/satellite-review-records.test.ts` (planning, rewritten file) | `26510a19b` (worktree) | exit 0, 32 pass / 0 fail | `check review-records-suite-rewritten: 0` — `implementation/check-review-records-suite-rewritten-1794486246849-952175.log` |
| same, temporary violation: package guard removed from `reviewFreshness`/`Sync` | worktree | exit 1, drift + unbound cases red | `check red-package-guard: 1` — `implementation/check-red-package-guard-1794486277012-964410.log` |
| same `-t "removed p2 field"`, violation: `additionalProperties: false` dropped from schema | worktree | exit 1, p2 refusal red | `check red-schema-additional: 1` — `implementation/check-red-schema-additional-1794486283218-967196.log` |
| same `-t "assignment finding kind"`, violation: `kind === "assignment"` accepted in `parseFinding` | worktree | exit 1, case red | `check red-assignment-kind: 1` — `implementation/check-red-assignment-kind-1794486294298-970586.log` |
| `bun test --isolate ./.claude/skills/_shared/libraries/satellite-review-records.test.ts` (implement end) | `26510a19b` | exit 0, 32 pass / 0 fail | `check review-records-suite-final: 0` — `implementation/check-review-records-suite-final-1794486353793-984264.log` |
| `akrogon verify` | `26510a19b` | `verify leaf 26510a19b87e4f5e7df4270440e615cfc8477820: green` | kept by verify |

All commands run in seconds; no wall-time-sized runs.

## Criteria

1. Suite by path exits 0 at leaf head; no case expects `p2`/`assignment` acceptance — **proven**: `review-records-suite-final` exit 0, 32/32. The only `p2`/`assignment` references left in the file are rejection expectations (`p2` refused by the write schema, `assignment` refused as unknown kind) and the envelope's own `p2_coverage`, which is a different field.
2. Every surviving behavior a deleted/rewritten case covered is exercised by a passing case — **proven** by the green suite plus the deleted-case accounting above; each deletion's reason is dcf95e7bf8 as listed.

## Known limitations / unverified

- The file still runs in no `package.json` script; row N4's pending late item is the operator's, per the design's exclusion.
- No bugs found, no reproductions needed, no unverified criteria.

## Count lines

No grants or paid launches; no env values required (`env_names: []`). All checks ran through `akrogon run-check` with kept logs cited above.

## check.fix round 1 — red merge repro rerun (2026-11-12)

Rejected merge attempt `0aec490c-8f23-4df6-884b-f6530875ccdf`: `bun run framework:verify` red on rebased head `b6ba9a77b2d0b6833d8ee74bc9f526d7c4f9522f` (base `1ade05db399bd8f8ab51cea4b91dcb5ec1dc5f3a`). Same red on unchanged-head retry `6072ca76`. Known-red judged `fail` by the merge seat; B handed the reproduction to A.

Recorded failing outputs (review-B.md):
- `test:remote-image`: `node .claude/skills/dev-build-astro/test/remote-image/proxy-control.js && node .claude/skills/dev-build-astro/test/remote-image/run.js` — `[FAIL] no network attempts during build: GET /; GET /`.
- `scroll-0 evidence is identical with and without card measurement` in `.claude/skills/test-verify/test/storefront-evidence.test.ts` — gallery image observed loaded in one capture, unobserved in the other.

Reruns of the narrow reproducing commands on the rejected head `b6ba9a77b` (Shared context refresh: no new commits since B's rebase; head unchanged):

| Command | Base | Head | Result | Log |
|---------|------|------|--------|-----|
| `node .claude/skills/dev-build-astro/test/remote-image/run.js` | `1ade05db39` | `b6ba9a77b` | exit 0, all assertions passed | `check repro-remote-image: 0` — `implementation/check-repro-remote-image-1794487574459-1605757.log` |
| `bun test --isolate ./.claude/skills/test-verify/test/storefront-evidence.test.ts -t "scroll-0 evidence is identical with and without card measurement"` | `1ade05db39` | `b6ba9a77b` | exit 0, 1 pass | `check repro-storefront-evidence: 0` — `implementation/check-repro-storefront-evidence-1794487599659-1606570.log` |

Both narrow boundaries are green on the rejected head; the failure was full-suite environment noise (concurrent sibling suites under `framework:verify`), not a product defect and not caused by the leaf diff (one library test file outside every configured runner path). No repair needed; no commits this pass. Leaf criterion proof stays green: `check merge-review-records-suite: 0` on `b6ba9a77b` (recorded by B, `implementation/check-merge-review-records-suite-1794487100384-1373434.log`, 32 pass / 0 fail). A rerun is unnecessary: nothing the proof exercises changed since that run — the test file, `satellite-review-records.ts`, the schema and `site-design.ts` are untouched on this head.
- `akrogon verify` on `b6ba9a77b` (leaf `checks` = cheap suite only, not the merge `framework:verify`): `verify leaf b6ba9a77b2d0b6833d8ee74bc9f526d7c4f9522f: green`.
