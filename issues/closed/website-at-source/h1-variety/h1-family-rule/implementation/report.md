# Implementation report: h1-family-rule

Serial-solo implement by slot A (plan D7: two units, one per wave, no workers). Base `8cb0f14ee1dcdb49cd5c51d030a6f61d51e91b2a`, committed head `d9952bed8d5165fe6ca71e5b5068d622be59cde9`. Branch up to date with `origin/main` at the pre-implement and post-implement refreshes (no movement, nothing recorded).

## Commits

- `8b90eea67b` test(ia-spine): refuse two plan routes sharing one H1 — committed at plan.synthesis, `Test-Change:` trailer on `ia-spine.test.ts`.
- `d9952bed8d` feat(seo-plan): fault duplicate planned H1s and home the family rule once — U1 + U2 product diff.

## Changed files and reasons

- `.claude/skills/test-audit-technical-seo/scripts/check-seo-plan.ts` — D1: `check()` groups page-plan routes by trimmed exact `record.h1` over non-blank values and passes a `dupH1` peer map into `routeFaults`, which emits `SEO_PLAN_H1_DUPLICATE <route> h1 "<h1>" is shared with <peers>` per member. Mapping rows for routes outside the page plan never group.
- `.claude/skills/test-audit-technical-seo/SKILL.md` — D2: `SEO_PLAN_H1_DUPLICATE` added to the Final Verification fault list after `SEO_PLAN_H1_MISSING`.
- `.claude/skills/test-audit-technical-seo/libraries/on-page-elements-guide.md` — D3: `**For H1 Recommendations:**` block under Mapping Guidelines holding the locked family rule plus the two planning-only sentences moved out of the P4 sections.
- `subroutines/planning/{meta-tag-generation,national-meta-tag-generation,ecommerce-meta-tag-generation}.md` — D4: each "H1 (P4)" section points to the guide; local keeps the outcome-page sentence.

## Commands and proofs

| Command | Commit | Result | Log |
|---|---|---|---|
| `bun test ./.claude/hooks/tests/ia-spine.test.ts` | `d9952bed8d` | green, 182 pass | `implementation/check-impl-ia-spine-full-1795498950333-2694361.log` |
| `grep -rn 'family by family' .claude/skills/test-audit-technical-seo/` (excluding `fixtures/`) | `d9952bed8d` | one hit: `on-page-elements-guide.md:141` | — |
| `akrogon verify` (checks.cheap on fresh checkout) | `d9952bed8d` | green, `verify cheap: 0` | `implementation/check-cheap-1795498991358-3100322.log` |

Done-criterion mapping:

- **C1** (`SEO_PLAN_H1_DUPLICATE` exits 1 naming both routes on a planted duplicate; committed sets pass): `[seo-c7]` positive arm red on base (`check-red-seo-c7-missing-…1932015.log`), green at head; `[seo-c1]` green on every committed set. Breaks shown at planning: scope (`check-red-seo-c7-scope-break-…`), one-member-unnamed (`check-red-seo-c7-one-route-…`), same-form grouping turns buffalo's committed set red (`check-red-seo-c1-form-break-…`).
- **C2** (rule once in the guide, P4 sections point with no copy): record is the four files at `d9952bed8d`, read by the reviewing seat; smoke grep confirms the phrase lands once. Unproven stays: that a planning session writes family-varied H1s (design's standing-design reading; paid re-record cut at handoff, N5 denied).

## Known limitations

- Stage 7 recordings are formally stale per the fixture README re-record trigger (SKILL.md planning text and planning subroutines changed). No replay test fails; a re-record is a paid capture, no grant in `readiness.yaml`, operator's call.
- `ecommerce`'s `[seo-c7]` positive arm does not run (one plan route, no non-overlapping pair); its negative arm does.
- `SEO_PLAN_H1_DUPLICATE` detail text lists peer routes for repair value; the criterion's "naming both" holds by union of the per-member lines (a peer-less detail was tried at planning and correctly stayed green).
- Wall time: every command ran in seconds; no minutes/hours/unknown-sized commands, no paid or live runs.
- No credential named by the design; `akrogon status` printed no `Missing:` line. No mismatch against a locked decision; `## Implementation notes` in plan.md needed no model-choice reading beyond what plan.md already records under C2.
