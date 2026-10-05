# Review A: size-fixture-boundary

Base `852bf22ef` → reviewed head `6e587c3bc` (3 commits, 8 files, no production edits). Verdict: **nits**.

## Verification evidence (rerun this pass)

- `bun test --isolate` both changed files: 24 pass / 142 expects (baseline 24/133, counts grew, did not shrink).
- Criterion-1 proof re-inspected in report: base tests 3-fail on identically shortened write-batch text; repaired 24/142 pass. Mechanism verified against live code: shortening drops shared render S, and page-line packing moves the split boundary — credible and consistent with measured renders (S 51,521 → 2,957).
- Three named-break mutations each reproduce a single named test failure; all reverted (`git status` clean).
- `context-paging-walk.test.ts` untouched (5 pass / 3,078 expects); selftest 2,172 pass; parity 17; contracts ok.
- `checksums.json` is not consumed at runtime (`verifyAll` is only invoked inside `checksum-utils.test.ts`), so the file being stale relative to the edited tests has no live consequence.

## Doc check

`.claude/hooks/AREA.md` names `tests/harness/spec-sandbox-preload.ts` — exists. No AREA section enumerates test or fixture files; `docs/reference-index.md` points at AREA files, unchanged. The two edited tests' header comments were updated to describe the fixture move (`size-fit-batch`, copied tree). No documented behavior changed; no other doc claims about these files found by grep. One line: no doc update required.

## Findings

### Nits

- N1 — `size-pad.md` header constraint window is stale for the shipped literals. It documents S ∈ (35,612, 92,488) at "~56,876 rendered chars per repair item" — the range I computed for the original 5×11K-note items. The shipped tests use 4-note items (~45K rendered each) where the real boundary differs. Consequence today: a future pad resize using the stated window could land outside the true one; the live premise assertions (3-item 9 pages, 4-item 11, singleton 12) catch that at test time. Deferred: no runtime reads the header; promotion = pad resize that breaks premises.
- N2 — `checksums.json` still pins pre-change hashes for `tests/slot-render-fit.test.ts` and `tests/batch-size-fit.test.ts` and lacks `tests/fixtures/size-fit/size-fit-copy.ts`. Repo convention (2026-09-26 lesson: surgical per-entry updates) says update only this leaf's entries; no consumer today reads the registry outside its own unit test, so zero live consequence. Promotion = any gate/reader added that verifies it.
- N3 — `console.log('slot render crossed the page limit at item', n)` left in slot-render-fit.test.ts; harmless diagnostic, consistent with reporting the boundary. No action needed; noted for symmetry.

## No Fixes

- Fixture mechanics verified: `git init` + rev-parse assertion in `makeSizeFitCopy` (batch-lane `REPO` resolves to copy); `CLAUDE_PROJECT_DIR` + spec-root env pinned in `pinCopyEnv` and spawn env; `.temp/` placement keeps `node_modules` ancestor resolution and stays gitignored; pad max line 74 < PAGE_USABLE.
- Premise assertions exist for every moved boundary (slot context/render cut, eq `n>=2 && n<PAGE_COUNT`, 3-vs-4 repair candidate pages, singleton > PAGE_COUNT), so the moved tests cannot pass vacuously if the fixture shrinks.
- Unmoved cases verified byte-identical in the diff; `workerUnits()` and the WORKER_UNITS loop still read real shipped frontmatter — real-worker coverage preserved.
- The brief's "two tests" scope extended to the singleton case by rebuttal consensus (measured: same S-boundary); recorded in plan/report.
- Test-Change trailers present on both modified test files with accurate citations.

## Re-check after check.fix (2026-10-05)

Inspected repair delta `6e587c3bc..HEAD`: **empty** — head unchanged, `git status` clean. The merge-check failure was environment-only: `bun install` (411 package dirs, `bun.lock` unchanged) resolved `markdown-it`/`@playwright/test`/`astro` lookup; the leaf worktree had shipped without `node_modules`, the 2026-09-30 missing-deps mechanism on merge checks.

A's component reruns (same checkout, post-install) reproduced green on every previously-red command: `skills:typecheck` 0 errors, `test:render-satellite` 145 pass, `test:renderer-colour` PASS, `test:renderer-expectations` PASS, `test:audit-satellite-network` 14 pass, `test:satellite-content` 258 pass, `test:emdash-kit` 116 pass, `test:variant-parity` parity PASS. Spot-ran `test:render-satellite` log tail and `variant-parity` PASS line in `implementation/report.md`'s table against `/tmp` run logs — consistent.

No code change to re-review; earlier findings stand. `framework:verify` re-runs at merge by protocol. Verdict unchanged: **nits** (N1–N3 above), none gating.
