# Design: photo-gate-holds-reply

## Binding decisions, verbatim

From issues/chart/satellite-walk-gates/forks/walk-gates.md `## Taken`, A's pick under Full autopilot, 2026-12-02 (not operator words):

2b. A blocking route-scoped verification gate for dev-render-satellite's `photo-gate` route (new `.claude/skills/dev-render-satellite/verification-gates.json`, pattern of write-satellite-content's `chrome-copy-complete`) refuses completion unless every affected site holds a schema-valid `06-images/photos.json` written during the current visit to the phase (file time at or after the phase entry, the hook's `isStaleLog` rule and tolerance). A refused completion keeps the walk at network-photo-gate, so a later dispatch carrying `--reply` is accepted. Plus two consumer floors for walks entered past the gate: design-prep refuses an affected site with no `photos.json` before it emits any unit (above `emitPlanOnly`), and render-sites refuses one in its before-write pre-pass for targets at or above `PHOTO_MIN_VERSION`, before any frozen bundle runs; each halt names the site and the route to answer the gate. `loadPhotosFile` stays unchanged. photo-gate.md step 3 says a later dispatch may carry the reply. The leaf retires learnings/history/2026-09-28-noncheckpoint-phase-cannot-hold-reply.md.
Reason: the class is "a non-checkpoint phase that needs an operator reply"; the phase-visit gate is its complete stop, from one writer's record. Signpost 2a's one-source rule holds: all three checks read the same file.
Rejected: 2a floors only (re-entry passes on the old file, the reply-later refusal stays); 2c `checkpoint: true` (second operator stop each walk, approve or SKIP advances without the file); a halt inside `loadPhotosFile` (refuses legal peers, misses frozen bundles); the CLI printing `HALT:` (rests on the forked agent relaying text).
Standing dissent: C holds that file time is not the gate's own record (a restore or copy changes it) and that the gate is a second check of one fact.

Correction 2026-12-02 (A, from final-shape checks), the parts binding here:
- 2b site set: the gate checks the same targets the CLI wrote, the handoff's `site_ids` when present, else `affectedSites(ledger, config)` (photo-gate.ts:411, :659-663) (C).
- 2b clock: "written during this visit" means file time at or after the phase's `phase_entered_at` read from workspace state.md, minus the hook's 100 ms tolerance. Not the dispatch's `openedAt`, which `isStaleLog` uses (skill-completion.ts:1072-1075); a reply written in an earlier dispatch of the same visit must pass (C).
- 2b inputs: dev-render-satellite declares only `network_id` as a required string input, so the gate's args bind `${network_id}` and the script resolves paths through the network path helpers (verification-gates.ts:262-279 `bindDeclaredKey`). How the script learns `site_ids` and the entry time is open for the plan (B,C).
- 2b worker step: photo-gate.md gains the final `bun .claude/hooks/scripts/run-verification-gates.ts --handoff $ARGUMENTS` step (pattern of design-satellite-homepage SKILL.md), else every answered dispatch blocks `GATE_UNRUN` (skill-completion.ts:449-452, :515-516) (B).
- 2b floors: `PHOTO_MIN_VERSION` is exported from one place and render-sites imports it, never a second literal (C).

Signposts (A's picks, issues/chart/issue-loops/forks/signposts.md): 1a, 2a and 4a apply. Operator instruction for this session: reduce code first; add code only where complexity is not the cause. Here the cause is a prose-only hold, so the added gate script and two floors are permitted.

Excluded here: decision 1a (variety pairs) belongs to leftover-pairs-reach-gate. The photo-gate CLI's `HALT <code>` lines without a colon (photo-gate.ts:768-770 vs halt-signal.ts:13) are recorded only, not changed. The blueprint keeps `checkpoint: false`.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation: every check here has one right answer (a file exists, parses, and was written at or after a recorded time), so scripts decide. Criterion 1 is a bug fix shown red first and must exercise the hook completion path, because the lesson's original miss was a test that called the gate function directly. Tests use temporary network roots and workspace state; no live, paid or outside call. Fixtures that build or design-prep without a `photos.json` seed a valid empty one rather than a `"{}"` stub.

## Leaf architecture

Owned surfaces:
- New `.claude/skills/dev-render-satellite/verification-gates.json` with one blocking gate, `routes: ["photo-gate"]`, args `${network_id}`, and its check script under `.claude/skills/dev-render-satellite/scripts/`.
- `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md` step 3 text and the final gate-run step.
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts`: the missing-file floor above the network-plan emit, for sites resolving at or above `PHOTO_MIN_VERSION` through the renderer-version helpers it already imports (B,C).
- `.claude/skills/dev-render-satellite/scripts/photo-gate.ts`: records its resolved target list on every run, `awaiting_reply` included, in a network-level record the gate script reads (C). The gate refuses a missing record and one written before `phase_entered_at`, by the same clock rule as `photos.json` (B,C). The record lives outside every folder the build record hashes as an input, so a gate run never marks a build stale at approval (resolve-gate.ts input check) (C, not verified against the hash list; the plan confirms).
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts`: the floor in the before-write pre-pass for targets at or above `PHOTO_MIN_VERSION`.
- `PHOTO_MIN_VERSION`: exported from one module and imported by photo-gate.ts and render-sites.ts.
- `learnings/LESSONS.md` line and `learnings/history/2026-09-28-noncheckpoint-phase-cannot-hold-reply.md` `Applied` line.

Consumers that rely on the changed state:
- `.claude/hooks/posttool/skill-completion.ts`: a failed or unrun blocking gate makes the completion `null`, so `processProgression` does not run and the phase stays (read 2026-12-02; route-bound gates observed running with `bun test --isolate ./.claude/hooks/tests/gate-route-binding.test.ts ./.claude/hooks/tests/completion-result-notice.test.ts`, 70 pass, main 538f99ce31).
- `.claude/hooks/posttool/posttool-core.ts` `checkedProgression`: a later dispatch is accepted because `openedAt > phase_entered_at` while the phase has not advanced.
- `loadPhotosFile` callers (site-dist.ts, satellite-review-records.ts, network-text, verify-rendered-review.ts) keep the lenient read.

Open for the plan:
- The target record's path and shape, and how the gate script reads `phase_entered_at` from workspace state.md.
- Whether the skill-completion hook's operator gate-excuse path (`gateExcused`) can pass this gate; the consumer floors still stop design and build either way.

Leaf-review correction 2026-12-02 (A's pick): the gate runner binds only non-empty string inputs and passes no handoff path (verification-gates.ts:262-279, :801-806), so the gate learns the dispatch's targets from photo-gate.ts's own record (C). Rejected: passing the handoff path from the shared gate runner (B; widens this leaf into shared infrastructure); checking all affected sites (re-entry for named sites could never pass).

Exclusions: no change to the blueprint, the hook, the CLI exit codes or `loadPhotosFile`.
