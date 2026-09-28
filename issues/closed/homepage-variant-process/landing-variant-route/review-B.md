# Review-B: landing-variant-route (check.review)

- Base: `e82caed8ab25b47f5f0ffed1c72ed1cf130934ce`
- Reviewed head: `e1239972329b38c00aa8e99f4e6366e7cafcad5c`
- Scope: whole initial diff (debate: no, no positions/rebuttals expected). Blind; no peer review read.
- No `AREA.md` in the diff, so no area-path listing applies. No `issues/` files on the branch.

## Criterion evidence (plan C1-C17)

- C1: frontmatter triple matches website YAML verbatim (prep/exec/finalize + content-verify + audit with `rendered-variants`/`design-variant-batch`). Diff read.
- C2: Phase 3b Action 1 passes `landing: true`, `client_direction`, `landing-page.md`; variants file never reaches workers. Diff read.
- C3: outputs `variant-01..03` only; no 7-10, `_preview-links.md`, or fold/mobile subroutines; re-run note names the three phases with `phase`+`scope`. Diff read.
- C4: 480 drops spacing/form/button tokens; 989 names rendered-review evidence; Tier 2 rows deleted; 1344 points to `rendered-variants`. Diff read.
- C5: `landing` boolean optional after `reference_url` in SKILL.md and in `variant-planner.md`, copied to `meta.landing`. Diff read.
- C6: `bun test ./.claude/hooks/tests/validate-handoff-schema-landing.test.ts` → 4 pass, 0 fail (rerun). Real registry + real validator, no mocks; `"yes"` rejected with the fixed boolean message.
- C7: `landing-pass` has `meta.landing: true` + full five-key block; briefs cover the facts in free prose; same copy path. Fixture read.
- C8: gate at end of `verifyPlan`, four codes, strict `=== true` gating with skip otherwise; `bun run test:variant-plan` → `[PASS] (5 pass, 11 fail)` (rerun). Each fail trigger grepped in its named dir.
- C9: route, context_loading entries, catalog rows, and both subroutine files deleted; owned-files grep → empty (rerun).
- C10: mandate test uses `prep/variant-planner` + `validation/visual-validation` with unchanged assertions; catalog 90→88 / 74→72 matches exactly the two deletions; browser-pack rows removed and renumbered 1-5. Diff read.
- C11: `landing-measures.mjs` measured-only, called only when `meta.landing === true`, merges `first_screen.{360,1440}` + `conversion_actions`; non-landing JSON shape unchanged. Code read.
- C12: Step 2b judges first screen at both widths, single destination, form at 360; approved nav not a failure; failures are `functional` repairs. Diff read.
- C13: 782 check deleted, Action 2 keeps approved nav + single intent, Action 6 reworded; `_shared/.../no-navigation.md` has no diff. Diff + status read.
- C14: leaf E2E JSON re-read: `approved-nav` 1 destination (`#signup`), `two-actions` 2 destinations, both with 360+1440 screens.
- C15: `git status` shows no diff under `test-verify/` or `no-navigation.md`; `mockup-content` route untouched.
- C16: `test:variant-plan`, `test:variant-review` (13 cases, real Chrome), `hooks:verify`, `skills:scan`, `contracts:verify` all exit 0 per report with pasted output; I reran the fast subset to confirm HEAD state. `framework:verify` is red only on two failures proven identical at base via detached worktrees: `lint` (19 findings, byte-identical diff, none in touched files) and `test:schema-version-bumps` (zero schema diff in this leaf). All 49 post-lint framework steps pass individually. Per precedent this reads as "no new errors in touched files": satisfied.
- C17: `.temp/homepage-variant-process/landing-variant-route/` holds `test-variant-plan.log` (exit 0) plus `approved-nav/` and `two-actions/` runs (exit 0, JSON + screenshots). Artifacts listed and JSON re-read.

## Design and behavior checks

- Exclusions respected: no landing-only nav/hero/animation policy, no per-variant copy map, coverage verifier and shared nav validator unchanged, no build-script changes.
- R1 validator change is one line, boolean-only; `requiresVerification` covers only path/deliverable entries, so no `verified_inputs` obligation is introduced for `landing`. No test pinned the prior lax behavior; full selftest green.
- `landing` absent from `shared_inputs` matches the `reskin` precedent (prep-only input). Correct.
- Nav exclusion in `conversion_actions` is required by C14 (an `approved-nav` fixture with nav links must report one destination) and documented in both the module and Step 2b. The subroutine's screenshot/source fallback covers non-`<nav>` header links.
- `validation.md` describes handoff validation only in generic layers; the R1 change contradicts no documented behavior. No documented behavior changed elsewhere.
- Tests match criteria with no mocks of units under test; assertions pin exit codes, JSON counts, and one fixed validator message. No prose-wording tests.
- Ponytail: minimal diffs throughout (1-line validator fix, two eval strings, fixture copies per plan, deletions over additions). No new dependency or abstraction.

## Findings

- N1 (nit): `design-create-mockup/kit/quickref.md` Inputs table omits the new `landing` row. Reason: minor doc gap only; the table was already out of sync in both directions before this leaf (missing `annotations_path`, phantom `content`/`navigation` keys), so a one-row add would not make it correct and a full sync is out of scope. Authoritative manifests are correct. Consider adding the row or scheduling a table sync.

No Fix: no wrong behavior, broken contract, or concrete defect found.

## Verdict

`nits` — merge-eligible; N1 is a non-blocking doc note.
