# Brief 2: planner (placement + allocator + network-plan)

## 1. Goal

Land plan D3 (placement), D4 (anchor math), D5 (allocator rewrite): the planner
marks each site footer/rank/home and emits 0.2.0 link plans with one link per
site. Prerequisite: brief-1 landed (0.6.0 schema, 0.2.0 schema,
`anchor-allocation.md` present in the worktree).

## 2. Numbered acceptance criteria

- AC1: `allocateSiteLinks` validates against the 0.2.0 schema file (ajv), emits
  `site_placement`, optional per-page `client_link`, no `qa_client_cta`, and
  never imports the legacy `write-network-link-plan` schema.
- AC2: placement: review sites rank; footer set = first `ceil(sites/5)` of
  `hashOrder(nonReviewIds, "|footer-site", picker_seed ?? network_id)`; rest
  home; rank page = first of `hashOrder(topnSlugs, "|rank-topn", siteSeed)`.
  Too few non-review halts `INSUFFICIENT_FOOTER_CANDIDATES`; review site with
  no `topn_list` halts `RANK_TOPN_PAGE_MISSING`; home site with no `home` page
  halts `HOME_PAGE_MISSING`. Rerun picks the same sites and page.
- AC3: `planned_network_client_link_total` = site count (affected + peers, 1
  each); peers read `anchor_summary` from their 0.2.0 files; appended pages get
  dilutors via an extracted helper and no client link.
- AC4: anchor assignment honors rank→branded, footer→branded|naked, partial
  only on home (largest-remainder desires, order rank → partial→home → footer
  → remainder home, `hashOrder` ties); unplaceable mix halts
  `ANCHOR_MIX_UNPLACEABLE` with needed and available counts.
- AC5: tests: placement counts for 1/5/6/10/11 all-non-review sites =
  1/1/2/2/3 footer (call the placement function directly: `package.size` only
  allows 5/10/15); a partial anchor differing from the page title; every halt
  in AC2/AC4; a 0.5.0 config halts with the existing version error on the plan
  path (report the actual code — `SATELLITE_CONFIG_INVALID` vs
  `_MISMATCH` — and do not invent a new error).
- AC6: `arch-plan-satellite-network/SKILL.md` states placement, 0.2.0, and the
  allocation doc; existing planner tests updated to the new shapes.

## 3. Read-first list

- `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts`
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`
- `.claude/skills/arch-plan-satellite-network/schemas/link-plan.schema.json`
  (from brief-1)
- `.claude/skills/arch-plan-satellite-network/anchor-allocation.md` (from brief-1)
- `.claude/skills/arch-plan-satellite-network/test/link-allocator.test.ts`
  (pattern to copy for allocator tests)
- This skill folder's `ponytail.md`
- Open the index only for a gap in this list.

## 4. Change list and needed interfaces

Owned paths (all under `.claude/skills/arch-plan-satellite-network/`):

- `scripts/link-allocator.ts`: compile the 0.2.0 schema; `LinkPlanPage.client_link`
  optional; delete `placementsFor`, `LinkPayloadConfig`, all QA logic; emission
  takes `(placement, anchorType, rankSlug?, homeSlug?)`; keep `hashOrder`,
  `largestRemainder`, dilutor draw, `applyDilutorSwaps` semantics; extract
  `allocateDilutors(...)` for appended pages.
- `scripts/network-plan.ts`: new tested placement function (AC2); remove
  `linkPayloadConfig` from `PlanConfigFull`; planned total per AC3; `peerState`
  reads 0.2.0 `anchor_summary`; delete the second full allocation for appended
  pages (dilutors-only via the helper); footer pages all carry the identical
  footer link, rank only the top-N page (branded), home only the homepage.
- `test/link-allocator.test.ts`, `test/network-plan.test.ts` (+ placement
  coverage; prefer extending these files over a new file).
- `SKILL.md`: placement + 0.2.0 + allocation-doc claims.

0.2.0 page shape (from brief-1): `site_placement` at top level,
`rank_topn_slug` iff rank, `anchor_summary` sums to 1, per-page optional
`client_link` (`url`, `anchor_type`, `anchor_text`, `position`,
`body_link_planning?` for body links).

Chunks that must land first: brief-1. Consumed by: brief-8 (e2e).

## 5. Do-not, reasons and exceptions

- Do not touch the workspace config schema or the 0.2.0 schema file:
  brief-1 owns them. Exception: a revised brief from B.
- Do not change dilutor draw/swap semantics: out of scope. Exception: none.
- Do not touch `write-network-link-plan/*` or any other skill: owned
  elsewhere. Exception: a revised brief from B.
- Do not invent error codes beyond AC2/AC4 and existing ones.
  Exception: a revised brief from B.
- Return a mismatch with evidence to the plan author instead of changing scope
  or an interface; the exception is a revised brief from B authorizing that
  change.
- Restated: contracts owned elsewhere, dilutors untouched, named errors only —
  mismatch, not improvisation, when reality disagrees.

## 6. Ordered steps

1. `link-allocator.ts` (AC1, AC4): schema swap, optionality, deletions,
   anchor-type input, dilutor helper. Derive allocator tests first (red), then
   green.
2. `network-plan.ts` (AC2, AC3): placement function + tests first (counts,
   stability, halts), then wiring, peer/append changes.
3. Negative tests (AC5): partial-differs-title, 0.5.0 halt (record actual
   error code verbatim in the report).
4. Existing planner tests to new shapes; SKILL.md (AC6).
5. Section 7 command + targeted planner tests.

Advisory size: about 5 files, under 30 turns.

## 7. Commands

Run `bun install` once in the worktree first. Then only:

```bash
AKROGON_BASE=c52e78ff52af8cadbfbdb4ccf6bb232e6bf4a27f bun run hooks:parity && AKROGON_BASE=c52e78ff52af8cadbfbdb4ccf6bb232e6bf4a27f bun run contracts:verify
```

plus targeted `bun test ./…` paths for the planner tests. Never the full suite.

## 8. Done-when, evidence and report

Done when AC1–AC6 hold with pasted command results, including the verbatim
0.5.0 halt code. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
