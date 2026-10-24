# Sub-brief U2: eligible dilutor allocation

Worktree: /home/ivan/.akrogon/worktrees/framework/dilutor-fit-u2

## 1. Goal

Add `allocateEligibleDilutors` and the `AllocateSiteLinksArgs.dilutors` injection to `link-allocator.ts` (plan D6).

## 2. Acceptance criteria

1. `allocateEligibleDilutors(pages, siteId, citations, dilutorRange, seed, now, eligibleBySlug)` returns a `DilutorsFile` where each page's entries come only from its eligible URL set, in `hashOrder(eligible, '', seed)` order, first `count` items; `count = digestMod(slug + '|' + seed, max - min + 1) + min` exactly as `allocateDilutors` computes it.
2. Reuse across pages: two pages may draw the same URL; within a page no URL repeats (slice of a deduped set).
3. Shortage refuses `LinkAllocatorError` code `INSUFFICIENT_AUTHORITIES` with `details` carrying `site_id`, `page` (the slug), `subject` (`page.subject ?? page.display_title`), `need` (the per-page count), `candidates` (eligible count). A page slug missing from `eligibleBySlug` is a zero-candidate shortage of the same shape.
4. `AllocateSiteLinksArgs` gains optional `dilutors?: DilutorsFile`; when present `allocateSiteLinks` uses it verbatim instead of its internal `allocateDilutors` result (still schema-validated through the same `validateDilutors` path). When absent, behavior is byte-identical to today.
5. `allocateDilutors` is unchanged.

## 3. Read-first list

- `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts` — `allocateDilutors`, `allocateSiteLinks`, `AllocateSiteLinksArgs`, `hashOrder`, `digestMod`, `refuse`, `DilutorsFile`, `LinkAllocatorError`.
- `.claude/skills/arch-plan-satellite-network/test/link-allocator.test.ts` — call shapes.
- `.claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts` — `allocateSiteLinks` callers.
- `.claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts` — the locked criteria test; read its criterion-2 expectations (keys `site_id`, `page`, `subject`, `need`, `candidates`).
- `.claude/skills/arch-plan-satellite-network/scripts/schema-mapper.ts` — `SitemapPage` fields (`subject?: string`, `display_title`).
- This skill folder's `ponytail.md` (`~/.pi/agent/skills/implement-issue/ponytail.md`).

## 4. Change list and needed interfaces

You own exactly one file:
- `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts`

  Signature to implement (export):

  ```ts
  export function allocateEligibleDilutors(
    pages: SitemapPage[],
    siteId: string,
    citations: FrozenCitation[],
    dilutorRange: { min: number; max: number },
    seed: string,
    now: string,
    eligibleBySlug: Map<string, string[]>
  ): DilutorsFile
  ```

  `eligibleBySlug` is keyed by page slug (not site-qualified; the map is already per-site). Titles come from `citations` (a citation lookup like `allocateDilutors` does). Entries are `{ url, title, source: 'fresh', verified_at: now }`. `DilutorsFile` fields mirror `allocateDilutors` (`site_id`, `mode: 'production'`, `generated_at: now`, `dilutor_count_range`). Schema-validate with `validateDilutors`, refuse `SCHEMA_INVALID` like the sibling.

  `AllocateSiteLinksArgs` gains `dilutors?: DilutorsFile`; `allocateSiteLinks` returns `{ linkPlan, dilutors: args.dilutors ?? <internal draw> }`, validating whichever file it returns.

## 5. Do-not, reasons and exceptions

- Do not edit tests: `link-allocator.test.ts`, `dilutor-fit.test.ts`, `dilutor-liveness.test.ts` are locked. A red expectation is a mismatch returned to me, not a test edit.
- Do not change `allocateDilutors` or `applyDilutorSwaps`: appended pages and swap normalization depend on their exact behavior.
- Do not add cross-page exclusion to `allocateEligibleDilutors`: reuse across pages is required (brief criterion 1); exclusion stays only on the appended path.
- Do not make `dilutors` a required arg: every existing `allocateSiteLinks` call site and test keeps compiling unchanged.
- If the signature can't express the failure keys above, return a mismatch; do not invent a second error type.

## 6. Ordered steps

1. Read `link-allocator.ts` fully, then implement `allocateEligibleDilutors` beside `allocateDilutors`, sharing the count formula (`digestMod(page.slug + '|' + seed, ...)`) and the citation→title lookup pattern.
2. Add `dilutors?: DilutorsFile` to `AllocateSiteLinksArgs` and the one-line pick in `allocateSiteLinks`.
3. Run the targeted tests below.

Advisory: 1 file, under 15 turns.

## 7. Commands

- `bun test ./.claude/skills/arch-plan-satellite-network/test/link-allocator.test.ts` — must stay green (proves signature compatibility).
- `bun test ./.claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts` — must stay green.
- `bun test ./.claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts` — still red is expected (loader not yet landed); report the failure text so A can confirm it's the boundary error, not an allocator error.
- Keep output through `akrogon run-check --name <label> -- <cmd>`; cite the printed `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

Commit one commit on the detached worktree (any message, `feat:` style, no co-author). Report back:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
