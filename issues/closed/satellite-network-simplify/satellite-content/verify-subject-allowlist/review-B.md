# Review: verify-subject-allowlist (slot B)

- Base: `67f9c6f64ecdaa0ff577e7197f82fee6f063df53`
- Reviewed head: `cded0abe2a54a0d865073ddc00060a1d05ad637d`
- Scope: 6 files, +242/−11, all under `.claude/skills/write-satellite-content/`. No AREA.md in the diff. Blind review; no peer review read.

## Decisions vs diff

- D1: builder added exactly per spec — merge, Set-dedupe, longest-first sort. Callers in prep and verify use it; no second rule exists.
- D2: `briefJson` is a pure call swap; the removed import's only use was that line.
- D3: `checkPage` resolves brief title → frontmatter title → slug, looks up the sitemap page with `?? {}`, and feeds the per-page list to both the paragraph scan and review `ctx.allowlist`. Site-level construction untouched.
- D4: sitemap pages retained from the already-parsed sitemap; empty map on unreadable input, no new reads.
- D5: both `repairBrief` fallbacks use the builder with their computed titles.
- D7: no finding-code, envelope, assembly, live-replay, or doc change. Design exclusions hold.

## Criteria vs tests

- AC1: D6b run-18-shape test (`Custom Shower Systems And Body Sprays` in paragraph-1) repairs `[]` through the real gate.
- AC2: D6b foreign-name test asserts the exact `unknown_proper_noun: paragraph-2` item; sibling test asserts the finding lands only on the sibling page.
- AC3: D6c asserts `toEqual` between real written brief bytes and an independent recomputation over 4 sites × 8 pages. Titles and sitemap inputs match prep's by construction (brief carries what prep wrote; same sitemap file).
- Tests use temp repos and real scripts; no mocks of the unit under test; literal assertions are finding codes only.
- AC4: targeted suites green (evidence below). The full-dir 4 failures and `framework:verify` lint failure reproduce identically at base per the report's clean-worktree evidence; touched files carry no new lint error (3 → 3, same pre-existing lines).

## Docs

SKILL.md:110 and `repair-paragraphs.md:26` describe only the brief's allowlist and the finding code, whose semantics do not change. One line: no documented behavior changed.

## Verification (rerun at reviewed head)

- `bun test ./.../verify-network.test.ts ./.../prepare-briefs-live-plan.test.ts ./.../prepare-briefs.test.ts` → 64 pass, 0 fail.
- `bun ./.../content-weaver-contract.test.ts` → exit 0, 52 ok.
- Fail-first evidence accepted from the report (temporary revert failed all 3 D6b tests); diff unchanged since.

## Findings

None. No Fix, no Nit.

## Verdict

ready
