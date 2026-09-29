# Brief 5: Link allocator

## 1. Goal

Implement plan D6. Checklist item 13. Acceptance A6. Pure module; no dependency on other briefs
except the skill dir created in brief-4 (create it if absent, without SKILL.md).

## 2. Numbered acceptance criteria

1. `allocateSiteLinks` writes `04-content/dilutors.json` and `04-content/link-plan.json` content
   validating `dilutors.schema.json` and `link-plan.schema.json` with `mode: "production"`, for all
   four site types.
2. Every page has exactly one primary-client referral (`client_link.url` = client URL) positioned in
   footer or body per the derivation.
3. Anchor types meet the `anchor-distribution.md` production quotas: largest-remainder over
   `anchor_distribution[type] * planned_total` minus `network_anchor_used_so_far`, ties ordered
   branded, partial_match, naked, exact_match; `anchor_summary` records assigned counts. Tests pin an
   exact worked example.
4. Citations come only from the frozen citation input; no network, no search, no invented URL. A test
   with a marked citation pool proves every emitted dilutor URL is a pool member.
5. A citation pool too small for the plan halts naming needed and available counts.
6. Per-page dilutor counts follow `sha256(slug|seed) mod (max-min+1) + min`; local_qa body placement
   follows the `qa_client_cta` density rule from process.md. Tests pin both.
7. `cross_links` is `[]` on every page.
8. `applyDilutorSwaps` is the design block verbatim (pure; idempotent on already-swapped entries;
   `DILUTOR_SWAP_SOURCE_MISSING` naming the page). Unit tests for replace, idempotence, and the halt.

## 3. Read-first list

- `plan.md` D6 and the `allocateSiteLinks` interface (`/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-network-simplify/satellite-foundation/plan-script/plan.md`)
- `design.md` `applyDilutorSwaps` block (same folder)
- `.claude/skills/write-network-link-plan/{anchor-distribution.md,process.md,link-plan.schema.json,dilutors.schema.json}`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- All worktree-relative paths resolve under `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/plan-script`.

## 4. Change list and needed interfaces

Files: new `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts`; new tests in that
skill's `test/` dir.

```ts
export interface DilutorSwap { page_slugs: string[]; replace_url: string; dilutor_url: string }
export function applyDilutorSwaps(linkPlan: LinkPlanFile, dilutors: DilutorsFile, swaps: DilutorSwap[]): { linkPlan: LinkPlanFile; dilutors: DilutorsFile };
export function allocateSiteLinks(args: { sitemap: Sitemap; citations: FrozenCitation[]; clientUrl: string; seed: string; anchorDistribution: AnchorDistribution; dilutorRange: { min: number; max: number }; plannedNetworkClientLinkTotal: number; networkAnchorUsedSoFar: AnchorSummary }): { linkPlan: LinkPlanFile; dilutors: DilutorsFile };
```

`FrozenCitation` is `{url: string; title: string}` (validated by the caller per D6).
`LinkPlanFile`/`DilutorsFile` are this module's parsed types of the two schemas. Anchor text
derivation: branded = client name, naked = client URL, partial/exact from the page title; keep it
deterministic and minimal.

## 5. Do-not, reasons and exceptions

- Do not change either link schema. Reason: consumers pin them. Exception: none.
- Do not call network, search, or browser helpers. Reason: frozen-only input (criterion 4). Exception: none.
- Do not write anything under `issues/` in the worktree. Reason: the lifecycle refuses it. Exception: none.
- Do not alter plan/design scope; return a mismatch with evidence instead. Exception: a revised brief from B.
- Restated: schemas stay frozen because consumers pin them; no network because citations are frozen;
  `issues/` stays untouched because the lifecycle rejects it; scope changes come back as mismatches
  unless B revises this brief.

## 6. Ordered steps

1. Quota math + anchor assignment with a worked-example test first, red then green (criterion 3).
2. Dilutor counts, placement rules, frozen-only proof, short-pool halt (criteria 2, 4-7).
3. `applyDilutorSwaps` with unit tests (criterion 8).
4. Schema-validation tests for all four site types (criterion 1); run section 7.

Advisory size: about 3 files, under 20 turns; work clearly beyond it returns a mismatch with evidence.

## 7. Commands

Run in `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/plan-script`:

```sh
export AKROGON_BASE=409eb0264bed608b81e73869399b78ee3724aa9e
bun run hooks:parity && bun run contracts:verify
bun test ./<new test files for this brief>
```

`bun test` paths need the `./` prefix. Do not run the full suite; B runs it.

## 8. Done-when, evidence and report

Done when criteria 1-8 hold with pasted red/green outputs and section 7 passes.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
