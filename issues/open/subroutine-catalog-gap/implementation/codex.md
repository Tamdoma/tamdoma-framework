# Position

The implementation should stay exactly as narrow as the implementation brief says: add one catalog row for `analytics/consent-lifecycle` to `.claude/skills/dev-build-astro/SKILL.md` and touch no other framework surface. The live `dev-build-astro` catalog currently has three `analytics/*` rows and no `analytics/consent-lifecycle` row, while the on-disk consent lifecycle subroutine is a partitioned subroutine that the skill-shape scanner treats as catalog-required. `.claude/skills/dev-build-astro/SKILL.md`; `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md`; `.claude/hooks/scripts/scan-skill-shape.ts`

The root cause is catalog membership, not runtime behavior. `scan-skill-shape.ts` builds a set of catalog row ids and emits `Subroutine missing from catalog: <id>` when a catalogued on-disk subroutine id is absent, so the smallest correct fix is to add the missing row with the exact disk id. `.claude/hooks/scripts/scan-skill-shape.ts`

# Recommended Direction

Insert this row between `analytics/apply-config` and `analytics/ga4-direct`, preserving the existing alphabetical catalog convention:

```markdown
| `analytics/consent-lifecycle` | Shared Consent Mode v2 lifecycle contract used by `analytics/gtm` and `analytics/ga4-direct`; owns consent defaults and reachable grant paths. | Analytics implementation or provider configuration is requested. | ordered-only | - | see subroutine outputs |
```

The `purpose` text should stay close to the subroutine's own purpose: it is the shared Consent Mode v2 lifecycle contract consumed by GTM and direct GA4 provider work, and it owns consent defaults plus reachable grant paths while providers own loading, SPA page views, events, env vars, layout injection, and GTM noscript behavior. `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md`

The `use when`, `multi-fit`, `key inputs`, and `key outputs` columns should mirror the existing analytics sibling rows because this row belongs to the same analytics implementation/provider configuration family and is invoked as ordered supporting work from `analytics/apply-config`. `.claude/skills/dev-build-astro/SKILL.md`; `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md`

Do not change `consent-lifecycle.md`, `apply-config.md`, provider subroutines, `verification-gates.json`, `verify-consent-lifecycle.js`, package scripts, or `scan-skill-shape.ts`. The live dispatch and verification surfaces already describe the intended contract; only the parent skill catalog is missing the corresponding row. `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md`; `.claude/hooks/scripts/scan-skill-shape.ts`

# Risks

The main implementation risk is an id typo. If the row id differs from the disk id `analytics/consent-lifecycle`, the original missing-catalog finding remains, and a new `Catalog id missing on disk` finding can also appear for the typo row. `.claude/hooks/scripts/scan-skill-shape.ts`

The second risk is accidental scope expansion. Editing the subroutine, dispatch text, provider behavior, scanner logic, or verification gates would convert a catalog repair into a behavior change and violate the inherited implementation constraints.

The third risk is partial verification. A visual diff can prove that the row exists, but only `bun run hooks:verify` proves the hook suite no longer reports the surjection failure and did not surface a neighboring regression through its scripted checks. `package.json`

# Simpler Alternative

There is no simpler correct implementation than adding the one catalog row. The only "simpler" alternative would be to skip alphabetical placement and append the row elsewhere in the table, because the scanner checks set membership rather than order; I do not recommend that because the established table convention already gives a low-cost, clearer insertion point. `.claude/hooks/scripts/scan-skill-shape.ts`; `.claude/skills/dev-build-astro/SKILL.md`

# Checklist

- [ ] Open `.claude/skills/dev-build-astro/SKILL.md` at the `## Subroutines` table.
- [ ] Insert exactly one row for `analytics/consent-lifecycle` between `analytics/apply-config` and `analytics/ga4-direct`.
- [ ] Use the exact row text from `# Recommended Direction`.
- [ ] Confirm the row has the same six table columns as the surrounding rows.
- [ ] Confirm the id string exactly matches the on-disk subroutine id: `analytics/consent-lifecycle`.
- [ ] Confirm no other row in `.claude/skills/dev-build-astro/SKILL.md` changed.
- [ ] Confirm no file other than `.claude/skills/dev-build-astro/SKILL.md` changed.
- [ ] Run `bun run hooks:typecheck`.
- [ ] Run `bun run hooks:verify`.
- [ ] Run `bun issues/.scripts/lifecycle.ts --audit-bridge`.
- [ ] Check `git --no-pager diff` and verify the implementation diff is one added catalog row only.

## Rebuttal Addendum

Claude's implementation position is aligned with the inherited brief and with my independent recommendation: the implementation should be a single row added to `.claude/skills/dev-build-astro/SKILL.md`, using the already-synthesized row text, with no edits to subroutine content, dispatch wiring, provider behavior, verification gates, package scripts, or `scan-skill-shape.ts`. The live scanner confirms that this is a catalog-surjection repair: partitioned subroutines are marked catalogued, `checkIdSurjection` compares catalog ids to disk ids, and the failing message is emitted only when a catalogued disk id is absent from the catalog row map. `.claude/hooks/scripts/scan-skill-shape.ts`

The useful emphasis in Claude's position is that row order is not the acceptance gate. The scanner tests set membership, so the load-bearing implementation facts are the presence of a row and the exact `analytics/consent-lifecycle` id. I agree with keeping alphabetical placement between `analytics/apply-config` and `analytics/ga4-direct` because the current table convention makes that the cleanest slot, but the implementer should understand the distinction: placement preserves catalog hygiene; exact id membership clears the surjection finding. `.claude/skills/dev-build-astro/SKILL.md`; `.claude/hooks/scripts/scan-skill-shape.ts`

I also agree with Claude's warning against cell-content drift. A paraphrased purpose, changed `multi-fit`, non-empty input cell, or altered output wording might still satisfy the scanner while producing a weaker catalog entry than the planning decision. The safest execution is to paste the agreed row verbatim and then confirm the diff is one added line only. `.claude/skills/dev-build-astro/SKILL.md`; `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md`

The only refinement I would add to Claude's line-number guidance is to treat line numbers as current evidence, not as the durable instruction. The durable insertion rule is "after the `analytics/apply-config` row and before the `analytics/ga4-direct` row"; if local line numbers shift before execution, the adjacency rule should win. That keeps the implementation tied to table semantics instead of a fragile editor coordinate. `.claude/skills/dev-build-astro/SKILL.md`

No material disagreement remains for implementation synthesis. Both positions converge on the same target row, the same no-runtime-change boundary, the same verification order, and the same acceptance gate: `bun run hooks:verify` must be green with the missing-catalog finding gone. `package.json`

## Addendum Log

- 2026-06-07 - Placeholder scaffold created on import.
- 2026-06-07 - Codex independent implementation position written from the implementation brief, planning decision context, and live framework catalog/scanner/package surfaces; Claude implementation position intentionally unread.
- 2026-06-07 - Codex rebuttal addendum written after reading Claude's independent implementation position only; no material disagreement found.
