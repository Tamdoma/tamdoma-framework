# Implementation report: template-member-images

Base: `7b6f49589` (== `origin/main`, no refresh needed). Committed head: `4cf837d65`.
Mode: delegated — one wave, 3 workers (`implement: subagents`).

## Commits on the branch

| Commit | Content | Source |
|---|---|---|
| `eb2ffcda6` | red-first tests (T1–T4, T6, T8) | A, plan.synthesis |
| `afbf70a2d` | `image-slot-assignment.ts` by_page branch + reviewed exemption | cherry-pick of worker U1 `2bb35e29` |
| `b03576b5e` | `extract-template-family.ts` member-alt + by_page strip | cherry-pick of worker U2 `65e7f7b1` |
| `4cf837d65` | contracts/validator/audit/composer docs | cherry-pick of worker U3 `b0af6df5` |

## Changed files and reasons

- `.claude/skills/_shared/scripts/image-slot-assignment.ts` — D1–D4: `SlotDecl.byPage`; `compositionDecls` parses `entry.by_page` (malformed member values dropped); `assignImageSlots` reviewed member branch (`SITE_MEDIA_DERIVATIVE_MISSING:<page>:<section>:<slot>:<media_path>`, no pool pick, no claim); `checkComposition` unconditional `missing` for by_page members without manifest entries + `pool_revision !== 'reviewed'` fills-only rule; `checkWired` exemption = custom fills ∪ manifest reviewed slots keyed `route|section|slot` via `manifestRoute`.
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` — D5: `applyCompositionExtras` deletes `by_page` per images[] item and sets `image.alt` to the member's `by_page[slug].alt` when it is a non-empty string; `media_path` still manifest-only.
- `.claude/skills/design-create-compositions/kit/contracts.md` — D6: `images` field bullet, rule 4 (path safety covers `images[].by_page.*.media_path`), rule 9 (template `{slot, by_page}` accepted; scalar `media_path` on a by_page entry inert).
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` — D6: Gate 3 scan list + `/.spec/`/`/public/` root bullet cover `by_page` member paths; Gate 4 rule 8 accepts the form, requires `media_path`+`alt` per member value, treats non-`pages[]` keys and malformed member values as shape findings; rule 9 covers member paths.
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md` — D6: path-safety bullet covers `by_page` member `media_path`; shape-findings bullet names a `by_page` key not in `pages[]`.
- `.claude/skills/design-create-compositions/subroutines/build/template-composition.md` — D7: Step 3 by_page fill rule (members without a named image omitted; scalar `media_path` stays a placeholder).
- `.claude/hooks/tests/{image-slot-assignment,extract-template-family-spine,media-intake-spine}.test.ts` — planned tests only, committed red-first at `eb2ffcda6` with `Test-Change` trailers.

## Worker returns (folded)

- U1 (sa-1): `2bb35e29`, 27/27 tests green post-edit in its worktree; report matches inspected diff.
- U2 (sa-2): `65e7f7b1`, 2/2 tests green; 5-line diff as briefed.
- U3 (sa-3): `b0af6df5`, 4 doc files, all criteria read back; no tests (docs only).

## Criterion → proof results

All on head `4cf837d65` unless noted. Red-first baselines recorded in `plan.md`.

| Criterion | Command | Result |
|---|---|---|
| 1, 2 (filled members reviewed + hashed) | `akrogon run-check --name isa-u1-verify -- bun test ./.claude/hooks/tests/image-slot-assignment.test.ts` | green, 27 pass — `check isa-u1-verify: 0 implementation/check-isa-u1-verify-1793156347414-2326652.log` |
| 2 (uncovered member missing, no pool pick) | same | green — same log |
| 3 (missing bytes exit 1 + code) | same | green — same log |
| 4 (pool picks still gapped both domains; custom reuse clean) | same | green — same log |
| 5 (reviewed template reuse wired exemption) | same | green — same log |
| 6 (member alt + manifest media_path, by_page stripped) | `akrogon run-check --name extract-u2-verify -- bun test ./.claude/hooks/tests/extract-template-family-spine.test.ts` | green, 2 pass — `check extract-u2-verify: 0 implementation/check-extract-u2-verify-1793156349639-2327482.log` |
| 7 (contract/Gate3/Gate4/audit accept the form) | doc diffs reviewed against the rule text (criteria 1–4 of brief-3); no command observes prose | verified at `4cf837d65` |
| 8 (real assign+extract+check over a by_page family with reuse, no shared_identity) | `akrogon run-check --name spine-bypage-verify -- bun test ./.claude/hooks/tests/media-intake-spine.test.ts --test-name-pattern 'by_page family'` | green, 1 pass — `check spine-bypage-verify: 0 implementation/check-spine-bypage-verify-1793156356199-2327805.log` |

## Checks

`akrogon verify` on `4cf837d65`: **green** (whole suite incl. `cheap`). `bun run hooks:typecheck`: clean. No `merge_checks` run — merge turn's `akrogon verify --attempt <id>` owns them.

## Refresh record

Fetch+rebase before first unit and after wave: `origin/main` unmoved at `7b6f49589`; no rebase result (already up to date). No conflicts.

## Known limitations and unverified criteria

- `targeted/missing-slots.md` repairs cannot fill an uncovered `by_page` member (writes nothing, verifies a manifest entry `assign` never produces for absent members). Flagged in `plan.md` as an open limitation; out of this leaf's owned files.
- A live composer writing `by_page` from writer page content is model-facing and unproven (standing-design record); the form is proven by the deterministic consumers only.
- No unverified done-criteria.
