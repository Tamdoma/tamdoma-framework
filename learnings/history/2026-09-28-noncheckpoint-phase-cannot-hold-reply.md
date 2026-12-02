# Non-checkpoint phase cannot hold a reply across dispatches

Case: operator-photos (renderer-nav-chrome chart) added `network-photo-gate`, a `checkpoint: false` v2 phase whose gate CLI supports an `awaiting_reply` outcome plus a documented second dispatch carrying `reply: done|skip` (`subroutines/phases/photo-gate.md` step 3, "a later dispatch carries reply").

Evidence: on dispatch completion `posttool-core.ts checkedProgression` runs `advanceFromChecked` for every non-checkpoint, non-parallelizable, non-repairs phase, so the first `awaiting_reply` completion auto-advances to `network-build`. A second dispatch targeting the already-left phase is admitted by the phase-sequence rule but its completion is refused as stale (`openedAt <= enteredAt` against the new phase's entry time, `posttool-core.ts:364-384`), and `network-build` has already consumed the missing `photos.json`. The e2e bypassed this by calling the gate function directly, so the wiring defect was invisible to the whole test suite.

Learning: an artifact step that needs a mid-phase operator reply must gather it inside one dispatch (ask, wait, rerun the CLI before the dispatch ends) or sit behind a real pause mechanism (`actor: user`, `checkpoint: true`, or a manual-close phase). A documented "later dispatch carries the reply" cannot survive a `checkpoint: false` phase boundary, and e2e that calls the function under test twice instead of driving the lifecycle cannot detect it.

Report: https://github.com/Tamdoma/tamdoma-framework/issues/975
