# Brief-3: checker + negative fixtures

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/live-replay`. Brief path: `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-network-simplify/satellite-route/live-replay/implementation/brief-3.md`.

## 1. Goal

Implement plan D7 (C4-C6): `.claude/workflow/scripts/check-satellite-live-replay.ts` verifying the C1 invariants, one negative fixture per criterion-6 bullet, and one lasting `bun:test` runner proving each fixture fails with its expected name.

## 2. Numbered acceptance criteria

- AC1: checker CLI `bun .claude/workflow/scripts/check-satellite-live-replay.ts --receipt <path>` (paths inside the receipt resolve relative to the evidence dir) prints `{"pass":bool,"failure":name|null}` on stdout; exit 0 only when every section-4 invariant holds.
- AC2: one passing receipt assembled in the test (temp evidence dir) exits 0.
- AC3: each of the 14 section-4 negatives exits non-zero with its expected stable kebab-case failure name. Test first: red (checker missing), then green per case.
- AC4: identity/tier read only via `checkChildTier` (grep: no manual transcript model/effort comparison); review state only via `parseReviewEnvelope`/`parseSiteReview`; build state only via `parseBuildRecord`/`treeHashSync`. No inference.
- AC5: section-7 command passes.

## 3. Read-first list

- `ponytail.md` in this skill folder (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).
- `.claude/workflow/scripts/check-batch-lane-trace.ts` (the pattern to copy: `fail()` names, first-failure-wins, stdout contract).
- `.claude/workflow/scripts/lib/session-trace.ts` (`checkChildTier`, `TranscriptEntry`, `TraceReceipt`) and brief-2's landed `run-satellite-live-replay.ts` receipt shape (must match verbatim).
- `.claude/skills/_shared/libraries/satellite-review-records.ts` (exports `parseReviewEnvelope`, `parseSiteReview`, `siteReviewPath`), `build-record.ts` (`parseBuildRecord`, `buildRecordPath`), `tree-hash.ts` (`treeHashSync`).
- `.claude/workspaces/seo/blueprints/satellite-network-v2.md` (manifest prefix for the order check).
- Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

1. `.claude/workflow/scripts/check-satellite-live-replay.ts` (new): `CheckResult {pass, failure}`, `fail(name)` helper, one check function per invariant group. Suggested failure names (stable once chosen; record the final table in the report): `trap-hit`, `api-key-in-env`, `batch-shape`, `phase-past-gate`, `purchase-or-deploy-event`, `site-type-missing`, `hvac-only-geography`, `astro-marker`, `anonymizer-summary`, `dist-hash-mismatch`, `review-results-count`, `review-hash-mismatch`, `repair-scope`, `rerun-not-accepted`, `tier-mismatch`, `revision-mismatch`, `tracked-bytes-mismatch`, `phase-order`, `repair-round-order`, `e2e-failure`, `e2e-trace-missing`, `shape-invalid`.

Binding invariants (all must hold): (1) `completed` phase events equal the v2 manifest prefix through pending `network-human-gate`; no purchase/deploy event. (2) Under `content-verify`, dispatches run failed gate, one repair batch holding only the faulted page, finalize, accepted gate; every event stays in the receipt. (3) Zero trap hits; no API key in any session env. (4) Content batches one site, at most 8 pages. (5) Every fixture site type + the non-hvac geography appear. Site set: `site-1 partner_business Tucson`, `site-2 review_or_comparison Tucson`, `site-3 info_or_blog Albuquerque`, `site-4 local_qa Albuquerque` (verify against the fixture config; non-hvac = plumbing industry, not HVAC). (6) No Astro marker, no anonymizer summary in new-route output. (7) Each site's build-record dist hash equals the audited dist hash. (8) Each site exactly one `review_results` entry; build record, dist, capture hashes match current. (9) Repair membership equals the faulted page; verify rerun accepted. (10) Every worker transcript shows its pinned model/effort (via `checkChildTier` against frontmatter-expected tiers recorded in the receipt). (11) Receipt revision equals recorded HEAD (`git rev-parse HEAD` at check time). (12) Consumer `package.json`/`bun.lock` bytes equal HEAD. (13) E2E exited 0; every trace file exists.

2. `.claude/workflow/scripts/fixtures/satellite-live-replay/*.json` (new dir): one small JSON fixture per negative (14 files; keep each minimal — only the fields that case mutates plus a pointer to shared passing builders in the test file).

3. `.claude/hooks/tests/check-satellite-live-replay.test.ts` (new `bun:test`): builds a passing temp evidence dir (receipt + transcripts + handoffs + envelopes + dist bytes + traces as small real files), asserts exit 0 (AC2), then applies each fixture and asserts the expected failure name (AC3). Absence greps (Astro marker, anonymizer summary) must exclude their own test scope or build literals without the literal (grep-self-match lesson).

## 5. Do-not, reasons and exceptions

- Do not infer identity, tier, or hashes (C4: the checker reads through the owning modules so drift in one place cannot pass here). Exception: none.
- Do not change the receipt shape from brief-2 (checker and run script share it). If the landed shape conflicts with an invariant, return a mismatch with evidence; only a revised brief from B authorizes a change.
- Do not run the live replay (N1). Temp evidence dirs only. No exception.
- Do not write fixtures as full receipt copies (14 near-identical blobs rot); fixtures hold only the mutated fields over shared passing builders. Exception: none.
- Restated: read through owning modules only; receipt shape stays verbatim; fixtures stay minimal diffs; temp dirs only. Only a revised brief from B authorizes a scope or interface change.

## 6. Ordered steps

1. Write the test file with the passing builder + all 14 fixture cases; run red (checker missing). (AC2, AC3 red)
2. Write the checker invariant by invariant, turning cases green one group at a time. (AC1-AC3 green)
3. Grep evidence for AC4 (module-only reads).
4. Section-7 command; paste results.

Advisory size: about 4 files plus 14 small JSON fixtures, under 24 turns. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run from the worktree:

```bash
AKROGON_BASE=d72d70c2fe50b9c3add18a46d9d0731a4b35a96f
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Plus the targeted `bun test ./.claude/hooks/tests/check-satellite-live-replay.test.ts` for red/green evidence. B runs the full suite separately.

## 8. Done-when, evidence and report

Done when AC1-AC5 hold with pasted red then green test output, the final failure-name table, grep evidence, and a passing section-7 run. No end-to-end artifact is owed by this brief. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
