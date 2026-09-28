# Plan: appended-page-records

Direct synthesis (debate off). Brief plus locked design (QN-O1, QP-O1) plus live surfaces. Design wins on conflict; none found.

## Read-first

- `docs/reference-index.md`
- `.claude/skills/AREA.md`
- `.claude/workspaces/seo/satellite-network/lib/page-records.ts`
- `.claude/workspaces/seo/satellite-network/lib/pool-paths.ts`
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts`
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`
- `.claude/skills/arch-plan-satellite-network/scripts/schema-mapper.ts`
- `.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts`
- `.claude/skills/write-satellite-publish-cadence/data/drip-suggestions.schema.json`
- `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json`
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts`
- `.claude/skills/write-satellite-content/scripts/update-units.ts`
- `.claude/skills/arch-differentiate-satellite-anatomy/data/parent-child-rules.json`
- `.claude/skills/arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts`
- `learnings/LESSONS.md`

## Decisions

- D1: `new_article` carries `subject`, `title`, `slug`, `group` end to end. TS `UpdateIdea` splits into two variants: `article` has `group: string` (nonempty), `blog_post` has `group: null`. Both add `subject: string` and `slug: string`. `drip-suggestions.schema.json` and `ledger.schema.json` encode the same split with `oneOf` (article requires nonempty group, blog_post requires null group). No other idea kind changes.
- D2: Cadence reads section groups from the same site's `03-ia/sitemap.json`: every `topic_hub` page with a defined `group`, in sitemap order. `run-drip-cadence.ts` `SitemapPage` gains optional `group`. Deterministic drafts set `article.group` to the first such group and `blog_post.group` to null. Missing group on an article draft is a draft error, not a silent null.
- D3: Cadence drafts carry all four fields on both paths. Deterministic `fullBundle` builds `subject` from the source page `subject` when present else its title, `title` keeps the existing `<page title> seasonal guide` pattern, `slug` is `<source slug>-seasonal-guide` (authored, never `slugify(title)`), `group` per D2. Canned `new-article` output must carry the same fields. `new-article.md` prompt bumps to `1.1.0` demanding subject, slug, group. `cycleIdeas` copies all four into `UpdateIdea`.
- D4: Cadence pre-filter stays title-plus-slug over sitemaps only. `seenTitles` gains a parallel `seenSlugs` seeded from every readable sitemap; a draft colliding on folded title or exact slug drops and counts in `titles_dropped_duplicate`. Frozen `page-records.json` and cross-idea scope are enforced authoritatively by the planner (D6), not by cadence.
- D5: Authored slug is authoritative. Delete `slugifyTitle` in `network-plan.ts` and both `slugify(idea.title)` fallbacks in `prepare-briefs.ts` plus `ideaSlug` fallback in `update-units.ts`. Planner records `planned_slug = idea.slug` verbatim. `prepare-briefs.ts` and `update-units.ts` resolve a `new_article` slug as `planned_slug ?? idea.slug` and halt `PREP_SITEMAP_PAGE_MISSING`/equivalent when both are absent (never derive). Dilutor-choice `slugify(cycleId)` uses stay.
- D6: Planner validates each pending `new_article` before recording: synthesize `PageRecord { record_id: idea.slug, subject, title, slug: idea.slug, group: idea.group ?? "", page_kind: "article" | "topic_hub", route_key: "default" }` (blog_post maps to `topic_hub` kind for the check; only subject/title/slug/reserved/smell are read) and call `assertValidPageRecord` with one `loadPoolSmellBans()` per run. Value failure rejects the idea `TITLE_COLLISION` with the check detail. Pool minimums are never checked here. `route_key` is a placeholder, never persisted.
- D7: Collision scope is folded title plus exact slug against (a) every record in `00-network/pools/page-records.json` (drawn or not), (b) every `sitemap.json` page on every config site (affected plus read-only peers, drawn plus appended), (c) every other pending `new_article` in the same cycle. Any hit rejects `TITLE_COLLISION` naming the holder. Replay exemption: an idea whose `idea_id` already holds the identical `slug/title/subject/group` in a deployed `applied` entry skips the collision sets and reuses its `planned_slug`. Whole-plan halt is reserved for D8; collisions never halt the run (criterion 7 "peer title collision halts" is satisfied as an idea-level `TITLE_COLLISION` rejection, preserving the existing route).
- D8: Parent selection is group match, not modulo. For `article`: candidates are the site's drawn pages with `page_kind` equal to the parent rule (`topic_hub`) and `page.group === idea.group`; zero candidates halt `PLAN_IDEA_UNPLACEABLE` with `site_id: idea_id: group <group>`; one or more picks the first in sitemap order. Pages with no persisted `group` never match and are never rewritten. For a parent rule of `/` (partner `blog_post`): parent stays `/`, no group lookup. Delete `emittedKinds`/`drawnKindCounts` modulo. No new section is created.
- D9: Appended `SitemapPage` persists record metadata: `record_id = slug`, `subject = idea.subject`, plus `group = idea.group` for `article` only (`blog_post` omits `group`). No schema change: `sitemap.schema.json` and both TS `SitemapPage` types already carry the three as optional from `page-records`.
- D10: Brief carries subject for appended pages. `prepare-briefs.ts` `fallbackFields` gains a `subject` parameter taken from the `new_article` idea; `sitemapFields` already copies it. `page-brief.schema.json` already has optional `subject`; no change.
- D11: Byte identity: drawn pages, snapshot entries, and peer trees are untouched; `checkDrift` is unchanged; appended pages append after drawn pages in `effectiveIdeas` order; schema/link/slot allocation for appended pages is unchanged.
- D12: E2E lives at `.claude/skills/arch-plan-satellite-network/test/appended-page-records-e2e.test.ts` and reuses the `page-records` fixture network plus one update cycle. It runs real cadence conversion, ledger validation, `runPlan`, and spawned `prepare-briefs.ts` (same env pattern as `page-records-e2e.test.ts`: `CLAUDE_PROJECT_DIR`, `TAMDOMA_TEST_SPEC_ROOT`, `trap()`, symlinked `.claude`, `mkdtemp` under `os.tmpdir()`). Cases: authored slug differing from slugified title survives cadence→ledger→plan→brief; subject reaches sitemap plus brief; article lands under the `topic_hub` with equal group; `blog_post` with `group: null` stays at `/`; one article needs no siblings; absent group halts `PLAN_IDEA_UNPLACEABLE`; peer title collision rejects `TITLE_COLLISION`; replay of a deployed idea succeeds with existing entries unchanged.

## Interfaces

- `UpdateIdea = { kind: "new_article"; idea_id: string; subject: string; title: string; slug: string; page_kind: "article"; group: string; rationale: string } | { kind: "new_article"; idea_id: string; subject: string; title: string; slug: string; page_kind: "blog_post"; group: null; rationale: string } | <refresh|internal_link|outbound_authority|dilutor_refresh unchanged>`
- `NewArticleDraft/Suggestion` add `subject: string; slug: string; group: string | null` with the same article/blog_post split
- `assertValidPageRecord(record: PageRecord, bans: BanFile): void` reused verbatim from `page-records.ts`; planner synthesizes the record per D6
- `RESERVED_SLUGS`, `PageRecord`, `BanFile`, `loadPoolSmellBans` reused, no second list
- `SitemapPage` appended entries set `record_id, subject` always and `group` for article only
- Halts: `PLAN_IDEA_UNPLACEABLE {site_id, idea_id, group}` for no group match or absent group; `TITLE_COLLISION` as idea-level rejection for value/collision failures; existing `PLANNED_SLUG_CONFLICT`, `PLAN_DRIFT` unchanged

## Acceptance criteria

- C1: `new_article` carries subject/title/slug/group through cadence drafts (both paths), suggestion schema, `UpdateIdea`, ledger schema, and planner input; cadence sources section groups per D2; article requires nonempty group, `/`-parent kind requires null group.
- C2: authored slug recorded as `planned_slug` verbatim; `slugifyTitle` and every `slugify(idea.title)` fallback gone; differing-slug fixture keeps its slug through cadence, ledger, plan, brief.
- C3: record-value check enforced per D6; no pool minimums; title/slug collision scope per D7 with replay exemption.
- C4: group-match parenting per D8; unmatchable or absent group halts `PLAN_IDEA_UNPLACEABLE` naming site, idea, group; groupless sections never matched or rewritten; `/` rule keeps `/`; modulo gone; no new section.
- C5: existing routes and sitemap entries byte-identical; drift check passes.
- C6: appended brief carries subject.
- C7: e2e file proves every case in D12; run output under OS temp with command, exit, and path recorded in the implementation report.
- C8: configured `checks` pass.

## Checklist

1. `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` (split `new_article` type) — C1.
2. `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json` (`new_article` oneOf with subject/slug/group split) — C1.
3. `.claude/skills/write-satellite-publish-cadence/data/drip-suggestions.schema.json` (`new_article` oneOf with subject/slug/group split) — C1.
4. `.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts` (sitemap group read, draft fields both paths, slug/title/group per D2–D4, `cycleIdeas` copy, `seenSlugs`) — C1, C2, C3.
5. `.claude/skills/write-satellite-publish-cadence/kit/prompt-templates/new-article.md` (v1.1.0 subject/slug/group demand) — C1.
6. `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` (delete `slugifyTitle`, authored slug record, value check, collision scope plus replay, group-match parenting, persisted metadata) — C2, C3, C4, C5.
7. `.claude/skills/write-satellite-content/scripts/update-units.ts` (delete title fallback, `planned_slug ?? idea.slug`) — C2.
8. `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` (delete title fallbacks, subject-carrying `fallbackFields`) — C2, C6.
9. `.claude/skills/arch-plan-satellite-network/test/appended-page-records-e2e.test.ts` (new, D12 cases) — C7.
10. Update existing `network-plan.test.ts` and cadence/brief fixtures carrying old-shape `new_article` ideas to the split shape — C1, C5.
11. Agent doc `.claude/skills/write-satellite-publish-cadence/subroutines/mapping/suggest-new-article.md`: add subject/slug/group fields and group source.
12. Agent doc `.claude/skills/write-satellite-publish-cadence/kit/quickref.md`: add record fields, group source, slug/title pre-filter.
13. Agent doc `.claude/skills/arch-plan-satellite-network/SKILL.md`: replace slug-derivation and modulo claims with authored slug, value check, collision scope, group-match parenting, and halt wording.
14. Agent doc `.claude/skills/write-satellite-content/SKILL.md` plus any brief subroutine naming slug fallback: replace with authored-slug and subject-carry claims (grep first; if no such claim exists, no edit).
15. Human docs: none mention these surfaces, so none change.
16. Run `bun run hooks:parity && bun run contracts:verify` — C8.

## Docs affected

- Agent doc `write-satellite-publish-cadence/subroutines/mapping/suggest-new-article.md`: add subject/slug/group plus group source.
- Agent doc `write-satellite-publish-cadence/kit/prompt-templates/new-article.md`: demand subject/slug/group (template, versioned).
- Agent doc `write-satellite-publish-cadence/kit/quickref.md`: add record fields and pre-filter.
- Agent doc `arch-plan-satellite-network/SKILL.md`: replace slug/modulo/parenting claims.
- Agent doc `write-satellite-content/SKILL.md` and brief subroutines: update only claims about slug derivation or brief subject (grep first).
- Human docs: none mention these surfaces, so none change.

## Verification

- `bun test ./claude/skills/arch-plan-satellite-network/test/appended-page-records-e2e.test.ts` green; output under `os.tmpdir()` with command, exit, path recorded.
- `bun test ./claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` green (updated shapes).
- `bun test ./claude/skills/write-satellite-content/test/prepare-briefs.test.ts` green if present, else the closest brief/unit suite green.
- `bun run hooks:parity && bun run contracts:verify` green.
- Grep each touched doc for every claim about the changed surface (slugify, modulo, title-from-slug, brief fields, group) so no second stale sentence survives.
- Grep for `slugifyTitle` and `slugify(idea` returns only dilutor-choice `slugify(cycleId)`/`slugify(idea_id)` uses.

## Open limitation

Sections planned before `page-records` carry no persisted `group`, so they can never match an appended article and are never backfilled; such sites keep appending only `/`-parent kinds until replanned.

## Dependencies

None. `page-records` is merged; its record type, check, persisted metadata, and fixture network are available. One implement pass in checklist order.

## Credentials

None. Brief and design name no variable, so no env check runs.

## Implementation notes (2026-09-28)

- Verification paths: plan text typed `./claude/` for `./.claude/`; workers run the dotted path (same class as the 2026-09-13 zero-tests-green lesson).
- D3 refinement: `SitePage` carries `subject` (`sitemap subject ?? display_title`) so deterministic drafts source it without a second sitemap read.
- D2 refinement: the cadence fixture generator adds one `topic_hub` page with a group per site so article drafts have a group source in fixtures.
- D8 refinement: a missing parent rule for the idea kind halts `PLAN_IDEA_UNPLACEABLE` (replaces the old reject path for that case); collisions stay idea-level `TITLE_COLLISION` rejections.

## Repair notes (2026-09-28, check.fix round 1)

- No plan change for A-F1: D7(c) already requires "every other pending `new_article` in the same cycle" across all open sites; the implementation built the pending sets from the single site only. Repair aligns code to plan: pending slug/title sets span every open site in the cycle, rebuilt per site from the live ledger (rejected ideas drop out, recorded-but-pending ideas stay as holders), gathered in config order so exactly one holder per slug/title survives deterministically.
- A-N1 (e2e-local `cycleIdeas`, production group asserts unexercised) is documented as out of scope by the reviewer; no action.
- A-N2 (redundant `as string` in `ideaSlug`) and B-N1 (`PLAN_PEER_INPUT_MISSING` reused for affected-site sitemap reads) are one-line cleanups folded into this repair.
