# Re-open lean-tests cut rule (slot C)

Measurements run read-only against `origin/main` (`3b481fb0de`) vs pre-cut `a68771f027` (`issues/open/lean-tests/test-cuts/scripted-class-cut/implementation/classifier-table.json`) and `akrogon status` (2026-12-05).

## Measurements

- **M1 · Baseline and merged yield:** Pre-cut `a68771f027`: **1,000 files, 407,062 lines, 12,847 cases**. Today on `origin/main` (`3b481fb0de`): **969 files, 401,204 lines, 12,556 cases** — net **−31 files (−3.1%), −5,858 lines (−1.4%), −291 cases (−2.3%)**. `satellite-render-test-audit` (`report.md` `## Outcome` & `## check.fix A`): **95 of 989 live cases deleted (9.6%), 0 whole files deleted, 10h 42m total** (`akrogon status`), with only **1 objection reversal** across 101 deletes. Combined across all 4 merged per-case audits (`emdash`, `satellite-plan`, `satellite-chain`, `satellite-render`): **293 of 3,294 cases deleted (8.9%), 2 whole files of 274 audited (0.7%), 30h 39m wall time**. By contrast `scripted-class-cut` cut **35 whole files in 13 min** implement (51m total).
- **M2 · Protected classes & locked waits on `origin/main` (mutually exclusive):**
  - Catchers (`C`-flagged in audit designs, excl. spines/replays): **35 files, 40,189 lines, 1,064 cases** (only **13** risk-flagged; **22** are ordinary non-risk helpers).
  - Kept spines (13 live; +1 pending `technical-seo-spine`): **13 files, 19,901 lines, 480 cases**.
  - Walk-control replays (incl. `unit-outcome-spine.test.ts`): **21 files, 12,101 lines, 286 cases**.
  - Step-bench: **3 test files** (`bench-{parallel,scan-version,tally}.test.ts`, **705 lines, 21 cases**) + 3 shared non-test helpers (`session-trace.ts`, `capture-seo-planning.ts`, `capture-website.ts`).
  - Renderer sweep: **2 test files** (`record-expectations.test.ts`, `site-address-binding.test.ts`, **609 lines, 14 cases**) + 869 tracked files under `.claude/skills/dev-render-satellite/renderers/` (gated by `renderer-sweep-trigger`).
  - Locked `2a` waits: **146 walk-control hook unit files** (86,641L, 2,550c -> `lean-walk-control`); **12 N1-pending blueprint files** (4,336L, 138c -> N1).
- **M3 · Remaining 736 auditable files on `origin/main`:** `emdash` **96** (29,634L, 1,138c; N1 candidate); `risk_path` **107** (39,664L, 1,465c); `risk_text`-only **110** (61,999L, 1,843c); non-risk unit/helper **424** (105,425L, 3,557c). *(Total 969 files.)*
- **M4 · Script-class 10-file seeded samples (seed=42, non-protected non-risk pool on `origin/main`):**
  - *Rejected (>2/10 false deletes):* every-case criterion-named (19f, 5,333L: **6/10 false** — real behavior in `mockup-bundle`, `contracts-verify`, `export-tool`, `find-repeated-passages`, `topic-ownership`, `prepare-briefs-live-plan`); byte-freeze/verbatim outside `renderers/` (77f, 36,593L: **7/10 false** — real integrity/media tests); churn >=5 in 30d non-R/non-C (60f, 34,289L: **5/10 false** — active features like `first-boot`, `image-slot-assignment`); all `rel_code` inside kept-spine import closure (82f, 16,305L: **5/10 false** — failure paths spines omit); capture/harness tests (28f, 6,431L: **4/10 false**).
  - *Accepted (`<= 2/10` false deletes):* **K1** doc/prompt/CSS/context-wording pins (9f after excluding `paths.test.ts` & `capture`, 1,288L, **0/9 false**); **K2** one-leaf committed-recording/transcript proofs outside spines/replays/`technical-seo`/`context-delivery` (18f after excluding staging/cadence/body-binding, ~4,400L, **<= 2/10 false**); **K3** zero-code-import retired-surface absence pins (4f: `no-design-blocked-surface`, `thin-docs`, `framing-route-removal`, `humanizer-retirement`, ~380L, **0/4 false**); **K4** historical proof tests left tracked under `issues/closed/` (2f: `review-B-attempt-proof.test.ts`, `review-B-commit-disabled-proof.test.ts`, 2,106L, **0/2 false**). Total clean script harvest: **~33 whole files (~8,200L, ~310c)**.
