# Intake: rewrite-inputs-stamp

## Source: operator door message 2026-11-20

"1 yes | 2 yes | 3 tell me exactly what you need here and how do I get it for you?" (operator in door t1xr 2026-11-20, answering Q1 "Fix the old test files? ... I set up that small leaf, and the stuck leaf waits for it", Q2 "Let it run the paid test again? ... Yes, 2 runs")

## Source: Tamdoma/tamdoma-framework#761 (issues/seeds/761-capture-website-ts-case-rewrite-halts-in.md, copied verbatim)

# capture-website.ts --case rewrite halts in prep with PAGE_PLAN_UNSTAMPED: the committed website capture inputs predate the stamped page-plan contract

Source: Tamdoma/tamdoma-framework#761
URL: https://github.com/Tamdoma/tamdoma-framework/issues/761

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-11-20-capture-inputs-stranded-by-stamped-page-plan.md

Unverified intake.

## Observation

On 2026-11-20, leaf repeats-move-to-verify (review-cost-runs) ran `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case rewrite` twice under its grant. The first run was beside another capture and the second ran alone with `--evidence-root`. Both failed in session 1 (`prep`) after about 1.5 minutes with:

```
CaptureError: capture-website: prep did not publish .spec/workspaces/website/deliverables/writing/pages/hollow-brook/manifest.yaml
    at runRewrite (.../capture-website.ts:836:47)
```

The prep child returned `HALT: prep stopped at Step 4 of extract-unit-specs with PAGE_PLAN_UNSTAMPED`. Its reply named four blockers in the committed inputs:

- B1: `website/inputs/page-plan.yaml` has no `name`, `type`, `page_type` or `keyword` stamps, so `map-unit-types.ts` exits 1. The file has 0 `page_type` lines.
- B2: that shared page plan lists `/services/` and `/new-patients/` and omits `/services/pelvic-floor/` and `/services/post-surgical-rehab/`, so it does not match `inputs/rewrite/ia/ia.md`.
- B3: `inputs/rewrite/ia/ia.md` has no `## Page Hierarchy` tree, which `stamp-page-plan.ts` needs.
- B4: `inputs/rewrite/meta-mapping.md` has no H1 column (Step 5c would fail `H1_MISSING`).

`website-rewrite.test.ts`, which replays the 2026-11-15 rewrite recording, stays green throughout, so nothing flags the stale inputs before a paid capture.

## Location

- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts` `prepHandoff('rewrite')` (:358-380): `page_plan_path` is the shared `website/inputs/page-plan.yaml`, while `ia_path` and `meta_mapping_path` come from `website/inputs/rewrite/`.
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` Step 4 and Step 5c (:793, `PAGE_PLAN_UNSTAMPED`).
- Fixture inputs `.claude/hooks/tests/fixtures/client-voice-spine/website/inputs/{page-plan.yaml,rewrite/ia/ia.md,rewrite/meta-mapping.md}`.

## Reproduction

From a clean committed worktree at `b68bc3273` (plus leaf commits that touch neither write-content nor `website/inputs`), run `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case rewrite --evidence-root <dir>`. It fails 2 of 2 times. Kept evidence: the leaf's `implementation/report.md` and `check-capture-website-rewrite-{1,2}-*.log`. Each attempt costs one paid prep session.

## Expected behavior

The rewrite case's prep publishes the manifest and the chain records, as it did on 2026-11-15 (`4f23bc1f4`).

## Urgency

This blocks any leaf that must re-record the website rewrite chain. repeats-move-to-verify criterion 3 cannot be shown, and its grant bound for this capture is used up. Workaround: none inside a leaf that does not own `website/inputs`.

## Suspected cause

Supported hypothesis (agent):

- Main condition: `5a5b8299f` (2026-11-19, "feat(page-identity): later phases read identity from the stamped page plan") made prep require a stamped page plan.
- Contributing condition: `f5be30184` (2026-11-17) moved the non-rewrite website inputs to an H1 meta-mapping and a page plan, but the rewrite-specific IA and meta-mapping, and the stamps the shared page plan now needs, were not updated.
- Contributing condition: replay tests read only recorded outputs, so no test exercises committed capture inputs against prep's current contract.

Files read:

- `capture-website.ts` (:358-380, :826-840)
- `extract-unit-specs.md` (:791-793)
- the prep child's `return.txt` from the second run's kept evidence

Not inspected:

- whether the happy, refine and repair cases, which share `website/inputs/page-plan.yaml`, would also halt now.
- `map-unit-types.ts` and `stamp-page-plan.ts` source.

Related reports: none found. Searched Tamdoma/tamdoma-framework, all states: own reports since 2026-11-18 (limit 30), "PAGE_PLAN_UNSTAMPED" (limit 10) and "stamped page plan capture" (limit 10). #729 is the leaf's source issue, a different defect.

## Source: relayed by w-framework t1xw 2026-11-20

repeats-move-to-verify failed blocked@implement at 08:37; blocker in issues/open/review-cost-runs/repeats-move-to-verify/implementation/report.md `## Blocker`.

## Source: operator decisions relayed by w-framework t1xw 2026-11-20

Relayed by w-framework t1xw 2026-11-20 as the operator's answer in the watch session: "(1) chart the inputs leaf that brings website/inputs (shared page-plan.yaml, rewrite/ia, rewrite/meta-mapping.md) to the stamped page-plan contract from 5a5b8299f; (2) new rewrite capture grant approved: at most 2 capture sessions, effective once the inputs leaf merges." It matches the door answer and adds the start condition: the grant is effective once the inputs leaf merges.

## Agent findings

## Scope
