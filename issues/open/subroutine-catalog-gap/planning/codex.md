# Position

The planning brief is correct: this issue should be handled as a one-row `SKILL.md` catalog repair, not as a change to analytics behavior, dispatch wiring, or the shape scanner. The framework docs describe subroutines as reusable modules loaded inside a parent skill, and the parent skill's `SKILL.md` catalog is the durable listing surface for those subroutines (`.claude/docs/llm-context.md`; `.claude/docs/framework-overview.md`). The live scanner also treats partitioned subroutine files as catalog-required and emits `Subroutine missing from catalog: <id>` when a catalogued disk subroutine lacks a matching row (`.claude/hooks/scripts/scan-skill-shape.ts`).

The repo state matches the brief's diagnosis. `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md` exists and declares `analytics/consent-lifecycle` as the shared Consent Mode v2 lifecycle contract for `analytics/gtm` and `analytics/ga4-direct` (`.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md`). `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md` dispatches consent lifecycle work through `analytics/consent-lifecycle`, so this is an active subroutine rather than dead residue (`.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md`). The `dev-build-astro` `## Subroutines` table has `analytics/apply-config`, `analytics/ga4-direct`, and `analytics/gtm`, but no `analytics/consent-lifecycle` row (`.claude/skills/dev-build-astro/SKILL.md`).

# Recommended Direction

Add exactly one row to `.claude/skills/dev-build-astro/SKILL.md` in the existing analytics group, placed between `analytics/apply-config` and `analytics/ga4-direct` to preserve grouped alphabetical order. Use the sibling analytics rows' existing column conventions: same `use when`, `ordered-only`, `-` for key inputs, and `see subroutine outputs` for key outputs (`.claude/skills/dev-build-astro/SKILL.md`).

Recommended row:

```markdown
| `analytics/consent-lifecycle` | Shared Consent Mode v2 lifecycle contract used by `analytics/gtm` and `analytics/ga4-direct`; owns consent defaults and reachable grant paths. | Analytics implementation or provider configuration is requested. | ordered-only | - | see subroutine outputs |
```

This wording stays close to the subroutine's own purpose while keeping the table concise. It also avoids overclaiming provider ownership: provider loading, SPA page views, event tracking, env vars, layout injection, and GTM noscript behavior remain owned by the provider subroutines (`.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md`).

# Risks

- If the row purpose says too much, it can blur ownership between the consent lifecycle subroutine and the provider subroutines. The proposed wording avoids that by naming only defaults and reachable grant paths.
- If the row uses different `use when`, `multi-fit`, `key inputs`, or `key outputs` values from the sibling analytics rows, the catalog becomes semantically uneven even though the scanner may pass.
- If implementation touches `scan-skill-shape.ts`, analytics subroutine files, or dispatch wiring, it exceeds the brief and risks changing behavior for a catalog-only defect.
- If verification stops at local diff review, the original surjection failure may remain hidden; `bun run hooks:verify` is the direct acceptance check because it includes `hooks:typecheck`, hook self-tests, parity checks, library verification, mojibake scanning, and image-prop wiring verification through the package script.

# Simpler Alternative

There is no smaller corrective code change than the single catalog row. The only simplification I would allow is verification sequencing: run `bun run hooks:typecheck` first for fast TypeScript feedback, then `bun run hooks:verify` as the acceptance gate, and finally `bun issues/.scripts/lifecycle.ts --audit-bridge` because the planning brief explicitly includes the issue-lifecycle audit.

# Checklist

- [ ] Edit only `.claude/skills/dev-build-astro/SKILL.md`.
- [ ] Add the `analytics/consent-lifecycle` row inside the existing `## Subroutines` table.
- [ ] Place the row in the analytics group, between `analytics/apply-config` and `analytics/ga4-direct`.
- [ ] Use the exact `id`: `analytics/consent-lifecycle`.
- [ ] Keep the purpose focused on the shared Consent Mode v2 lifecycle contract, consent defaults, and reachable grant paths.
- [ ] Reuse the sibling analytics row convention for `use when`: `Analytics implementation or provider configuration is requested.`
- [ ] Reuse the sibling analytics row convention for `multi-fit`: `ordered-only`.
- [ ] Reuse the sibling analytics row convention for `key inputs`: `-`.
- [ ] Reuse the sibling analytics row convention for `key outputs`: `see subroutine outputs`.
- [ ] Confirm no subroutine file, analytics dispatch file, verification-gate file, scanner file, or package script changed.
- [ ] Run `bun run hooks:typecheck`.
- [ ] Run `bun run hooks:verify`.
- [ ] Confirm the output no longer includes `Subroutine missing from catalog: analytics/consent-lifecycle`.
- [ ] Run `bun issues/.scripts/lifecycle.ts --audit-bridge`.
- [ ] Confirm the final implementation diff is limited to the intended `SKILL.md` catalog row.

## Rebuttal Addendum

Claude's independent position reaches the same material conclusion: this is a single-row catalog repair, the scanner is correct, and the implementation must not touch analytics runtime behavior, dispatch wiring, provider subroutines, or `scan-skill-shape.ts`. I agree with that direction because the live scanner marks partitioned subroutines as catalogued and raises the exact surjection finding when a catalogued disk id is absent from the parent `SKILL.md` table (`.claude/hooks/scripts/scan-skill-shape.ts`). The live `analytics/consent-lifecycle` subroutine also owns only consent defaults and reachable grant paths while provider-specific loading and tracking remain with `analytics/gtm` and `analytics/ga4-direct`, so the proposed purpose text is correctly bounded (`.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md`).

The one correction I would carry into synthesis is count wording, not direction. Claude refers to "four established `analytics/*` rows," but the live table currently shows three existing analytics rows: `analytics/apply-config`, `analytics/ga4-direct`, and `analytics/gtm`; adding `analytics/consent-lifecycle` would make the catalog group four rows total (`.claude/skills/dev-build-astro/SKILL.md`). That matters only because the final plan should avoid implying a fourth sibling row already exists.

I also agree with Claude's `ordered-only` emphasis. `apply-config` explicitly dispatches consent lifecycle work through `analytics/consent-lifecycle` before passing its output into GTM or GA4-direct provider work, so this row should mirror the sibling analytics rows rather than advertise the subroutine as independently selectable (`.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md`). The final planning synthesis should keep the implementation contract exactly as scoped: insert the row between `analytics/apply-config` and `analytics/ga4-direct`, use the proposed bounded purpose text, preserve the sibling column conventions, and verify with `bun run hooks:typecheck`, `bun run hooks:verify`, and `bun issues/.scripts/lifecycle.ts --audit-bridge`.

## Addendum Log

- 2026-06-07 - Placeholder scaffold created on import.
- 2026-06-07 - Codex independent planning position written from `planning/plan.md` and live framework surfaces; peer consultant file intentionally unread.
- 2026-06-07 - Codex rebuttal addendum written against Claude's independent planning position; Claude's rebuttal addendum intentionally unread.