- **M5 · Verify timing baseline:** Merge verify median **447s**, p90 **723s** (`issues/chart/lean-tests/slots/map-merged.md` `## Agreed facts`); `hooks:selftest` sums **382.7s** over 299 files (`.claude/hooks/selftest-timings.json`); `emdash` conversion **19.3m**, kit **4.3m** (`emdash-test-audit/implementation/report.md`).

---

## Answers

### Q1 · Burden of proof — Pick `(a)` Flip it, decided whole-file first

Flip the default so **deletion is the default and keeping requires a 1-line keep reason**. Judge **whole files first**, not case-by-case: a test file stays only if its keep reason names **(1) a critical-path boundary** — N3 protection (secrets, permissions, client-original writes, public leaks), money/spend/domain-purchase, external deploy/DNS/API contracts, data-loss/atomicity, or lint/type/schema/verifier contracts — or **(2) a kept E2E spine / locked infrastructure test** (step-bench, gated renderer-sweep, `2a` waits). Every other file (internal helper unit tests, one-leaf regression files, recording proofs, doc pins) is deleted whole-file.

**Why not `(b)`:** Keeping the default with cheaper proofs still forces agents to justify every delete and keeps ~85% of internal helper unit tests (M1, M3).

**How a wrong delete is caught afterwards:** (1) the 14 kept E2E spines + `framework:verify:cheap` (lint/typecheck/contracts); (2) if a real bug later escapes in a leaf or consumer, `git show` restores the exact deleted test in minutes. One occasional `git restore` is orders of magnitude cheaper than 30+ hours of audit theater.

### Q2 · Proof per delete — Reviewer judgment; plants only for risk/N3

- **Drop planted defects and second-agent objection waves on all non-risk files.** `satellite-render-test-audit` ran 5 objection passes and plants over 101 deletes and reversed **1** case in **10h 42m** (M1); `satellite-plan` O1 reversed **0/13**.
- **Keep a single planted-defect proof ONLY when deleting a risk/N3 protection case** (and remember N3 negatives are untouched until the operator answers N3).
- **Workflow per leaf:** One worker produces a file-level keep-list (`file -> keep reason | DELETE`), executes whole-file deletes + package wiring, and slot B reviews the keep-list diff in one pass.

### Q3 · Protected classes (sizes in M2)

1. **Catchers (35f, 40,189L, 1,064c): UNPROTECT -> audit under Q1a.** Only 13/35 are risk-flagged; 22/35 are ordinary internal helpers (`batch-scratch`, `landing-label-coverage`, `effort-guard-export`) that broke once during a refactor. Past red != critical path.
2. **Kept spines (13f + `technical-seo-spine` = 14f, 19,901L, 480c): STAY PROTECTED.** They are the fast headless E2E floor (eleventh-message signpost) and were already trimmed.
3. **Walk-control replays (21f, 12,101L, 286c): AUDIT under Q1a / hand to `lean-walk-control`.** Keep `unit-outcome-spine.test.ts` and core walk replays until chart 5 replaces them with one walk spine; cut one-off replays (`replay-no-design`, `satellite-replay-fetch-trap`) now.
4. **Step-bench (3 test files 705L + 3 shared helpers): STAY PROTECTED** (locked constraint; tiny).
5. **Renderer sweep (2 test files 609L + 52 frozen `renderers/`): STAY PROTECTED** (already gated off normal merges by `renderer-sweep-trigger`; tiny test code).

### Q4 · More script-decided classes (watch O3)

