# Implementation report: client-link-save-rule

Base: `4d6c1ff7f` (origin/main at refresh; rebase produced no movement). Committed head: `400c3ab49`. `akrogon verify` on head: green.

## Changed files and reasons

- `.claude/skills/test-audit-satellite-network/scripts/link-payload-core.ts` (new, U1) — pure client-link payload decision: `LinkPlan`, `ClientLinkViolation`, `evaluateClientLinkPlan({plan, sitemap, htmlByRoute})`; no I/O.
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (U1) — `checkLinkPayload` reduced to its adapter (reads plan/sitemap, builds `htmlByRoute` from dist, same `CheckResult`/`CheckResultHalt`); `LinkPlan` re-exported.
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` (U2) — `SiteInputs` gains `linkPlan: LinkPlan | null`, parsed once in `loadSiteInputs` (null when the file is absent).
- `.claude/skills/dev-render-satellite/scripts/site-package-render.ts` (U2) — `checkPackagePagesRender` collects rendered pages into `htmlByRoute` (keyed by `pageRoute`, equals `distRoute` output) and maps rule violations to `SITE_PACKAGE_CLIENT_LINK` `SitePackageViolation`s when `linkPlan` is present.
- `.claude/skills/_shared/libraries/site-design.ts` (U2) — `sitePackageRules()` gains the `SITE_PACKAGE_CLIENT_LINK` line.
- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md` (U2 rules block + U3 Inputs) — new rule line; `## Inputs` documents `client_link_placement`.
- `.claude/skills/design-satellite-homepage/subroutines/repairs/site-design-repair.md` (U2) — same verbatim rules-block line.
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` (U3) — spec emits `client_link_placement` from `04-content/link-plan.json` (`null` when absent/malformed).
- `.claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts` (U3) — `SITE_KEYS` declares `client_link_placement`.
- `.claude/skills/_shared/scripts/check-site-design.test.ts`, `.claude/skills/design-satellite-homepage/test/design-prep.test.ts`, `.claude/skills/design-satellite-homepage/test/design-instructions.test.ts` — committed criterion tests (red-first at planning, `c01b60461`).

## Commits

- `c01b60461` test: criterion tests (planning pass, red-shown).
- `59bbb2026` refactor: rule extraction (worker U1, cherry-picked clean).
- `49f6f210b` feat: `client_link_placement` spec field + instruction (worker U3, cherry-picked clean).
- `400c3ab49` feat: save-check adapter + rules line (U2, by A).

## Proof results (all on committed head `400c3ab49`)

| Criterion | Command | Result |
|---|---|---|
| C1+C2 | `akrogon run-check --name criterion1-2-client-link-save-green -- bun test --isolate ./.claude/skills/_shared/scripts/check-site-design.test.ts` | `check criterion1-2-client-link-save-green: 0 implementation/check-criterion1-2-client-link-save-green-1793131422339-855068.log` — 10 pass: footer chrome without link fails `SITE_PACKAGE_CLIENT_LINK`, footer link inside `<footer>` exits 0 silent, link outside `<footer>` fails, home body-link-absent fails, committed home/rank packages pass silent. |
| C3 | `akrogon run-check --name criterion3-client-link-parity -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only client-link` | `check criterion3-client-link-parity: 0 implementation/check-criterion3-client-link-parity-1793131442673-858095.log` — all 26 client-link cases PASS on the extracted rule (~2 s wall). |
| C4 | `akrogon run-check --name criterion4-design-prep-spec -- bun test --isolate ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts` | `check criterion4-design-prep-spec: 0 implementation/check-criterion4-design-prep-spec-1793131442751-858097.log` — 13 pass incl. spec-field case. |
| C4 | `akrogon run-check --name u2-design-instructions-green -- bun test --isolate ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts` | `check u2-design-instructions-green: 0 implementation/check-u2-design-instructions-green-1793131427779-856934.log` — 8 pass incl. verbatim-block gate, declared-spec gate, instructions-text case. |

Supporting: `check u2-typecheck-touch: 0 implementation/check-u2-typecheck-touch-1793131428607-857122.log` (tsc on the touched renderer files); worker logs `check-u1-client-link-fixtures-1793131285272-832946.log`, `check-u3-design-prep-1793131218002-812341.log`, `check-u3-design-instructions-1793131220021-814473.log` — all exit 0 inside their worktrees.

## Refreshes

One `git fetch origin` + `git rebase origin/main` before wave 1: no movement (base `4d6c1ff7f`, head before `c01b60461`, after same). A second fetch after the U2 commit also no movement.

## Notes and limitations

- `loadSiteInputs` types `linkPlan` as `LinkPlan | null` by cast, matching the file's existing read style; a malformed plan still parses as JSON (the audit's own `readJson<LinkPlan>` equally trusts the shape).
- `linkPlan === null` skips the save-check rule — matches the optional-plan upstream invariant (traced in plan.md, no criterion case).
- U3 committed first-in-time but cherry-picked second; disjoint files, no conflicts. `site-design.md` was touched by both units on disjoint regions (rules block U2, Inputs U3) with U2's pick landing after U3's — clean.
- No `merge_checks` run (merge-turn only). No advisory entries.

## Unverified criteria

None.
