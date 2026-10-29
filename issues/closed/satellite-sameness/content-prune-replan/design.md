# Design: content-prune-replan

## Binding decisions, verbatim

### sameness-rules (issues/chart/satellite-sameness/forks/sameness-rules.md)

#### Taken

A's picks under autopilot, 2026-10-28. Not operator words.

5. #468: content-prep removes bodies, pages, evidence, page briefs and briefs/repairs for every slug outside the keep-set before the writing round. The keep-set is every slug in the site's current 03-ia/sitemap.json plus pending update-page slugs, never inferred from emitted briefs or selected manifest units (B). Choice files keep their current handling. Removal is idempotent and runs on resume too, after all authoritative inputs validate (B). finalize-network.ts slugOrder drops the `extras` append. Reason: one removal point fixes manifest, review inventory and renderer orphan halt together. Rejected: finalize-only filtering. Dissent: none.

Split: six parallel leaves under one issue `satellite-sameness`, no blocked-by. Recorded only: #462 re-plans change QA slugs, which makes #468 matter more once #462 lands; not a code dependency (C).

Ownership here: item 5. Excluded: items 1 (qa-disjoint-draws), 2 (anchor-visible-target), 3 (reader-focused-copy), 4 (copy-repair-limit), 6 (contact-form-profiles).

#### Corrections after leaf review (A, 2026-10-28; slots/leaf-review-B.md, leaf-review-C.md, final-check-B.md, final-check-C.md, final-check-2-B.md, final-check-2-C.md; record slots/final-shape.md)

- Item 5 (B,C,A): prep keeps regenerating the briefs it selects; keep-set authority is the sitemap plus pending non-rejected `new_article` effective slugs (`planned_slug ?? idea.slug`) from ledger update state, after rejection resolution, computed by one function for prep and finalize; finalize's uncommitted-evidence assembly and refusal collection admit only the keep-set; finalize orders sitemap pages, then pending non-sitemap slugs sorted; a first build with no weave manifest prunes normally.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

- Bug fix: criteria 1 and 5 are shown red on the base and green after.
- Criteria 2, 3, 4 and 6 are the consequential negatives written now: what must not be deleted.
- Smallest real boundary: prepare-briefs.ts and finalize-network.ts run on a temporary network directory in the existing write-satellite-content tests (reached by test:satellite-network or the content suite in framework:verify:rest-d); no new runner.
- No model or outside call.

## Leaf architecture

Owned surfaces: `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` (removal step before brief writes, beside the existing choiceDeletes, after pending-idea resolution); `.claude/skills/write-satellite-content/scripts/finalize-network.ts` (B,C: the uncommitted-evidence assembly loop and loadSite admit only keep-set slugs, so stale evidence is neither assembled nor collected into refusals; slugOrder lists sitemap order, then pending new_article slugs not yet in the sitemap sorted by slug, and no other `extras` (C)). (A) Prep and finalize compute the keep-set with one shared function, not two copies.

State changed and its consumers: after prep, the per-slug files in `04-content/{bodies,pages,evidence,briefs,briefs/repairs}` match the keep-set. Consumers: finalize-network.ts loadSite and its uncommitted-evidence assembly loop (stale evidence without a generation stamp must not be assembled), write-review-copy check-review-edit.ts record (scans bodies and pages; its page_missing invariant stays unchanged), dev-render-satellite site-dist.ts collectSources (CONTENT_ORPHANED stays). Keep-set authority (B, C; verified A 2026-10-28 in prepare-briefs.ts pending-idea resolution, network-plan.ts appended pages and prepare-briefs.test.ts "new_article brief uses the authored slug, records planned_slug and carries subject"): current `03-ia/sitemap.json` slugs, plus for each pending `new_article` idea in the ledger update state its effective slug `planned_slug ?? idea.slug`, minus ideas the same run rejects (rejection resolution runs before pruning). Network-plan normally appends these pages to the sitemap; prep also supports a pending idea network-plan has not yet planned, and that content must survive until a re-plan appends it. Refresh and internal-link ideas name existing sitemap pages and add nothing. Recorded limit: a page whose idea is applied but never appended to the sitemap leaves the keep-set and is pruned at the next prep; the renderer already refuses such a page (CONTENT_ORPHANED). The weave manifest and `_content-manifest.yaml` are not membership authority. Repair briefs are `briefs/repairs/<slug>.json` (verify-network.ts writes them per bucket slug, B). Choice briefs keep their existing handling.

Exclusions: check-review-edit.ts is unchanged; the renderer's orphan refusal is unchanged; QA draw changes belong to qa-disjoint-draws.
