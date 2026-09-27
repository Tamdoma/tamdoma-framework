# Review A: landing-variant-route

- Base: `e82caed8ab25b47f5f0ffed1c72ed1cf130934ce`
- Reviewed head: `e12399723` on `landing-variant-route`
- Debate: no (no positions/rebuttal artifacts expected or present)

## Verification evidence

- `bun run test:variant-plan` → exit 0, `[PASS] variant-plan fixtures verified (5 pass, 11 fail)`; each landing fail fires its intended code (FIELD/COPY/CONTENT/FORBIDDEN).
- `bun test ./.claude/hooks/tests/validate-handoff-schema-landing.test.ts` → 4 pass, 0 fail; `landing: "yes"` rejected with boolean type error.
- `bun run test:variant-review` → exit 0, `self-test ok: 13 cases` in real Chrome; `approved-nav` reports one destination `#signup`, `two-actions` reports `#signup` + `#demo`.
- `bun run contracts:verify` → `contracts: ok` (pre-existing backlink-portfolio warnings only).
- `bun run skills:scan` → `compliant=82 failures=0`.
- `bun run hooks:verify` → exit 0; `context-loading-coverage.md` unchanged (nothing to commit).
- Owned-files grep for `landing-variants|validation/above-the-fold|validation/mobile-first` → empty; both subroutine files deleted.
- E2E logs present under `.temp/homepage-variant-process/landing-variant-route/`; `approved-nav/variant-01.json` has `first_screen` 360+1440 and one `conversion_actions` entry; `two-actions` has two.
- `git status` clean; no diff under `test-verify/`, `mockup-content` route, `_shared/.../no-navigation.md`, or `.claude/schemas/`.
- `bun run lint` → red, but zero findings in files touched by this diff (verified by intersecting lint output paths with the diff file list). `test:schema-version-bumps` fails on `browser-pack.schema.yaml`, unchanged in this diff. Both are base-red, matching the report's claim.

## Criteria spot-checks

- C1/D1: frontmatter phases match website triple verbatim; `mockups` is `design-variant-batch` execution, parallelizable.
- C2/C3/D3: Phase 3b rewritten; `landing: true` + `client_direction` + `landing-page.md` in prep handoff; output `variant-01..03` only; no `_preview-links.md`; re-run note names the three phases with `phase`+`scope`.
- C4/C13/D4/D5: 480 drops spacing/form/button tokens; 782/789/793 drop no-navigation; 989/1172-1173/1344 updated; shared `no-navigation.md` untouched.
- C5/C6/D6/D14: `landing` boolean optional after `reference_url` in SKILL.md and variant-planner.md; validator fix (`validate-handoff-schema.ts` optional-boolean check) is the minimal correct change — without it C6 could not hold.
- C7/C8/D7/D8: landing block + brief rules documented; verifier gates only on `meta.landing === true`, checks run after requirement checks (N2); forbidden fixture ships a readable `landing-page-variants.md` so FORBIDDEN fires, not DANGLING_PATH.
- C9/C10/D9/D10: route, context_loading entries, catalog rows, subroutine files gone; hook test uses `prep/variant-planner` + `validation/visual-validation`; browser-pack rows deleted and renumbered 1-5.
- C11/C12/D11/D12: `landing-measures.mjs` measured-only; call site gated on `meta.landing`; Step 2b judges first screen, single destination, form at 360; nav excluded from `conversion_actions` — consistent with C14/D12 ("approved navigation is not a failure"), which wins over the literal "all a[href]" wording in D11.
- N1: Phase Index rows renumbered correctly (mockups-prep/mockups/mockups-finalize at 7-9); Prerequisites row updated; `phase-actor.test.ts` 35 phases and `user-phase-gate.test.ts` index 30 verified against frontmatter (deployment-prep is the 31st entry, 0-based 30).
- C16: five of six suites exit 0; `framework:verify` red at base for unrelated reasons (lint findings all in untouched files; schema-bump failure on an unchanged file). No new failures introduced by this diff.
- C17: E2E logs and outputs verified on disk.

## Findings

### Nits

- N1: `_variant-assignments-landing.yaml` declares `total_variants: 1` with one variant entry; plan F20 said "3-variant ids for planFields". Harmless — the self-test only exercises `variant-01` and `planFields` resolves it correctly — but the fixture diverges from the planned shape.

### Fixes

None.

## Verdict

`nits` — all acceptance criteria verified or proven base-red for unrelated reasons; one cosmetic fixture deviation.

## Merge evidence (slot A)

- Rebase: none needed; `origin/main` was already at base `e82caed8a` (0 commits ahead). Reviewed head `e12399723` pushed unchanged.
- Checks post-fetch: `hooks:parity` exit 0 (17 pass), `contracts:verify` exit 0 (`contracts: ok`), `test_changed` exit 0, `hooks:selftest` exit 0 (1730 pass, 0 fail).
- Push: `e82caed8a..e12399723 HEAD -> main` fast-forward; `git merge-base --is-ancestor e12399723 origin/main` confirmed landed.
- `akrogon phase merged` → `issue complete homepage-variant-process`.
- Broadcast: delivered to DISCORD_WEBHOOK_URL_1 and DISCORD_WEBHOOK_URL_2.
