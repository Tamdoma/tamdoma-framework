# Review A: identity-text-truth

Base: `a565da8da13ad2248cb2fedc4c9f981f94279c8b`
Reviewed head: `3989c1c5725d0b6825b1c2554e3ea2588f0d7afd` (sole leaf commit `3989c1c572`)

Blind initial review, slot A. Diff inspected in full: 3 files, 30 insertions, 30 deletions, exactly the planned scope (pool text, one SKILL.md Purpose sentence, two fixture literals).

## Verification evidence

- Criterion-3 proof: `implementation/check-c3-proof-1796300930807-2307704.log` — `bun run test:entity-identity`, 52 pass / 0 fail, `selection_ids_pinned_across_rewrite`, `pool_content_ban_uc2`, `pool_file_shape_uc1` and `site_reason frames` green. Run timing checked against the test-recency rule: the run happened after the final edit to every file it exercises (the fixture literals were edited before the run) and the worktree content at run time is byte-identical to the committed head, so the proof covers the reviewed head.
- `akrogon verify` on the committed head: green — `check-setup-…-2309955.log` exit 0, `check-cheap-…-2309955.log` exit 0; cheap log read to completion (ends with per-unit `Done` lines; the only `fail` matches are passing test titles).
- Criterion 2 read: Purpose carries exactly one rule sentence inside the pool-description paragraph, before the `about_title` and deterministic-script sentences; no other Purpose text changed (diff inspected).
- Fixture literals in the diff are verbatim copies of ed-03's rewritten `topic_focus`/`research_method` (byte-compared in the diff).
- `identity_id` lines absent from the JSON diff; record order and count intact (verified in diff and by the passing shape/pin tests).
- One commit in `origin/main..HEAD`; its message carries a `Test-Change:` trailer for `select-identity.test.ts` citing design.md's fixture-update line. (Trailer judgment is B's per the skill; noted present.)

## Criteria readout

- **Criterion 1** (model-choice read per plan.md `## Implementation notes` 2026-12-03): verdict record exists in `implementation/report.md`, 80 rows, non-blank verdicts and reasons, ids resolve. Read against the pool file: no cell's final text carries the banned examples verbatim (price ranges, fee schedules, complaint records, documented cases, line-item breakdowns, "shows its math" all absent — verified by reading the rewritten pool in the diff). The borderline verdicts (ed-08/ed-11/ed-20 subject-matter keeps, ed-03/ed-05 resolves) are reasoned and internally consistent; where I read differently, it is a different reading of a recorded choice — Nits below, no fact in the recorded evidence contradicts the choices outright.
- **Criterion 2**: met as written — one sentence, in Purpose, where the pool is described.
- **Criterion 3**: green per the proof above; pins confirm draws unchanged for the pinned seeds and the mechanism is untouched (no code in the diff).

## Docs

`arch-define-entity/SKILL.md` is the doc page describing the changed behavior and is itself the diff — the added sentence is accurate. `kit/quickref.md` describes the pool by count and keys only and stays true; no other documented behavior changed. No `AREA.md` in the diff.

## Fixes

None.

## Nits

**N1 — ed-09 `research_method` circular reading.** Reproduction: read the final text — "Checks what the sources it cites claim against what they say about local conditions and timing." On the plain reading the two sides of the comparison are the same source (its claims vs. its own statements about local conditions), which is an internal-consistency check at best and performs no comparison across sources; the method also no longer says anything distinctly local beyond repeating the topic. Why deferred: the across-sources reading (weighing claims in some cited sources against local detail in others) is coherent, the text is a recorded model choice, and a different reading opens no repair per the model-choice bar — no recorded fact contradicts it. Promoted to a Fix by: operator or chart-level direction that method texts must describe a cross-source operation, or consumer output (a brief or rendered page) reading the method as circular.

**N2 — granularity phrasing edging toward banned figure kinds.** Reproduction: ed-06 `topic_focus` "What a job really costs line by line" sits close to the banned "line-item breakdowns", and ed-19 `topic_focus` names "a ballpark figure", a figure kind in words. Both are defensible as cost/pricing subject matter — neither promises the site displays itemized artifacts or specific figures — and the rule explicitly allows pricing as subject matter. Why deferred: different reading of recorded choices; the banned examples name collection/display promises these texts do not make. Promoted by: a reader-facing page or prep output treating either phrase as a promise to show itemized figures, or operator direction that the phrases name figure kinds.

**N3 — ed-08 "fine print on bundled offers" kept while ed-11's "quotes the paperwork" changed.** Reproduction: ed-08 `topic_focus` keeps "the fine print on bundled offers"; fine print names contract text, arguably a record kind, while ed-11 `voice` was changed for the adjacent "quotes the paperwork". Why deferred: the record's reasoning is internally consistent — ed-11's changed cell was a display promise in the voice, while fine print as a discussion topic mirrors "agreement terms" in ed-11's kept topic_focus; the asymmetry is a judgment call, not a contradiction. Promoted by: operator or chart direction on whether terms-of-offers text as a discussion topic counts as a named record kind.

**N4 — method-text shape repetition.** Reproduction: ed-01 ("cross-checks … flags where they disagree"), ed-07 ("compares … marks where they disagree") and ed-13/ed-19 ("compares what the sources it cites say about X") share near-identical operation and sentence shape; two sites drawing ed-01 and ed-07 would carry near-duplicate method statements into prep. Why deferred: distinctness is pinned only for `site_reason` (criterion 3), signpost 2a explicitly accepts variety loss, and no criterion is hit. Promoted by: a network draw whose consumer output shows two sites' method statements reading as duplicates.

## Verdict

`nits` — no Fixes; criteria 2 and 3 met mechanically, criterion 1's record consistent on review read. Requesting `merge`.
