# Brief U4: fixture content transplant onto the new page draw

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/variant-geometry-u4`
Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-network-simplify/satellite-render/variant-geometry/plan.md` (see N3, N5)

## 1. Goal

Reconcile recorded `04-content` with fresh producer output per plan N5: every sitemap route gets exactly one md, dropped slugs are deleted, manifests rewritten. Unblocks 4-site render e2e (AC5 path) and the later dist rebuild.

## 2. Numbered acceptance criteria

- C1: For each fixture site, a fresh `execNetworkPlan` sitemap and the recorded `04-content/pages/*.md` agree by slug: every route has exactly one md with matching `url_path`; no orphan md remains. New-slug md is transplanted from a dropped-slug body matched by (site, kind), fallback same-site any-kind; frontmatter is rewritten from the sitemap route (slug, title, url_path, meta_description, kind) with deterministic weaver fields; body paragraphs and external links are kept verbatim. Bodies carry no internal links (verified by grep); if one appears, return a mismatch instead of shipping a dangling link.
- C2: Each site's `04-content/weave-manifest.json` covers exactly the sitemap slugs: `pages[]` entries (slug, kind, deterministic generation block with correct `body_sha256`, link rows mirroring the transplanted body's client/dilutor links) and `placed_dilutor_urls[]` rows consistent with bodies. Shapes are copied from existing entries, never invented.
- C3: Every new or rewritten md frontmatter validates against the pipeline's page-frontmatter schema with the same validator the pipeline uses.
- C4: `bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts -t "renders all sites"` passes (4-site render plus audits plus comparison), `bun test ./.claude/skills/dev-render-satellite/test/render-frozen-tight-list.test.ts` passes fully, and the fast unit files (`variant-assignment`, `variant-geometry`, `render-page`) pass. Do not run `record-expectations` (source-drift red until the freeze; B runs it post-freeze).
- C5: The diff touches only `test/fixture-network/sites/*/04-content/**`; scratch scripts stay uncommitted under `.temp/`. No producer, harness, renderer, `07-build`/`07-project`/`08-domain`, or schema changes. The report records the transplant map (new slug <- donor slug) and deletion list.

## 3. Read-first list

- Plan N3, N5; `run-fixture-network.ts` producer exec fns; `fixture-ctx.ts` (`buildFixtureSites`)
- `fixture-network/sites/site-1/04-content/pages/mitman.md` (body pattern: generic paragraphs, external dilutor links, one client link)
- `fixture-network/sites/site-2/04-content/weave-manifest.json` (entry shapes)
- The page-frontmatter schema + its validator (find via the content skill that enforces it)
- Uncommitted reference in this worktree only: `.temp/u3ref/u3-remap.ts` (ref-run + remap approach) and `.temp/u3ref/u3-census.json` (per-site churn census: site-1 clean, site-2 8/8, site-3 16/16, site-4 21/21); adapt or rewrite, never commit
- This skill folder's `ponytail.md`; open the index only for a gap in this list.

## 4. Change list and needed interfaces

Owned paths: `test/fixture-network/sites/*/04-content/**` only. Chunks that must land first: U3's remap (already on lane HEAD). Shared resources: none. Consumed output: U3's census as reference.

Needed interfaces: sitemap route fields (slug, page_kind, url_path, display_title, depth) from a fresh plan run in a scratch root; md frontmatter keys per the schema; manifest entry shapes per existing rows. Join key is slug everywhere.

## 5. Do-not, reasons and exceptions

- Do not touch producers, harness, renderer, schemas, or `07-build`/`07-project`/`08-domain`: this unit is `04-content` data only (dist rebuild is U5). Exception: none.
- Do not invent prose: new bodies come only from same-site transplant donors. Exception: return a mismatch with the slug census if a new slug has no same-site donor.
- Do not hand-edit routes or hashes: the remap script derives them from producer output and file bytes. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Reasons restated: producers are correct, the unit stays data-only, and prose invention needs an explicit decision; the only way past any exclusion is a revised brief from B.

## 6. Ordered steps

1. Reproduce the U3 census in the worktree (fresh ref-run, slug-diff per site) and record the donor map by (site, kind) (C1).
2. Write the scratch transplant script under `.temp/`; run it; verify no internal links in transplanted bodies and frontmatter validates (C1, C3).
3. Rewrite `weave-manifest.json` per site from transplanted bytes; verify hashes and link rows (C2).
4. Run C4 gates; iterate on failures naming `04-content` only (C4).
5. Run section 7 commands; verify `git status` shows only owned paths; commit only them.

Advisory size: fixture files only, under 14 turns; the C4 gates are slow, run each once per iteration.

## 7. Commands

Run in the worktree. First `bun install`. Then with the base exported:

```text
export AKROGON_BASE=172cdc14cff486b9c2025d1d3c31dfb508b5d625
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun test ./.claude/skills/dev-render-satellite/test/variant-assignment.test.ts ./.claude/skills/dev-render-satellite/test/variant-geometry.test.ts ./.claude/skills/dev-render-satellite/test/render-page.test.ts
bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts -t "renders all sites"
bun test ./.claude/skills/dev-render-satellite/test/render-frozen-tight-list.test.ts
```

## 8. Done-when, evidence and report

Done when C1-C5 hold with pasted green C4 gates, the commit touches only owned paths, and the report carries the transplant map, deletion list, and scratch script path (left uncommitted).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
