# Brief 3: Effective domain, hashIndex export, #46 sitemap fix

## 1. Goal

Implement plan D11 (domain merge), the D5 `hashIndex` export, and D4 (#46). Checklist items 9-11.
Acceptance A2 (merge half) and A7.

## 2. Numbered acceptance criteria

1. `effectiveSiteDomain(config, siteId)` in `domain-purchase-core.ts` returns the site `domain` block
   merged with the matching `per_site_overrides[].overrides.domain` (both `mode` and
   `preferred_name`). Unknown site halts typed. Unit tests cover no-override, full override, and
   unknown site.
2. `hashIndex` is exported from `generate-persona.ts` with behavior unchanged; existing persona tests
   pass untouched.
3. `generate-sitemap.ts` draws whole `QuestionRecord`s with unchanged draw order and counts.
   `question_detail` pages take `slug`, `question_text`, and parent from one record: parent is the
   `topic_cluster` page whose `topic_slug` equals `slugify(record.group)`.
4. A record missing `slug` or `group` halts with a typed error naming the record index; a group with
   no drawn cluster halts `QUESTION_GROUP_CLUSTER_MISSING` naming site and group. Tests for both.
5. Non-local_qa sitemap output bytes are unchanged: a byte-freeze test over partner_business,
   review_or_comparison, and info_or_blog fixtures passes before and after.
6. A local_qa test proves every question page's slug is its own question's slug and its parent is its
   group's cluster.

## 3. Read-first list

- `plan.md` D4/D5/D11 (`/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-network-simplify/satellite-foundation/plan-script/plan.md`)
- `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts`
- `.claude/skills/dev-cf-domain-purchase/subroutines/phases/per-network.md` (merge rule, step 4)
- `.claude/skills/arch-define-entity/scripts/generate-persona.ts` (`hashIndex` :425-436, pattern to keep)
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` (`buildPages`,
  `resolveParentUrl`, question draw)
- `.claude/skills/arch-differentiate-satellite-anatomy/data/parent-child-rules.json`
- `.claude/workspaces/seo/satellite-network/lib/pool-paths.ts` (`QuestionRecord`)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- All worktree-relative paths resolve under `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/plan-script`.

## 4. Change list and needed interfaces

Files: `domain-purchase-core.ts`; `generate-persona.ts` (one-line export); `generate-sitemap.ts`;
tests in each skill's `test/` dir.

```ts
export function effectiveSiteDomain(config: SatelliteNetworkConfig, siteId: string): SiteDomainConfig;
export function hashIndex(length: number, seed: string, label: string): number;  // existing behavior
```

`SiteDomainConfig` is `{ mode: 'new' | 'existing' | 'deferred'; preferred_name: string }`; reuse the
config schema's shape, do not invent a new type if one already exists in the purchase library.

## 5. Do-not, reasons and exceptions

- Do not change any draw order, count, or PRNG stream. Reason: byte-freeze (criterion 5). Exception: none.
- Do not touch purchase behavior or docs; brief-10 owns doc citations. Reason: scope. Exception: none.
- Do not write anything under `issues/` in the worktree. Reason: the lifecycle refuses it. Exception: none.
- Do not alter plan/design scope; return a mismatch with evidence instead. Exception: a revised brief from B.
- Restated: draws stay frozen because consumers pin bytes; purchase behavior stays because brief-10
  owns the citations; `issues/` stays untouched because the lifecycle rejects it; scope changes come
  back as mismatches unless B revises this brief.

## 6. Ordered steps

1. `effectiveSiteDomain` with unit tests first, red then green (criterion 1).
2. `hashIndex` export; run persona tests (criterion 2).
3. Sitemap record draw + parent + halts with tests first (criteria 3-4, 6).
4. Byte-freeze test for the three non-local_qa types (criterion 5); run section 7.

Advisory size: about 5 files, under 24 turns; work clearly beyond it returns a mismatch with evidence.

## 7. Commands

Run in `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/plan-script`:

```sh
export AKROGON_BASE=409eb0264bed608b81e73869399b78ee3724aa9e
bun run hooks:parity && bun run contracts:verify
bun test ./<new and touched test files for this brief>
```

`bun test` paths need the `./` prefix. Do not run the full suite; B runs it.

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with pasted red/green outputs and section 7 passes.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
