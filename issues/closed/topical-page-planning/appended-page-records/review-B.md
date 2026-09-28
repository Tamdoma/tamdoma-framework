# Review B: appended-page-records

Base: `22eab2e7aa51c51c25254249c671e26ce530f01e`
Reviewed head: `629de96f58d0525ab3f2d30496ffd564090f2dd2` (matches report; worktree clean)
Debate: no (no positions/rebuttal artifacts expected; judged plan plus design plus diff only)

## Coverage

- D1 split type plus both schemas: implemented verbatim; `oneOf` enforces article-string/blog-null in both files.
- D2 group source: first `topic_hub` group in sitemap order; article with none throws `MISSING_INPUT`; deterministic proof pasted in U2 return.
- D3 drafts: `<slug>-seasonal-guide` concatenation, subject from source page, prompt v1.1.0; stale canned hash file renamed, not orphaned.
- D4 pre-filter: `seenSlugs` beside `seenTitles`, T2b proves the slug arm with exact deterministic count.
- D5 authored slug: `slugifyTitle` zero hits repo-wide; `slugify(idea.title` zero hits; only dilutor-choice `slugify(idea.idea_id)`/`slugify(ideaId)` remain.
- D6 value check: synthesized record plus single `loadPoolSmellBans()` per run; `PageRecordError` maps to `TITLE_COLLISION`; no minimums anywhere in the planner.
- D7 sweep: pool records plus every config-site pre-run sitemap plus pending ideas, folded title plus exact slug; replay requires identical idea_id/slug/title/subject/group and reuses `planned_slug`; emitted dedup by slug prevents double pages. Same-slug pending pairs resolve deterministically (later records, earlier rejects).
- D8 parenting: modulo deleted; group `find` picks first in sitemap order; groupless pages (`undefined`) can never equal a string group; `/` keeps `/`; missing rule halts per implementation note.
- D9 metadata: `record_id`/`subject` always, `group` article-only; no schema change needed.
- D10 brief subject: `fallbackFields` subject param from the idea; live-plan suite green.
- D11 identity: `checkDrift` untouched (no hunks); page-records-e2e regression 7 pass.
- D12 e2e: 3 tests, real chain, runtime-read hub group, last-hub selection in unit test proves match-not-position.
- Design exclusions hold: no section creation path exists (halt instead); no mutation of drawn/snapshot/groupless entries.

## Docs and areas

- No `AREA.md` in the 53-file diff; no area-file check applies.
- Changed behaviors all have updated pages with claims verified literal against code: both `PLAN_IDEA_UNPLACEABLE` shapes, the `TITLE_COLLISION` detail shape, group source, split rule, persisted fields.
- Content docs: no slug-derivation claim exists (U6 grep proof stands); page-kind docs already list `subject`, matching new brief behavior. No documented behavior changed there.

## Verification (rerun as reviewer)

- `bun run hooks:parity`: 17 pass, 0 fail.
- `bun run contracts:verify`: `contracts: ok` (pre-existing backlink-portfolio warnings only).
- `bun test ./.claude/skills/arch-plan-satellite-network/test/appended-page-records-e2e.test.ts`: 3 pass, 46 expects.
- Report command/exit/path evidence is complete and matches the rerun.

## Findings

- N1 (Nit): the D7 sweep reads affected sites' pre-run sitemaps with the `PLAN_PEER_INPUT_MISSING` code (`network-plan.ts`, collision-set loop). A corrupt pre-run affected sitemap would report as peer input missing and misdirect debugging. Reason for Nit: wrong-code-on-corrupt-input is diagnosis-only, unreachable in any test, and does not change behavior.

## Verdict

`nits` — one diagnosis-only Nit, no Fix. Ready to merge.