All four example shapes failed the 10-file `<=2` bar (M4: 5–7/10 false deletes). Clean script predicates safely harvest only **~33 more whole files (~8.2k lines)** in one 15-minute pass (**K1** doc/prompt/CSS/context pins 9f, **K2** one-leaf committed-recording proofs 18f, **K3** zero-code-import retired-surface absence pins 4f, **K4** `issues/closed/` proof tests 2f). **Implication:** script classes alone cannot deliver a small suite because the bulk of the remaining 534 non-risk / `risk_text`-only files (M3) are real unit tests of internal helpers — only **Q1a** removes them.

### Q5 · Speed and size goals (N2)

Replace "No speed goal" with **two soft review budgets** (never flaky CI timeouts):
1. **Audit cap: 60 minutes implement per leaf** (forces whole-file Q1a triage instead of 5–10h per-case archaeology).
2. **Suite target: <= 200 test files (~60–80k lines) post-walk-control/N1, and `framework:verify` median <= 90s (p90 <= 120s)** (from 447s/723s today, M5).

### Q6 · Running, planning, and merged leaves

- **4 in implement (`akrogon status`):**
  - **`hook-guard-test-audit` (0h 28m):** **STOP NOW** (`akrogon stop`); barely started and waits for `lean-check-classes` skip list (`classes` `4a`), then re-brief under Q1a.
  - **`satellite-content` (6h 34m), `deploy` (5h 14m), `site-build` (4h 56m):** **STOP and salvage** if not already in final verify/check.fix — keep committed A5 flake cause fixes, drop remaining per-case verdict/plant waves, and re-run as fast 45-min Q1a whole-file passes.
- **3 in `plan.synthesis` (`hook-cli`, `hook-lane`, `shared-workflow` — 243f, 69.9kL):** **RE-BRIEF under Q1a before implementing** (saves ~20h).
- **4 merged per-case audits (`emdash`, `satellite-plan`, `satellite-chain`, `satellite-render` — 272 surviving files, 94.7kL):** **YES — one fast Q1a second pass** (1–2 leaves, <= 60 min each) over the 176 non-emdash files; leave `emdash`'s 96 files untouched until N1 decides whether emdash is removed whole.

### Q7 · How far can it go (from `origin/main` `3b481fb0de`)

- **Today:** **969 files | 401,204 lines | 12,556 cases | verify median ~447s (p90 ~723s)** (M1, M5).
- **End of `lean-tests` (under Q1a + Q3 + Q4, keeping locked `2a` waits & `emdash` pending N1):** ~530–570 whole files deleted from the 736 auditable + 35 catcher + 11 non-core replay pool -> **~340–380 files | ~175–195k lines | ~5,000–5,600 cases | verify median ~150–190s** (~95–120s if `emdash` moves/cuts).
- **Steady state (after `lean-walk-control` replaces 146 walk-hook files + replays with 1 walk spine, `lean-check-classes` drops cut-check tests, and N1 resolves `emdash` + 12 N1 files):** **~135–175 files | ~55–75k lines (−81% to −86%) | ~1,800–2,400 cases | verify median ~60–90s** (15 E2E spines + ~110–145 critical-path/N3/contract files + 3 step-bench + 2 gated renderer-sweep).

---

## Sources (2026-08 to 2026-12, new vs `slots/research-regrowth.md`)

- **S1 · Matteo Vaccari (MartinFowler.com), *"Tests as data: ensuring AI-generated code does what we want"*, 2026-11-11, `https://martinfowler.com/articles/tests-as-data/`:**
  > "(1) when AI writes the code, developers become its customers; (2) therefore customer tests, not developer tests, become the primary contract between humans and AI; (3) moving that contract into test data rather than test code makes it easier to protect it from unexpected modifications by coding agents."
- **S2 · Yutong Cheng, Wei Cheng, Wenchao Yu, Dawei Zhou, Haifeng Chen, *"Small but Mighty: Test Suites as Improvement Signals for Self-Evolving Agents"*, 2026-10-11, `https://arxiv.org/abs/2610.15964`:**
  > "Used as the improvement signal of a self-evolving agent, it rejects 59.9% of behavior-changing rewrites against 25.3% for the repository's tests, at a 4.0% false-alarm rate and 3.5 s per decision."
