# Design: apply-change-skeleton-in-context

## Binding decisions, verbatim

### apply-change-context (#731), from issues/chart/completion-log-stops/forks/apply-change-context.md

A's pick under full autopilot, 2026-11-19, not operator words: **1a 2a 3a**.

Reason: 1a fixes all 11 wrappers where the context is built (signpost 3a), precedent context-build.ts:337-343. 2a removes the one ambiguity matching a skip shape; the reply keeps one owner. 3a: both recordings' context changes, so both are stale under the recorded-output rule; the no-change case exercises the early-end shape. The paid re-record is its own leaf (signpost 4a).
Rejected: 1b (fixes 1 of 11, duplicate text), 1c (keeps the optional hop that failed), objective reminder or hook retry (wrong layer), 2b (two owners of the reply), 3b (stale compositions recording), rewording write-content's "skip unrelated post-dispatch sequencing" (C; once injected the log step is inside the route).
Standing dissent: C prefers 2b (reply and facts header in the skeleton).
Binding avoidance mechanisms: the injection keys on the selected subroutine naming `_shared/subroutines/targeted/apply-change.md`, asserted on arch-research-keywords; the re-record leaf states that one passing run does not prove the skip rate is gone.

Exclusion: 3a (the re-record) belongs to leaf apply-change-rerecord, not here.

### Signposts (A's picks, issues/chart/completion-log-stops/forks/signposts.md)

3a fix where the wrong state is created, no new script gate; 4a recordings and synthetic fixtures, deterministic work split from re-record work; 6a consumer repos read only, no compatibility fallback.

/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/chart-issues/assets/standing-design.md

Interpretation: the done-criteria are renderer outputs with one right answer (a section is present once, absent for a non-wrapper), proven by the repo's own test runner at the real boundary (`inject-context.ts`), with one deliberate break. The skeleton wording change is model-facing; this leaf does not re-record. The two committed recordings under `.claude/hooks/tests/fixtures/apply-change-routes/recordings/` become stale for model behavior when this lands; leaf apply-change-rerecord re-records them. Their replay test keeps passing because it does not depend on the render. Whether a worker now writes its log is a model behavior this leaf does not prove.

## Leaf architecture

- Owned: `.claude/skills/_shared/scripts/context-build.ts` (subroutine section loop and the shared-file injection beside the forms/formspark block), `.claude/skills/_shared/subroutines/targeted/apply-change.md` (no-change rule, Step 5 wording), the renderer's tests (`.claude/hooks/tests/apply-change-routes.test.ts` or `.claude/hooks/tests/inject-context.test.ts`).
- Interface: the injected section gets its own title, distinct from the wrapper's `## Subroutine: targeted/apply-change` (context-build.ts:330-334), the way formspark's section is titled at context-build.ts:342; it appears once, after the wrapper section. (A,B)
- Key: inject only when the selected local subroutine file's text names `_shared/subroutines/targeted/apply-change.md` (11 wrappers do; arch-research-keywords does not). Match on file text: wrapper frontmatter has no pointer field (write-content/subroutines/targeted/apply-change.md:1-19) and wrapper edits are excluded. (A,B,C)
- Route keys differ by skill (some bind `targeted/apply-change` under `apply-change`, others under other keys, e.g. dev-build-emdash); criterion 1 reads each skill's route map. (A,C)
- Consumers of the changed render: the context-delivery check re-hashes the page bodies inside the child's own first prompt against that prompt's fingerprint lines (context-delivery.ts:143-145, 158-217) and reads no stored render, so recorded transcripts under `.claude/hooks/tests/fixtures/context-delivery/` keep passing. Page fit is judged per render (context-pages.ts:93-132); an over-limit render exits 1, which criterion 1's exit 0 covers. (A,B,C)
- Exclusions: no edit to any wrapper file, any parent SKILL.md, `_shared/common-boilerplate.md` or the log-facts contract; no hook change (the NO_LOG block on a missing declared log is correct, skill-completion.ts:285-305); no re-record (leaf apply-change-rerecord).
