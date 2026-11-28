# Worker brief 8 — check.fix round 2 W4: surgical header-measurement refresh (F4 cascade)

## Context

Leaf `word-split-judged`, check.fix round 2. W3 has changed `page-measure.mjs` again (whitespace boundaries in the package brand walk), so `measurementIdentity()` re-hashes and every capture manifest is stale. B's round-2 F2 restoration (commit `44170e4cc5`) put back 65 historical default/scrolled captures in distinct-15 — captures the current capture protocol no longer produces. B's handoff constraint for this refresh: **refresh the current header measurements without dropping or rewriting the historical non-header evidence**.

Read first: plan.md Implementation notes final block (`2026-11-26 (A check.fix round 2, F4 repair decisions)` — F4-D2, F4-D3), the round-1 notes it references, `implementation/rederive-cases.mjs` (your driver starting point — adapt paths), `implementation/w2-report.md` (the round-1 re-derive), `implementation/w3-report.md` (the measure change), and review-B.md `## 2026-11-26 check.repair round 2` (what B restored — do not touch that evidence).

## Owns

- `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/**` only, same artifact-authorship exception as before. Nothing else. Scratch driver in the leaf `implementation/` folder, never committed to the repo lane.

## The work — surgical, not wholesale

### 1. Re-measure through real captureSite (validation only)

For every site in photo-carry, distinct-15, nav-wrap (u7-judge via its builder path; u7-peer is authored-stub and exempt), scripted re-capture as before: copy committed site tree to scratch, remove `08-review`, run real `captureSite`, normalize `request_hosts`, zero-check before anything else: every fresh header capture must read `broken_labels` 0 with no missing field and no pass-gate failure. Any nonzero/missing/gate failure: STOP, report mismatch — never patch.

### 2. Surgical comparison — the heart of this round

Compare fresh output against the committed case capture dirs:

1. **Non-header captures** (default, scrolled, menu-open, nav-groups states): fresh measured JSON must byte-match the committed bytes. Any difference is noise or environment drift — a mismatch to report, never copied back. The 65 restored historical tuples won't exist in fresh output at all (the protocol no longer produces them): expected, correct, not a mismatch.
2. **Header captures**: fresh measured JSON is expected to byte-match committed too — the F4 fix changes grouping only where whitespace-only text nodes exist, and no committed fixture brand carries them. Verify per file. If any header JSON legitimately differs, surface it to A as a finding with the glyph evidence instead of copying.
3. **PNGs**: not copied back at all this round. Committed PNG bytes stay untouched everywhere.
4. Expected net effect: zero capture-file byte changes. The only real change is the manifest `measurement_hash` rebind cascade.

### 3. Manifests, bindings, mirror, evidence

- Update each manifest's `measurement_hash` to the fresh capture's honestly recomputed value (the real `measurementIdentity()` output — verify the fresh manifests carry it) **in place in the committed manifests**, preserving every entry, order, and other field byte-for-byte. This includes the stub case's authored manifests if they bind the field — same deterministic derivation, recorded as such.
- seed fixed-point loop, mirror regeneration with byte-identity verification, seeded-files regeneration — as before.
- `input_revision` rebind in the mirror `unit-outcomes.json` files only (the evaluator recompute must match — the proof exercises it). Nothing else in those files.
- evidence.json: `rubric_blob` unchanged (verify), `re_derived` updated honestly — `at` this round's date, `revision` the current rubric commit on the lane (find it with `git log` on the rubric file; verify blob bytes match the worktree), `reason` extended one sentence for the F4 surgical refresh.

### 4. Citation integrity (F4-D3 — F5's lesson)

Generate commit messages programmatically: for each commit, enumerate the touched fixture paths with `git diff --name-only` (or the staged equivalent) and emit exactly one single-line `Test-Change:` trailer per path with the accurate reason (measurement_hash rebind / surgical refresh / input_revision rebind — never "bytes preserved"). Before committing, verify: `git interpret-trailers --parse` on the final message yields exactly the fixture-path count of `Test-Change:` trailers. After committing, run the audit again against the committed message and record both as evidence (`akrogon run-check --name w4-trailer-audit ...`).

### 5. Green proof

```
akrogon run-check --name w4-proof --leaf <leaf> -- bun test ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts
akrogon run-check --name w4-spine --leaf <leaf> -- bun test --timeout=120000 ./.claude/hooks/tests/satellite-review-spine.test.ts
akrogon run-check --name w4-zero-check --leaf <leaf> -- node implementation/rederive-cases.mjs zero-check
akrogon run-check --name w4-verify --leaf <leaf> -- bun test ./.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts
```

All exit 0 (`<leaf>` = `/home/ivan/Work/infra/tamdoma/framework/issues/open/header-word-split/word-split-judged`). Also required: a recorded coverage check proving the 360/360 distinct-15 tuple coverage B established still holds after your commits (`check w4-coverage: 0`), and a diff audit proving no committed capture JSON/PNG byte outside the manifests changed (`check w4-surgical-audit: 0`).

## Commits

Per-case commits mirroring the established granular history. If the net byte changes collapse to manifests + bindings + evidence + outcome stores, fewer commits are fine — but keep the per-case trailers accurate either way.

## Report back

- Commit hashes, the six+ green check lines, the surgical audit summary (capture bytes changed: zero expected), deviations with evidence.
- Write full evidence to `implementation/w4-report.md`.
