# Review A: writer-move-duties

- Base: `fe9b363b3709a61f738a3fd6aa77186c11edd4a8`
- Reviewed head: `02cfae2d35fbf155fa043a23ba9813aabdc528a1`
- Diff: 4 files — `page-kind-home.md`, `page-kind-about.md`, `phases/prep.md`, `test/direction-instructions.test.ts` (+83/−13).
- Verification evidence: `akrogon verify` green on head (implement pass); criterion proofs `check instructions-green: 0`, `check c4-direction-gate: 0`, `check c4-summit-replay: 0`, `check c4-brief-schemas: 0`, all cited in `implementation/report.md`.

## Criterion check

1. Home drops all five ordered-move bullets and about drops the opening move plus the ordered scope/method/values/geography/next-step sequence; both carry "The section plan comes from `direction.section_intents`." verbatim. Met.
2. Home fidelity wording matches the design's correction text verbatim (identity-only fields + self-description ban; supplied-geography/`supplied_facts` local claims; `[[BODY_LINK_HOST]]` never in the final paragraph + footer renderer-owned; who-writes anywhere under no heading with named-people bound). About keeps identity grounding naming `site_reason`, the self-description ban, its Validation lines, the supplied-facts splice and every link rule; the conditional timeline survives. Met.
3. `prep.md` binds `section_intents` to the site's own editorial moves (never a restatement of the page kind's duties) and `reader_purpose` to this publication's own words (never a sibling sentence pattern). Met.
4. No schema, script, fixture or recording touched; direction-gate 6/6, client-voice-spine 186/186 (real `prepare-briefs` reproduces recorded briefs), brief-schema suite 22/22 green on the head. Met.

## Consumer/doc sweep

`write-review-copy/subroutines/lanes/satellite.md` Page job, `kit/quickref.md` direction-precedence paragraph and `subroutines/shared/disclaimer-instruction.md` checked live — unchanged and still valid: none names a removed move. Repo-wide grep for the removed move phrases finds matches only in the new test's own patterns and unrelated fixtures. No AREA.md touched; no documented behavior beyond the three edited instructions changed. `write-satellite-batch/SKILL.md` and `write-satellite-content/SKILL.md` name no duties.

## Findings

Fixes: none.

Nits:

- N1 — `Test-Change:` trailer on commit `877cacf17b` names the file and added criteria but does not state that no existing expectation changed, the phrasing the trailer rule asks of a commit adding cases to an existing file. Deferred: the trailer guard only checks the cited path, and the diff shows no existing expectation touched. Promotable to a Fix only if the trailer wording is held to its full form.
- N2 — Criterion-1 absence assertions are bounded phrase patterns, so a reworded move prescription could re-enter undetected (already recorded as a limitation in `implementation/report.md`). Deferred: a semantic move detector is machinery the brief does not require, and review judgment covers rewording. Promotable if a concretely worded formula resurfaces that the patterns miss.
- N3 — "The section plan comes from `direction.section_intents`" now sits beside the existing "`direction.section_intents` steers the section plan" line and the Inputs bullet, three statements of one fact. Deferred: the brief demands the section-plan statement and the two older lines are pre-existing text outside the leaf's scope to rewrite.

## Verdict

nits — all four done-criteria met with green proofs on the reviewed head; findings are non-blocking.
