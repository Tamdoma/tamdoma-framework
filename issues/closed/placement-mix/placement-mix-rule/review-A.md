# Review A: placement-mix-rule

- Base: `f666599e0` (AKROGON_BASE after the implement refresh)
- Reviewed head: `dda24b96a` `fix(placement-mix-rule): photo finding covers per-entry defects; placements vary by page fit`
- Diff: 2 files, +3/−3 lines. `debate: "no"` — no positions/rebuttals expected.

## Criterion checks

### Criterion 1 — no set-sameness fail rule; `photo` row covers only per-entry concrete defects

Met. Step 3 Photos paragraph (line 94) now judges photo failure per entry during P1 on the entry's page PNG and states set/mix/count sameness is never a failure with no `photo` finding naming it. Step 4 `photo` row (line 109) is `P1 fail: concrete defect in one photo entry` with `entry_index` naming the defective `entries[]` index. Evidence: `check no-set-rule: 1 .../implementation/check-no-set-rule-1792580800527-1483384.log` (exit 1, no matches on `dda24b96a`), plus the diff itself.

### Criterion 2 — producer and reviewer state the same rule

Met. The photo-gate bullet (line 46) reads choose-by-page-fit, vary where pages allow, sameness never a failure, no required mix — the same rule the reviewer text states. Evidence: `check same-rule: 1 .../implementation/check-same-rule-1792580800528-1483386.log` (no must-mix instruction remains).

## Plan and design conformance

- D1-D7 all landed. D4 respected: `verify-rendered-review.ts` and `verify-rendered-review.test.ts` untouched — the `PHOTO_REPAIR_REQUIRED` halt still fires on any `photo` finding and the "placement mix repeated" fixture strings stay as halt-path inputs.
- Exclusions respected: no layout pair rule changes, no `issues/` paths on the branch, `satellite-review-records.ts` finding fields `{photos_path, entry_index, failure}` unchanged and still match the row's field list.
- Design's open question answered correctly: grep over `.claude/skills/*.md` for the placement-type names returns only the two owned files plus two unrelated `dev-build-astro` hits (a comment and an unrelated usage); `photo-gate.ts`'s "layouts look better and more varied" request line is a generic prompt, not the set rule.
- Report complete: refresh recorded (`152ea7a23` → `f666599e0`), proofs cited with kept logs on the reviewed head, `akrogon verify` green (`check cheap: 0 .../implementation/check-cheap-1792580839723-1493383.log`, `verify leaf dda24b96a...: green`).

## Docs

No `AREA.md` in the diff. The only documented behavior change is the two owned rule passages; no stale doc claims introduced. The Photos paragraph sits inside Step 3 (P2 section) while describing a P1 mechanism — it explicitly names P1, is the design's owned surface, and has no behavioral consequence; noted, not a finding.

## Verdict

ready
