# Brief U6: QK-O1 planned-page exemption repair

## 1. Goal

Apply operator correction QK-O1 (plan Implementation notes 2026-09-28): the
citation validator's rank-item client-link exemption applies only to the first rank
item of the planned top-N page, not to any `topn_list` page. Refines plan D11.

## 2. Numbered acceptance criteria

- AC6.1: `assertClaimBindings` opts gain `pageSlug: string` and
  `plannedTopnSlug: string | null`. The item-1 client-link exemption holds iff
  `pageKind === 'topn_list'` and `plannedTopnSlug !== null` and
  `pageSlug === plannedTopnSlug` and the link target equals the planned client URL.
  A null `plannedTopnSlug` means no exemption anywhere. `ReviewPageContext` carries
  the same two fields through.
- AC6.2: new/updated contract tests prove: item-1 client link passes on the planned
  page; the identical link on another `topn_list` page fails `CLIENT_LINK_MISPLACED`;
  null planned slug fails the exemption; non-client links in item 1 and any link in
  items 2+ still fail `RANK_ITEM_LINK_FORBIDDEN`.
- AC6.3: `assemble-page.ts`, `verify-network.ts` (plus repair-brief threading where
  the slug flows), and `prepare-briefs.ts` thread `pageSlug` (brief slug) and
  `plannedTopnSlug` (new optional brief field `planned_topn_slug`, passed through
  from the link plan when present, else null) into the validator; `page-brief.schema.json`
  gains the optional field. Assembly/verify/prep tests cover the threading.
- AC6.4: rank-item docs (`page-kind-topn_list.md`, `per-site.md` step 3,
  `repair-links.md`, `repair-paragraphs.md`, `repair-review.md`) scope the exemption
  to the planned top-N page. The `Source: <url>` literal in the
  `review-page-contracts.test.ts` comment is reworded so the AC6 grep stays clean.
- AC6.5: all tests owned by U1-U4 still pass; section 7 passes.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`
  (`assertClaimBindings`, `ReviewPageContext`, rank rule)
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts`
- `.claude/skills/write-satellite-content/scripts/verify-network.ts`
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts`
- `.claude/skills/write-satellite-content/data/page-brief.schema.json`
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-topn_list.md`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` (reuse first, smallest
  diff, no new abstractions)

## 4. Change list and needed interfaces

Files owned: the five code/schema files above, their U2/U3-owned tests
(`content-weaver-contract.test.ts`, `review-page-contracts.test.ts`,
`assemble-page.test.ts`, `verify-network.test.ts`, `prepare-briefs.test.ts`), and the
five doc/comment files in AC6.4. Prerequisites landed: U1-U4 at lane head.

- Validator signature becomes `assertClaimBindings(body, bindings, geography,
  {dilutorUrls, clientUrl, pageKind, pageSlug, plannedTopnSlug})`; all existing
  behavior otherwise unchanged.
- Brief field: optional `planned_topn_slug: string | null`; prep reads
  `link_plan.planned_topn_slug` tolerantly (absent means null; the sibling leaf owns
  populating the link-plan record).
- Verify: page slug from the manifest entry; planned slug from the repair/prep brief
  when available, else null (null plus a client link in item 1 fails, which is the
  correct closed behavior until the sibling populates the record).

## 5. Do-not, reasons and exceptions

- Do not redesign the exemption beyond the planned-page scoping: only the correction
  applies. Exception: none.
- Do not invent the sibling's link-plan format: read `planned_topn_slug` tolerantly
  and treat absence as null. Exception: none.
- Do not touch files outside section 4: U5 owns the e2e and leftover fixtures.
  Exception: none.
- Do not change scope or an interface on conflict: return a mismatch with evidence
  to the plan author instead. Exception: a revised brief from B authorizing it.
- Restated: correction only, tolerant reads, stay inside owned files, and mismatch
  rather than rescoping.

## 6. Ordered steps

1. Contract tests first (AC6.2): failing planned-page tests; show red.
2. Contract edit (AC6.1): opts, context, exemption check; green.
3. Call-site threading plus brief schema (AC6.3): failing threading tests first,
   then edits; green.
4. Docs plus test comment (AC6.4).
5. Full owned-test pass (AC6.5), then section 7, then reread section 8 and fill the
   report.

Advisory size: about 15 files and under 40 turns; work clearly beyond it returns a
mismatch with evidence, not a hard cutoff.

## 7. Commands

From the worktree root, after `bun install`:

```bash
export AKROGON_BASE=58f3701efdbd29ea2381cf6e6d6c6d02b16350a9
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted checks (with `./` prefix): `bun test` on each owned test file in section 4.
Do not run the full suite; B runs it.

## 8. Done-when, evidence and report

Done when AC6.1-AC6.5 hold with red/green evidence and section 7 passes. Commit only
owned paths in the worktree and return the commit ID with pasted command results.
Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
