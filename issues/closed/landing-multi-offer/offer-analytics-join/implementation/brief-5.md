# Brief 5: offer-import routes + gates (C5-skill, C7-wiring)

## 1. Goal

Implement plan D8 (skill half) and D9: three new zero-API routes, gate wiring, and the `offer-import` branch pass in `verify-analytics-apply.js`.

## 2. Numbered acceptance criteria

1. New `apply/offer-import-preflight.md` (writes `analytics-apply-branch.json` with `decision: "offer-import"` plus `offer_slug`; checkpoint: operator saves the before-export), `apply/offer-import.md` (checkpoint: operator imports with Merge/overwrite-conflicting, saves preview screenshot + after-export, publishes), `apply/offer-import-verify.md` (runs the `offer-import-verify` gate). None names a GTM API or GA4 Admin API call; no API-shaped output satisfies the old gate.
2. `SKILL.md` routes map gains `offer-import-preflight`, `offer-import`, `offer-import-verify` and catalog rows in the existing table style; all three resolve via `subroutine-registry` `resolveRouteEntries`.
3. `verification-gates.json` gains blocking gate `offer-import-verify` for phase `analytics-apply-verify` running `scripts/verify-offer-import.js --deliverable-dir ${deliverable_dir}` (landed U3 interface, unchanged).
4. `verify-analytics-apply.js` passes `decision: "offer-import"` without `outputs.json`, with an ok line naming `offer-import-verify` (same shape as `declined`); `test:analytics-apply-gate` gains that passing fixture (`fixtures/analytics-apply/offer-import-pass/`); full self-test green.

## 3. Read-first list

- `issues/open/landing-multi-offer/offer-analytics-join/plan.md` (D8, D9, N1, step 8)
- `.claude/skills/arch-create-analytics-config/subroutines/apply/execute-api-sequence.md` (frontmatter inputs/outputs style to copy; content must NOT be copied — zero API)
- `.claude/skills/arch-create-analytics-config/SKILL.md` (routes l.150-166, catalog table)
- `.claude/skills/arch-create-analytics-config/verification-gates.json`
- `.claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js` + `scripts/fixtures/analytics-apply/declined-pass/`
- `.claude/skills/arch-create-analytics-config/scripts/verify-offer-import.js` (landed U3 CLI to reference, not edit)
- `implement-issue` skill folder `ponytail.md`

## 4. Change list and needed interfaces

- `subroutines/apply/offer-import-{preflight,import,verify}.md` (new).
- `SKILL.md`, `verification-gates.json`, `scripts/verify-analytics-apply.js`, `scripts/fixtures/analytics-apply/offer-import-pass/`.
- Chunks that must land first: U3 (`verify-offer-import.js --deliverable-dir` interface). Paths owned this wave: the above (read-only on U3's script).

## 5. Do-not, reasons and exceptions

- Do not edit U3's script or U2's verifier; exception: none — mismatch with evidence if their interface blocks you.
- Do not touch the blueprint (U6) or contracts tests (U6); exception: none.
- Do not name any `googleapis`, GTM API, or GA4 Admin API call in the new docs; exception: none.
- Do not change scope or interfaces on conflict; return a mismatch with evidence instead. Exception: a revised brief from A authorizing the change.
- Restated: skill-side only, zero-API wording, mismatch-not-drift unless A revises.

## 6. Ordered steps

1. Three subroutine docs (criterion 1); grep-verify zero API names.
2. SKILL.md routes + catalog; resolve-check via `resolveRouteEntries` for all three (criterion 2).
3. Gate entry (criterion 3).
4. `verify-analytics-apply.js` branch pass + fixture; self-test green (criterion 4).
5. Run section 7 command.

Advisory size: about 6 files, under 16 turns.

## 7. Commands

```bash
export AKROGON_BASE=73a9111abcc9bb23309232d33373bb1632b6281f
node .claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js --self-test
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Run `bun install` in the worktree before tests.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted grep + self-test + section 7 output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
