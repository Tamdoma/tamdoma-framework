# Review A — landing-copy-sequence

- Base: `9b83da420` (origin/main at refresh)
- Reviewed head: `88cd0c3a6` (14 commits)
- Worktree clean; `akrogon verify` receipt green on head.

## Verification evidence

- `check client-voice-spine-green: 0` — 139/139 (`implementation/check-client-voice-spine-green-1792285907581-78750.log`)
- `check framework-verify: 0` — cheap chain (`implementation/check-framework-verify-1792285935504-81028.log`)
- `verify leaf 88cd0c3a6...: green` (`implementation/check-cheap-1792286013542-108870.log`)
- Recorded drafts inspected: `happy/02-copy-prep` + `03-copy-execution` RESOLVED with `_path` inputs only, `execution-missing` MISSING on `section_sequence_path` (no session), `wireframe` RESOLVED `mode: direct`/`route: wireframe`.

## Done-criteria trace

1. Drafts admit with no wireframe/overlay — recorded draft-reports show `campaign_brief_path`/`audience_path`/`conversion_path`/`voc_research_path` (+`section_sequence_path` on execution), no `wireframe_path`, no free-text offer keys. Met.
2. Fresh real runs write sequence + deliverables — re-recorded happy artifacts contain `prep/section-sequence.md` and all 9 sections in order; VOC/voice refusals re-recorded. Met.
3. Execution without sequence halts — `execution-missing/01-copy-execution/draft-report.json` status MISSING, `missing_fields` contains `section_sequence_path`, no `session.json`. Met.
4. Direct wireframe mode drafts — `wireframe` case: mode direct, route wireframe, `prep/wireframe-spec.md` + `landing-page.md` written. Met.
5. stop/neutral/no-voc/no-voc-approved outcomes kept — re-recorded; `resetCase` restores the `approved-copy.md` removal. Met.

## Findings

### F1 — SKILL.md subroutine catalog still advertises retired input keys (Fix)

- **Where:** `.claude/skills/write-draft-landing-copy/SKILL.md:275-277` (subroutine catalog rows for `prep/awareness-stage-classifier`, `prep/section-sequence-planner`, `prep/trust-signal-planner`).
- **Defect:** the catalog's Inputs column lists `campaign_brief`, `audience_notes`, `conversion_goal`, `context_note`, `Unaware`, `awareness_mode`, `voc_synthesis`, `testimonials`, `brand_assets` — keys the subroutines no longer accept. Each subroutine's own Input table now requires `campaign_brief_path` (and `audience_path` where applicable). Two rows in the same file were updated (`voc-research-synthesis`, `hero`, `benefits`, `wireframe-spec`); these three were missed.
- **Realistic source:** an agent or operator composing dispatch inputs from the catalog — the catalog exists to name subroutine inputs — supplies `campaign_brief` and the dispatch lacks `campaign_brief_path`.
- **Consequence today:** the catalog actively misleads dispatch composition for three of the four prep subroutines; it also contradicts plan D5 ("catalog keys updated").
- **Gap:** documented-behavior contract + plan checklist item 1.

### N1 — `checkLandingPage` verifies count/position, not heading names (Nit)

- `check-writing-pages.ts` landing branch maps sequence entry i to `##` section i positionally. A page with sections written in the wrong order or with a missing named section but the right count passes the script. The spine test uses the same positional convention and `content-writing-coverage`'s manual cross-reference covers names in practice. Promoted to Fix when a sibling verify leaf needs the script to catch name/order drift alone.

### N2 — `wireframe/meta.json` says `"blueprint": "advertising-landing-page"` though the run is `mode: direct` (Nit)

- The field carries the capture TARGET constant, not the run mode; `handoff.json`/`draft-report.json` carry `mode: direct` truthfully. Could mislead a reader scanning meta. Defer; recording metadata is consumed by tests that read the handoff.

### N3 — `stageSpecs('wireframe')` silently falls through to `copyPrepSpec` (Nit)

- `runCase` bypasses `stageSpecs` for wireframe, so the fallthrough is unreachable today; if a future caller asks `stageSpecs` for the wireframe case it gets a copy-prep spec instead of a `fail()`. One-line guard; deferred.

## Notes (checked, no finding)

- `sections/hero` `inputs:` declares `section_sequence_path` required — route-scoped receiving contracts apply only to each route's first entry; hero is first entry only for `execution`. Correct.
- SKILL.md `inputs:` manifest retains `wireframe_path` etc. — the documented fallback contract for no-route direct drafts (the legacy wireframe call shape). Per plan D5.
- `check-writing-pages` landing selection keys on `write.skill === 'write-draft-landing-copy'` — a different skill writing the same shape exits 2 naming the missing `inputs.output_path`, loud not silent.
- `landing-page-variants.md` removal from blueprint 2b — design correction; sibling phases' references stay theirs (D9b).
- Trailer-only commits `97c651f1c`, `88cd0c3a6` — the allowed Test-Change citation exception; 243 paths cited.
- `capture-review.ts --lanes` — narrow record filter; other lanes' recordings unchanged.

## Operator actions

None.

## Verdict

`fix` — one docs-contract Fix (F1); B repairs it (catalog key updates in SKILL.md).
