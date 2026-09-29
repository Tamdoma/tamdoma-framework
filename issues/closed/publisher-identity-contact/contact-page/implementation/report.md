# Implementation report: contact-page

Base: f79182091c11429755a51b822ce6e0030ec5f6c5. Head: 5502ea85a7a57fa9d6093eea90b23caa3b3c0c14.
Mode: delegated, 8 worker briefs in 4 waves plus B-direct repairs. All worker worktrees removed.

## Changed files and reasons

Wave 1 (bf734ac0f, e3759aa86, f74cb113a):
- `arch-differentiate-satellite-anatomy/data/page-mix-tables.json`, `parent-child-rules.json`: contact (1,1,default) and `contact: /` for the three editorial types (C1).
- `arch-differentiate-satellite-anatomy/data/sitemap.schema.json`: optional `noindex`, optional `contact_pair`, `thank_you` enum; version stays 0.1.0 (C1/C3).
- `arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts`: kind admission, `GenerateInput.contact_slug/contact_pair`, thank-you emission nested under contact with noindex (C1/C3).
- `workspaces/seo/satellite-network/lib/satellite-vocabulary.ts`: `thank_you`, `CONTACT_FIELD_PROFILES` (3, each with textarea), `CONTACT_LAYOUTS` (2), `ContactPair`, `contactPairs()` (C3/C5).
- `arch-differentiate-satellite-anatomy/SKILL.md`, byte-freeze fixtures, local-qa contact pool fixture: kind claims and fixtures the new pages require.
- `write-satellite-content/.../content-weaver-contract.ts`, `page-frontmatter.schema.json`: `thank_you` admission (C3).
- `write-satellite-content/data/page-brief.schema.json`: optional `contact_pair`; version stays 1.0.0 (C5).
- `write-satellite-content/subroutines/targeted/page-kind-contact.md`: conditional anatomy on entity_intake (C6).
- `write-satellite-content/subroutines/targeted/page-kind-thank_you.md` (new), `SKILL.md` dispatch row, anatomy fixture: thank-you writing path (C3).
- `arch-discover-page-schema/mapping.json` plus 3 contact and 4 thank-you templates: plain ContactPage/WebPage cells; partner_business untouched (C6).

Wave 2 (a69ddc17e, efc56f6f3, 0dfc40bc0):
- `arch-plan-satellite-network/scripts/network-plan.ts`: peer sitemap pre-scan reserving contact slugs and pairs; config-order draws; `CONTACT_POOL_MISSING`, `CONTACT_POOL_TOO_SMALL`, `CONTACT_PAIRS_EXHAUSTED` halts (C1/C5).
- `arch-discover-providers/scripts/build-pools.ts`: contact pool sized to network sum (C1).
- Planner/pool tests plus stale fixture repairs (missing `google_business_profile`, banned slug, contact observations): suites the new pages require.
- `write-satellite-content/scripts/prepare-briefs.ts`: `contact_pair` join onto contact briefs, initial and update (C5). assemble/verify needed no change (kind-agnostic, verified).
- `dev-render-satellite/templates/context.ts`, `scripts/render-page.ts`, `scripts/site-dist.ts`: `contactUrlPath`, form module (get, no names, thank-you action), noindex meta and sitemap/nav filters, footer link in both variants (C2/C3/C4).
- `dev-render-satellite/scripts/render-sites.ts`, `modules.json`, `renderers/1.2.0/`: version bump and freeze (C7).
- Renderer tests and colour allowlist literals: new-field and version updates.

Wave 3 (95241e61a): kind-parity sweep — subroutine rename to underscores, `schema.schema.json` and `page-kind-anatomies.schema.json` enums, image-bootstrap parity partners, weaver test count, quickref count, batch unit_type mapping, render fixture markdown, frozen mirror sync plus resealed closures, regenerated fixture network (lighthouse floor bump 6 to 7 reseeded draws), re-recorded expectations.

Wave 4 (214e19caa): `dev-render-satellite/test/contact-page-e2e.test.ts` plus fixtures — full-pipeline e2e (C8).

B-direct (b28924123): sanctioned 1.2.0 re-freeze and re-recorded expectations for all four versions (worker recording was stale, see below); `resetRepoRootCache` in repo-paths plus calls in fixture-ctx and the e2e (shared-process root leak, mirrors unmerged operator-photos commit 4f389bc7d); `contact_pair` added to the manifest-vocab debt list beside sibling entries.

Lesson (5502ea85a): `learnings/LESSONS.md` plus `learnings/history/2026-09-29-new-kind-frozen-mirror-sync.md`.

## Commands run with pasted results and artifact paths

- `bun test ./.claude/skills/dev-render-satellite/test/contact-page-e2e.test.ts` — 4 pass, 0 fail, 394 expects. E2E_TEMP_ROOT /tmp/contact-page-e2e-FMGXS5 (kept).
- `bun test ./.claude/skills/dev-render-satellite/test/` — 36 pass, 0 fail, 610 expects.
- `bun run test:renderer-expectations` — all PASS (4 versions reproduce, source reproduces frozen 1.2.0, both scenarios pass).
- `bun run test:satellite-fixture-network` — PASS (determinism 340 files 0 mismatches, contract/boundary/negative/pools pass).
- `bun run hooks:parity` — 17 pass, 0 fail. `bun run contracts:verify` — contracts: ok (pre-existing backlink-portfolio warnings).
- `bun run hooks:selftest` — 1885 pass, 0 fail.
- `bun test ./.claude/skills/write-satellite-content/test/` — 172 pass, 3 fail, identical at base (phase-close effort-pin, pre-existing).
- `bun test ./.claude/skills/design-bootstrap-image-slots/test/` — 17 pass, 17 fail, identical at base (PERSONA_SCHEMA_DRIFT, pre-existing).
- `bun run test:audit-satellite-network` — single failure `cross-leaf enum inventory discovery coverage`, identical at base (pre-existing).

## Base and committed head

Base f79182091, head 5502ea85a. Lane clean. Pre-existing claims above were reproduced on a scratch worktree at base before removal.

## Known limitations

- Short-pool e2e asserts `CONTACT_POOL_TOO_SMALL` from the planner against a truncated built pool; feeding short observations halts earlier at pool build as `POOL_COUNT_INSUFFICIENT` (verified in brief 2: `slug pool contact/default: have 0 need 5`).
- `resetRepoRootCache` duplicates unmerged operator-photos commit 4f389bc7d byte for byte; the later merge absorbs it.
- Old frozen closures (1.0.0-1.1.0) carry synced data mirrors and resealed closure.json files; `render.js` logic untouched in all of them. Old inputs still render old outputs; re-recorded expectations track current fixtures.
- Design-kept limitation: submitted forms send nothing and no inbox exists; correction/removal/privacy requests get silence (QU-O1).
- Scope: newly planned networks; update plans keep existing sitemaps and recorded renderer versions.

## Unverified criteria

None. All nine criteria verified: C1-C7 by unit evidence plus the e2e, C8 by the e2e run above, C9 by parity/contracts/selftest.

## Repair 1 (check.fix round 1)

Before: 5502ea85a7a57fa9d6093eea90b23caa3b3c0c14. After: b1cfd6aa0.
Findings addressed: A/F1, B/F1, B/F2 (contact doc delivery claim and
nonexistent conditional_sections path), B/N1 (e2e title). B/N2 needed no
action (recorded edge). Worker commit 9671607f cherry-picked as b1cfd6aa0;
changed tests rerun on the lane (parity 17 pass, contracts ok). No behavior
change; suites depending on the doc and title are unaffected.
