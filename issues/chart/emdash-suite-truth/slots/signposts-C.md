# Signposts review — slot C

## 1. Facts in A's findings that are wrong (HEAD `01b06a57e2`)

1. **Five of seven Chart 1 reports are already resolved on `main`**, invalidating Chart 1's stated scope and Draft Q2/Q4 premises:
   - `#943`, `#944`, `#946`, and the Croatian `Blokovi` half of `#942`/`#945` are **green on HEAD** (`bun test --isolate` on `unit/block-mapping.test.ts` 16/16 pass; `build-seed.test.ts` 19/19 pass). Fixed by `666e0afe8f` (`.claude/skills/_shared/schemas/section-shape-contract.ts`, `.claude/skills/dev-build-astro/kit/emdash/block-map.json`, `labels/hr.json:7`).
   - `#942`'s English arm (`acceptance-labels.test.ts:70`) was fixed by `28a0a570b4` and passes; only Croatian line 88 (`"Tekst"` vs `"Sadržaj"`) still fails across `#942`–`#946`.
   - `#947` (astro-island `uid` + hashed asset paths) is **already implemented** by `b9f25bd1b7` (`.claude/skills/dev-build-emdash/scripts/lib/normalize.ts:9,120-121`; `scripts/lib/compare.ts:14,25`).
   - `#941` (`spine.test.ts` crawl-compare headings mismatch) **no longer reproduces**: `emdash-compare` passes (`0.0s`), while `spine.test.ts:99` now fails later at `run-gates` -> `script-execution` (`SCRIPT_EXECUTION_FAILED: containerGlobal=false loaderRequest=false`, `consent_update` dispatch).
2. **Unreached test count & lane overlap**: walking `framework:verify` in `package.json` properly (including dir args without trailing slash like `test:emdash-fleet`) gives **93/922** unreached `*.test.ts` (55 in `dev-build-emdash/test/`, 38 elsewhere), not ~117. Also `test:emdash-conversion` (`package.json:67`) runs all 59 files in `dev-build-emdash/test/`, overlapping already-verified `test:static-parity` (`rest-c`) and `test:emdash-routes` (`rest-d`) and pulling in ~60s browser-backed `spine.test.ts`.
3. **Chart 2 `#949` blast radius**: `deploy-handoff.schema.json` forbids `workspace` on `site_up` (`:103`) and `bring_up` (`:122`) too, not only `go_live` (`:143`); `cast-draft-changelog` and `dev-lens-connector` also have closed handoff schemas.

## 2. Missed signposts-level angles

- **M1 — Stale-intake reconciliation & newly surfaced reds**:
  - *M1a (recommended)*: Close already-fixed reports (`#943`, `#944`, `#946`, `#947`, fixed halves of `#942`/`#945`) with commit + HEAD test evidence, shrink Chart 1 to line 88 + verify-loop closure, and split the unrelated `spine.test.ts` `script-execution` failure into its own verified seed/fork.
  - *M1b*: Keep all seven tickets open inside Chart 1 and absorb the new `script-execution` failure too.
  - *Steers*: Chart 1 size/purpose, chart order (Q4), and intake-reproduction discipline across all charts.
- **M2 — Closing the orphan-test loop without bloating verify**:
  - *M2a (recommended)*: Assign every fast EmDash test file to one non-overlapping lane (de-duplicating `test:emdash-conversion` vs `static-parity`/`emdash-routes`/`emdash-launch`), keep slow browser/spine suites in an explicit slow tier, and add a cheap manifest-reachability guard in `framework:verify:cheap` (with explicit allowlist for slow/replay tests) so unrun test stocks cannot recur silently.
  - *M2b*: Add EmDash scripts to `rest-*` by hand with no structural guard.
  - *Steers*: Q1 scope, `package.json` lane architecture, and whether the `emdash-base-red` recurrence loop actually closes.
- **M3 — Single owning boundary vs per-consumer workarounds (charts 2 & 3)**:
  - Draft Q3 ("remove second copy") fits label/doc copies, but `#949`, `#951`, `#952` are boundary/feedback bugs, not duplicate copies.
  - *M3a (recommended)*: Fix the owning producer/state transition so the failure class ends — resolver stops unconditionally stuffing `--workspace` into `inputs` (separate interpolation from schema-owned `inputs`), `record-design-step.ts` derives network from `--handoff` (removing the redundant `--network` flag instead of only editing `SKILL.md`), `design-prep.ts`/`republish.ts` scope repair allowance to the active update cycle, `seo-spider` derives `ok`/`status` from crawl HTTP outcomes plus a VPS DNS check.
  - *M3b*: Patch each consumer/doc locally (widen `go_live` schema, add `--network` to `SKILL.md`, add bypass flag for `#951`).
  - *Steers*: Design picks across `#949`, `#950`, `#951`, `#952` and codebase complexity trajectory.

## 3. Picks on Draft Q1–Q6

- **Q1**: **1a + M2a** — close the EmDash verify loop and add a cheap orphan-test guard; do not blindly fold the 38 non-EmDash proof/replay tests in without classifying them.
- **Q2**: **Remove** — moot and evidence-settleable: `666e0afe8f` already fixed the product contract for `#943`/`#944`/`#946` to preserve real client shapes; the lone remaining assertion (`acceptance-labels.test.ts:88`) is settled by `hr.json` (`content: "Sadržaj"`) and `28a0a570b4`.
- **Q3**: **3a + M3a** — keep single-source derivation where copies exist, and generalize to owning-boundary fixes for `#949`–`#952`.
- **Q4**: **4b (modified)** — fast-close Chart 1's already-fixed reports, then run `small-contract-fixes` (`#949` breaks every blueprint go-live today; `#952` fakes preflight/pull pass) and `satellite-design-repair` (`#950`, `#951`) ahead of deeper verify-lane/spine work.
- **Q5**: **5a** — local deterministic proofs + mocked SSH/fixtures cover every remaining defect with zero live blast radius.
- **Q6**: **6a** — delete redundant/dead assertions and deduplicate overlapping `package.json` EmDash test scripts.
