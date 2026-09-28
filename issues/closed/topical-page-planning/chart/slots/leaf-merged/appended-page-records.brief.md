# Brief: appended-page-records

## What
An article added in a later update cycle carries the same kind of record as a planned page (subject, title, slug, section group). The planner files it under the existing section whose group matches, or reports it unplaceable. Published pages never move.

## Why
Appended articles pick their parent by rotation: `arch-plan-satellite-network/scripts/network-plan.ts:284-315` uses `ordinal % candidates.length`. New-article ideas carry only title, kind and rationale (`write-satellite-publish-cadence/scripts/run-drip-cadence.ts:458`), the draft producer invents titles like "<page title> seasonal guide" (`:596-627`) (C), and slugs are derived from titles in three places: `network-plan.ts:178` `slugifyTitle`, `write-satellite-content/scripts/prepare-briefs.ts:333,342` and `update-units.ts:44,51` (both). The operator chose to cover later cycles (QN-O1).

## Credentials
None. All proof runs offline on fixtures.

## Done-criteria
1. (B) A `new_article` idea carries `subject`, `title`, `slug` and `group` through cadence draft generation (canned and deterministic paths), suggestion validation (`write-satellite-publish-cadence/data/drip-suggestions.schema.json`), conversion to `UpdateIdea` (`.claude/workspaces/seo/satellite-network/lib/update-cycle.ts`), ledger validation (`.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json:831-854`) and planner input. Cadence receives the site's existing section groups. (B) An `article` requires a nonempty `group`. A kind whose parent rule is `/` has `group: null`, and the schemas and types encode that split.
2. (B) The authored slug is authoritative. Planning records it as `planned_slug`. `slugifyTitle` and every `slugify(idea.title)` fallback go. A fixture whose slug differs from its slugified title keeps its slug through cadence, ledger, plan and brief.
3. The idea passes the record-value check from `page-records`. Pool minimums do not apply to a single idea (B). (C) Its title and slug must not equal any frozen record, drawn or not, any page on any site including read-only peers, or any other pending idea. (B) A replay of the same accepted idea keeps its record and is not a collision (`update-cycle.ts:137-140`).
4. An `article` files under the existing `topic_hub` of that site whose persisted `group` matches. No match halts `PLAN_IDEA_UNPLACEABLE` naming the site, idea and group. A section without a persisted group (planned before `page-records`) is never matched or rewritten. (B) A kind whose parent rule is `/`, such as a partner site's `blog_post`, keeps `/` as its parent. The modulo pick goes. No new section is created.
5. Existing routes and sitemap entries stay byte-identical, and the drift check at `network-plan.ts:360-369` still passes.
6. The appended page's brief carries the subject.
7. (B) `bun test .claude/skills/arch-plan-satellite-network/test/appended-page-records-e2e.test.ts` runs cadence suggestion conversion, ledger validation, planning and brief preparation on one update cycle of the `page-records` e2e fixture network. It proves the authored slug and subject survive, the matching section is chosen, a blog post with `group: null` stays at `/`, one appended article needs no sibling records, an absent group halts, a peer title collision halts, and replaying a deployed idea succeeds with existing entries unchanged. Run output is saved under the OS temp directory and the implementation report records the command, exit result and path.
8. The configured `checks` commands from `issues/config.yaml` pass.
