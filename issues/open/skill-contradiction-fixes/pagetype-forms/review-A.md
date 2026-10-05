# review-A: pagetype-forms

Base: `e612d10ee07104ad28aa51abe8a1a6520b4dad76` · Reviewed head: `7ebbb01e4` (commits `27f86b41`, `45ad9be8`, `7ebbb01e`)

Debate was off (`debate: no`), so no positions/rebuttals to weigh; judged against plan D1–D7, brief done-criteria 1–3, design exclusions, and live consumers.

## Verification evidence (re-run by this seat at head)

- DC1: `grep -nE '\| *[a-z]+(-[a-z]+)+ *\| *("| -)'` over the five templates → zero matches. Pairwise diff check: all 35 new pageType cells equal their row TYPE (`SOLUTION`×8, `RESOURCE`×6, `CATEGORY`×4+`COLLECTION`×2, `FUNCTIONAL`×3, `PRODUCT`×2, `INDUSTRY`×2, `LOCATION`×2, `SERVICE-AREA`×2, `SERVICE`×2, `BUYING-GUIDE`×1, `COMPARISON`×1). `HOME | CUSTOM` ×5, `SERVICE | SERVICE` ×2 preserved. Contracts.md pageType contract and SKILL.md Step 3.5 untouched (correct — already target form, and SKILL.md's table is machine-parsed by `render-ready-core.ts`).
- DC2: `extract-unit-specs.md` Step 4 table rebuilt as `IA TYPE` + `URL or slug` with URL-keyed rows binding first (`/about/`, `/contact/`, `/privacy/`,`/terms/`, `/pricing/` → one unit_type each; `/case-studies/*` disambiguates `case-study-page` inside `RESOURCE`). Stale-key grep over the table region → zero. Old keys all covered: `cart,checkout,account,wishlist,order-*` → TYPE `FUNCTIONAL`; `blog-*`/`vs-*`/`guide-*` absorbed into `RESOURCE`/`COMPARISON`/`BUYING-GUIDE` TYPEs.
- DC3: `grep -nE '\| *`?HOME`? *\|'` on `page-assembly.md` → zero; `src/pages/index.astro` keyed on `url` `/` (the derivable TYPE HOME identity since the locked `pages[]` row has no TYPE field); other rows keyed by `pageType`.
- Checks: parity 17/17, contracts `ok`, selftest, `test:ecommerce-coverage`, `test:canonical-section-coherence`, `test:extract-template-family` — green at head and at base (base run at `e612d10ee` in detached worktree with `bun install`; an earlier attempt failed on missing `node_modules`, environment artifact, not content).
- Exclusions held: `extract-unit-specs.md:198` trigger sentence byte-identical; `handoff-schema.md` unchanged; no design-create-components edit; no test/fixture changes (no `Test-Change:` trailers needed; none present).
- Diff touches 7 files, all owned. No AREA.md or doc pointer affected; consumers (`page-planner.md`, `verify-ecommerce-coverage.ts` canonical uppercasing, `verify-stem-sampling.ts` stem grouping) remain consistent.

## Nits

- N1: PLB/SAB templates assign TYPE `CUSTOM` to About/Contact rows while b2b/b2c/ecommerce and contracts.md's emoji legend use `SECONDARY` — a TYPE-column contradiction. Deferred because it is outside this leaf's C10 scope (pageType column only) and has no consequence today: the new URL-keyed rows resolve About/Contact to `core-about`/`core-contact` under either TYPE. Recorded as seed S1 in `implementation/report.md`. Promoted to a Fix only if a consumer that keys on TYPE (not URL) is shown to misbehave.
- N2: `page-assembly.md` :173 and :374 enumerate "HOME, CUSTOM, and named-template pages", mixing TYPE `HOME` into a pageType-adjacent list. Wording ambiguity only — the enumerated pages are the fidelity gate's intended scope and behavior is unchanged. Recorded as seed S3. Promote if a reader treats it as a pageType value list.
- N3: `CUSTOM`/`SECONDARY` pages at non-enumerated URLs (`/careers/`, `/help/`, `/shipping/`, `/returns/`) map to no unit_type — identical hole under the old table (no `secondary`/`utility` unit_type exists). Predates the leaf; recorded as seed S4. Promote if a real IA run needs a spec for such a page.
- N4: `SERVICE-AREA-COMBO` (and `SERVICE-LOCATION`) now map to `service-page`; the old `service-area-*` token could plausibly have meant `location-page` for combos, but that token was never reliably emitted (IA wrote `SERVICE-AREA`/`SERVICE-LOCATION`/`SERVICE-AREA-COMBO` or lowercase `*-page` forms, not `service-area-*` unit ids), so no regression. Consistent with `SERVICE-LOCATION` → `service-page`.
- N5: the design's "one commit per row" granularity was split into three commits by owned surface rather than one C10 commit; all C10 occurrences are covered atomically within each surface, so the fix remains reviewable and revertable per file. Judgment call, no consequence.

## Fix findings

None. No wrong behavior, broken contract, or maintainability defect with a concrete consequence today; no missing test blocks a criterion (prose-only changes, existing checks green at base and head); no operator actions needed.

Verdict: **nits**

## Re-check after check.fix (2026-10-05, slot A)

Prior reviewed head `7ebbb01e4` → rebased head `a27b2f66c` on `origin/main` `47c35cf9` (range-diff verified equal by B's merge record). check.fix made **zero code commits** — the repair was `bun install` restoring `markdown-it`/`typescript` into the leaf worktree's stale `node_modules` after the rebase.

Evidence:

- All ten previously-red commands rerun green at `a27b2f66c`: `skills:typecheck`, `test:render-satellite`, `test:renderer-colour`, `test:renderer-expectations`, `test:audit-satellite-network`, `test:satellite-content`, `test:cf-workers-deploy` (F2's EPIPE gone), `test:emdash-kit` (F4 typescript gone), `test:e2e:emdash-kit` (F5 gone), `test:mpa-navigation` (F6 gone). Logs: `$TMPDIR/pagetype-verify2/{deps,rest}.log`.
- `bun run framework:verify:fast` (the runner context where F1 appeared) → exit 0, including `skills:typecheck`, `hooks:parity`, `hooks:selftest`, `contracts:verify`, lint and secret-env validators. Log: `$TMPDIR/pagetype-verify2/fast.log`.
- `git status` clean; diff since B's reviewed head is nil, so no new-defect surface exists for the blocking rule.

No new findings. Earlier N1–N5 stand. Verdict unchanged: **nits**.
