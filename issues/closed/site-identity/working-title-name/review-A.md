# Review A: working-title-name (check.review, initial, blind)

- Base: `577dc588b2` (AKROGON_BASE after the implement refresh)
- Reviewed head: `dc444643b9` (the tree of verified `d4c056ffe7` plus a trailer-only commit)
- Verdict: **nits**

## Scope read

plan.md (with the 2026-11-06 implementation notes and the blocker-3 ruling), brief.md done-criteria 1–7, design.md, implementation/report.md, and the full diff `577dc588b2..dc444643b9`. The product diff covers `site-draws.ts`, `generate-persona.ts`, `init.ts`, `network-plan.ts` and `arch-plan-satellite-network/SKILL.md`. Also reviewed: the recorder, the assembly `_schema_version` stamp, the test alignment, the new `working-title-test.ts` phase, and the fixture recordings, dists, expectations and README. No `AREA.md` is in the diff.

## Criteria against the diff

1. **C1 (fresh site uses `working_title`):** `previewSiteDraws` takes `site.working_title` when no override, kept name or recorded name applies and the title is not refused. `generate-persona` and the plan consume the preview name. Fixture `WTN_C1` passes. The rendered `<title>`s are Valley Route Plumbing Co, Tucson Plumbing Scout, Rio Grande Pipe Notes and Albuquerque Plumbing Answers.
2. **C2 (override wins):** the override branch comes first, before the kept, recorded and title branches.
3. **C3 (init refuses before any write):** `init.ts` runs `workingTitleRefusal` over fixed names (override, else title) on a fresh ledger, before the hosting assign and any write. Overridden sites are skipped. Init tests are in the plan suite.
4. **C4 (recorded persona keeps its name):** `recordedNames` from `01-persona/persona.json` for affected, non-kept sites, reserved before titles. A load failure routes to `runFailure` with the artifact code.
5. **C5 (refused title):** with no cycle (`updateMode` false) the site draws and records `name_reason`, and `runPlan` appends one `network-plan-name-draw` `skipped` entry per drawing site. The completed entry stays last, so the only `phase_log.at(-1)` reader (`dev-cf-pages-deploy` preflight index.ts:188) is unaffected. In an update cycle the site fails with `WORKING_TITLE_INVALID`/`WORKING_TITLE_CLASH`, and the detail names site, title and rule. A ledger-less preview is never in update mode, so it draws.
6. **C6 (fixture re-record):** L5 `e4de963765` passed verify after 5 rounds with 24 sessions. Every brief names its site's title. Recording-meta names the grant, model and units. The control config, homepage-chain and bookstore fixture are unchanged (`git diff --quiet 49c5e2f7c6 HEAD -- …` → `unchanged-ok`, rerun here). The chrome leg is accepted under the operator ruling recorded in plan.md and report.md (see N1). Dists `03c8d91a68`, expectations `c8f616a737`.
7. **C7 (checks):** cheap is green and `akrogon verify` is green on `d4c056ffe7`. `dc444643b9` adds no tree change.

Docs: `arch-plan-satellite-network/SKILL.md` now describes the init refusal and the plan name order. `fixture-network/README.md` names the current grant literal and re-record set. No other documented behavior changed (D13: `arch-define-entity/SKILL.md` stays accurate).

## Verification on the reviewed tree

- `check review-a-plan-suite: 0 implementation/check-review-a-plan-suite-1793969218609-3221120.log` (229 pass)
- `check review-a-recorder: 0 implementation/check-review-a-recorder-1793969221535-3226096.log` (recorder + assemble-page, 127 pass)
- `check review-a-expectations: 0 implementation/check-review-a-expectations-1793969249710-3226887.log`
- `check cheap: 0 implementation/check-cheap-1793969077261-3192325.log` and `akrogon verify` green (from implement, same tree)

## Paid-launch count audit

The ledger lines L1–L7 match the seven `check-u3-record-l*-*.log` files. Session counts: chart proof 2, then L1 11, L2 11, L3 14, L4 16, L5 24, L6 0 (refused before any paid stage), L7 22. That is 100 of grants[2]'s 102. No per-run bound was passed: the largest runs were L5 at 24 of 24 and L7 at 22 batch-type, and the guard stopped the 23rd launch. No unwarned overrun was found, and all paid activity is explained in report.md.

## Fixes

None.

## Nits

- **N1. Chrome strings keep the prior drawn names.** All four `fixture-network/sites/site-N/04-content/chrome.json` files keep the prior names in `not_found` and `footer_line`. Deferred because the operator ruled option 1 (2026-11-06), and pooled 1.11.3 does not render those fields. It becomes a Fix when the fixture sites move to a renderer that renders chrome (1.12.0 or later, package mode). It would then show the old name on `/404` and in the footer.
- **N2. Stale recorder header comment.** The comment at `record-fixture-weave.ts:19-21` still says "at most one repair round and one recheck session". Since `ca131f5711`, repair rounds draw on one 22-session pool. It misleads a reader about the run's cost shape but changes no behavior. Deferred as comment wording. It would become a Fix if a doc or plan sized a grant from it.
