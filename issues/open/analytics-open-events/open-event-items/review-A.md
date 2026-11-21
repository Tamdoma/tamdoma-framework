# Review A: open-event-items

Initial review, 2026-11-21. Base `54fddd087bae396f725591f5dd5ffdc8f04bb4d2`, reviewed head `2f785910c336e00b0ae49c761c82e1fbf9858d75`.

## Verification evidence

- `check impl-open-items: 0` `check-impl-open-items-1795278200640-925852.log` — 5/5 planned tests pass (literal lines, one-block rerun, bound/unbound ga4-direct, constants agreement, storefront gating).
- `check impl-resolver-ecom: 0` + `check impl-resolver-full: 0` — criterion-5 case green, full resolver suite 139 pass.
- `check impl-removed-text: 0` — all removed literals absent; my own grep over `.claude` confirms zero remaining `container.load`/`load_strategy`/`load_inject`/slot-token references outside test fixtures.
- `check impl-contracts: 0` (272 expects, offer-import section pinned), `check impl-csp-stage1: 0`, `check impl-contracts-verify: 0` (pre-existing unrelated warnings).
- `akrogon verify` receipt: `verify leaf 2f785910c336e00b0ae49c761c82e1fbf9858d75: green`.
- `learnings/LESSONS.md` removals: none in diff. `AREA.md` files named by the diff: none.

## Decisions vs. diff

- D1/D2 script: `scripts/open-event-items.ts` matches — gtm reads `customEvent` trigger `arg1` with `arg0 === '{{_event}}'`; ga4-direct reads `goals[].ga4_event` minus constants minus `on: 'click'` `custom_events` names; storefront item only on a supplied string `inputs.ecommerce_platform` from the raw handoff; exports both constants; `--date` supported.
- D3 lines byte-exact, em dash included.
- D4 block mechanics verified by the rerun test: markers replaced in place, `Contact GTM owner` writer line survives, marker pair count stays one per file. Unbalanced markers throw. Missing headings append at EOF.
- D5 run point: `### Final: Write Log and Return` runs after log write on routed dispatch; `default` and `plan` routes carry identical entries; guard is the "Plan route only" comment.
- D6: all five named slots plus `{platform_section_title}` removed; kept placeholders match (`{project_slug}`, `{ecommerce_platform}`, `{generated_date}`, `{container_type}`, `{spa_mode}`, `{consent_mode_section}`); marker pair under the heading; `write-deliverables.md` Steps 5/9 updated.
- D7: blueprint `inputs.ecommerce_platform: custom` + Phase 4h open-item prose.
- C6: `container.load` gone from schema/template/container-type; three platform example sections gone from `goal-event-mapping.md`; GTM head snippet and head checklist line gone from `implementation-guide.md.j2`; offer-import section intact (contracts test green).
- Consumers read-only: no `dev-build-astro` file edited; csp-spine stage-1 green; no recording touched.
- `Test-Change:` trailers in `b9a3fdac5c`, `b1c29fdbdb`, `3b4fe0353a` each cite a done-criterion plus the real output contradicting the old expectation (ga4-direct.md backticked `generate_lead` reference; resolver producing no `resolved_fields` row for optional inputs). Both corrections keep the locked outcome asserted.
- Test quality: the suite spawns the real script binary on real fixtures — no mocking of the unit under test; each done-criterion has a test that would catch its failure.

## Findings

No Fixes. Nits:

- **N1 — `--date` override and `expected.json.date`/`storefront` fields unexercised.** Reproduction: `grep -- --date` in the test file returns nothing; every test asserts `new Date().toISOString().slice(0,10)` against the default path, and `expected.json`'s `date` field is never read (nor `storefront`, where `magento` is hardcoded). Deferred: no done-criterion names `--date`; it exists only for testability and a missing fixture field asserts nothing today. Would promote if `--date` becomes an operator-facing flag or a date-parsing defect appears.
- **N2 — "Plan route only" is a prose guard; `default`-route plan runs are ambiguous.** The Final step's only gate is the comment `Plan route only`. A direct invocation that resolves `default` in plan mode produces identical deliverables; whether the script runs depends on reading "plan route" loosely or strictly. Deferred: the brief's scenario is the blueprint path (`route: plan`), which is exercised and correct; making the gate route-agnostic or renaming would be a plan-level wording change, and no consumer fails today. Would promote if a plan-mode run is observed shipping deliverables without open items.
- **N3 — ga4-direct agreement test accepts any backticked name in ga4-direct.md.** `` `pageshow` `` and `` `click` `` are backticked in that file (DOM events, not sent GA4 events), so a bogus constant named after them would pass the C3 guard. Deferred: the constants are correct today and the test correctly caught the original over-strict literal; the weakening is inherited from my Test-Change correction. Would promote on the next constants change.

## Report audit

`implementation/report.md` maps every criterion to a run-check log on head `2f785910c3`; the noted limitation (SKILL.md subroutine table never carried `container.load.*` keys) matches the live file. No grant-covered operations in this leaf; no count lines owed.

## Verdict

`nits`
