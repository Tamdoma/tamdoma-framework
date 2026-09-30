# Brief R2: serializer + tracker wiring docs, blueprint, contract (B-F1, B-F2, A-F1)

## 1. Goal

Repair review findings B-F1, B-F2 (integration wiring) and A-F1 (stale branch contract) per plan repair notes R1, R2, R4. No locked decision changes.

## 2. Numbered acceptance criteria

1. B-F1: `apply/offer-import-preflight.md` runs the serializer as its final step after the before-export checkpoint with the exact R1 command (`--desired-state`, `--output`, `--offer-slug`, `--before-export`); gains output `import_path`; the "already holds gtm-container-import.json" precondition is removed. Blueprint Phase 6a lists the serializer action and the import output. SKILL.md preflight catalog row gains `import_path`.
2. B-F2: `apply/offer-import-verify.md` gains a tracking step after the diff gate with the exact R2 command (`bun scripts/verify-offer-tracking.ts --base-url/--offers-yaml/--desired-state-dir/--analytics-config/--out`), halting nonzero on failure; gains output `tracking_path` (`offer-tracking.json`). Blueprint Phase 6c lists the tracking action, live inputs, and the `offer-tracking.json`/`offer-tracking/` outputs. SKILL.md verify catalog row gains `tracking_path`. Gate script untouched.
3. `analytics-config-contracts.test.ts` asserts: preflight doc contains the serializer invocation with `--offer-slug` and `--before-export`; verify doc contains the tracker invocation with `--base-url` and `--out`; blueprint 6a/6c reference the serializer run and `offer-tracking.json`. Test file passes.
4. A-F1: `kit/contracts.md` Branch Artifact schema gains `offer-import` (+`offer_slug` field), names `offer-import-preflight` as its writer, and the Decision Matrix gains the offer-import row (`offer-import` → operator Merge import; gates pass via `offer-import-verify`).
5. Zero API names in touched subroutine docs (grep); `bun run contracts:verify` ok.

## 3. Read-first list

- `issues/open/landing-multi-offer/offer-analytics-join/plan.md` (R1, R2, R4), `review-B.md` (F1, F2), `review-A.md` (F1)
- `.claude/skills/arch-create-analytics-config/subroutines/apply/offer-import-preflight.md`, `offer-import-verify.md`
- `.claude/skills/arch-create-analytics-config/scripts/verify-offer-tracking.ts` usage line (CLI flags verbatim)
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` (Phase 6a/6c text)
- `.claude/skills/arch-create-analytics-config/SKILL.md` (catalog rows), `kit/contracts.md` (Branch Artifact + Decision Matrix)
- `.claude/hooks/tests/analytics-config-contracts.test.ts` (assertion style to copy)
- `implement-issue` skill folder `ponytail.md`

## 4. Change list and needed interfaces

- `subroutines/apply/offer-import-preflight.md`, `subroutines/apply/offer-import-verify.md` (frontmatter + steps).
- `SKILL.md` (2 catalog rows), `advertising-landing-page.md` (6a/6c text only), `analytics-config-contracts.test.ts` (wiring assertions), `kit/contracts.md` (branch section + matrix).
- Chunks that must land first: none. Paths owned this wave: the above (R1 owns the diff script + its fixture). Do not touch scripts, fixtures, gates JSON, or blueprint frontmatter/contracts rows.

## 5. Do-not, reasons and exceptions

- Do not change locked decisions or add checkpoints/phases/routes; exception: none.
- Do not perform a real import or live tracking run (C11); exception: none.
- Do not name any API call in touched docs; exception: none.
- Do not change scope on conflict; return a mismatch with evidence instead. Exception: a revised brief from A authorizing the change.
- Restated: wiring docs + assertions only, no flow changes, no live runs, mismatch-not-drift unless A revises.

## 6. Ordered steps

1. Preflight serializer step + outputs + precondition removal; SKILL.md row; blueprint 6a (criterion 1).
2. Verify tracking step + outputs; SKILL.md row; blueprint 6c (criterion 2).
3. Contracts-test wiring assertions; test file green (criterion 3).
4. contracts.md branch section + matrix (criterion 4); API-name grep (criterion 5).
5. Run section 7 command.

Advisory size: about 6 files, under 18 turns.

## 7. Commands

```bash
export AKROGON_BASE=73a9111abcc9bb23309232d33373bb1632b6281f
bun test ./.claude/hooks/tests/analytics-config-contracts.test.ts
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Run `bun install` in the worktree before tests.

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with pasted test + grep + section 7 output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
