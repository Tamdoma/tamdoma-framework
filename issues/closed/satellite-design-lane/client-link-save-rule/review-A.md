# Review A: client-link-save-rule

Base `4d6c1ff7f`, reviewed head `400c3ab49` (4 commits: test-first `c01b60461`, extraction `59bbb2026`, spec field `49f6f210b`, save-check adapter `400c3ab49`).

## Verification evidence

- Plan-to-diff: all D1–D5 landed; one recorded plan refinement (Implementation notes 2026-10-27: `SITE_KEYS` and both verbatim .md blocks re-owned per unit-test-ownership) — judgment matches the plan-issue ownership intent.
- Extraction fidelity: `git show` of the old `checkLinkPayload` vs `evaluateClientLinkPlan` — decision body verbatim; only `filePath → html` read and `CheckResult` assembly moved. Route dedup, `rankRoute`, both violation loops, I5 host match, ranked-list item rule unchanged.
- Proofs on head: `check criterion1-2-client-link-save-green: 0`, `check criterion3-client-link-parity: 0` (26 cases), `check criterion4-design-prep-spec: 0`, `check u2-design-instructions-green: 0`, `check u2-typecheck-touch: 0`; `akrogon verify` green per report.md.
- Live contracts: `check-design-instructions.ts` verbatim-block gate satisfied (test green); `SITE_KEYS` declares the new spec key; `SiteInputs` literal constructors — none outside `loadSiteInputs` (grepped).
- Docs: `site-design.md` + `site-design-repair.md` fenced blocks updated; `test-audit-satellite-network/SKILL.md` check table still accurate; `dev-render-satellite/SKILL.md` and `skills/AREA.md` describe the save check generically — no documented behavior changed, no dead pointers.
- `learnings/LESSONS.md` untouched — no claim to verify.

## Judgment calls

- `design-prep.ts` wraps the plan read in `try/catch` → `null` on malformed JSON. Intentional per brief D5 (informational field, no prep halt); consistent with optional-plan invariant.
- `checkPackagePagesRender` keys `htmlByRoute` by `pageRoute(url_path)` — equals `distRoute` on emitted files; render-failed routes absent → `route_page_missing`, matching the audit's missing-file semantics.
- `/404` enters `htmlByRoute` harmlessly (not a sitemap route, never inspected) — mirrors audit's dist walk.

## Findings

None at the Fix bar. Two Nits considered and dropped as no-defect: `evaluateClientLinkPlan` returns `routes` used only by the audit detail (harmless shared surface); `expected`-route ordering between `SITE_PACKAGE_RENDER` and `SITE_PACKAGE_CLIENT_LINK` violations is stable and harmless.

## Verdict

`ready`
