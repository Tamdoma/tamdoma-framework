# Brief: capture-share

## What

The storefront evidence suite (`.claude/skills/test-verify/test/storefront-evidence.test.ts`) runs the real capture CLI once per distinct argument set instead of once per case. One default capture and one `--no-card-measure` capture of the committed `kit/fixtures/storefront-capture` fixture are made per run. Every real-capture case reads those two outputs and never writes into them. The stub-mode case keeps its own private stub run. Eight real captures per run become two. Every judgment the suite makes today is kept.

## Why

`framework:verify` takes about 12.2 min on this host and its slowest core lane is `framework:verify:rest-b` (about 656 s). Inside it, `test:meta-content-coverage` takes about 420 s, and this suite takes about 359 s of that: eight real captures at about 45 s each, seven with identical default arguments. The seven repeats redo the same work on the same read-only fixture. Removing them is estimated to bring the merge verify to about 7.7 min with no assertion changed. The `core-lanes` leaf then rebalances the core lanes from the times this leaf leaves behind.

## Done-criteria

1. One run of the storefront evidence suite makes two real (non-stub) capture CLI starts, once with default arguments and once with `--no-card-measure`, instead of eight. The stub-mode start is unchanged, so the total is 3 instead of 9. Every real-capture case reads one of those two outputs. The implementation report shows the real and total start counts from one run before and after the change. (C)
2. Every judgment the suite makes today still holds on the current tree. Each real-capture case passes and keeps every check it makes today, unchanged in meaning, and both capture widths (360 and 1440) are still captured.
3. The scroll-0 comparison compares the shared default output with the shared `--no-card-measure` output. These are two independently executed captures, and the comparison checks screenshot hashes and evidence equality as today.
4. No case writes into a shared output. The shared outputs live in one temporary root, as two distinct capture roots, one per argument set, so neither capture overwrites the other's handoff or output. That temporary root is removed when the file finishes, on success and on failure. (C)
5. A deliberately broken shared default capture, for example a missing dist root, turns red every case that reads it, and each failure shows the capture's stderr. A deliberately broken `--no-card-measure` capture turns the scroll-0 comparison red the same way. Both breaks are recorded in the implementation report and reverted.
6. The suite's wall time on this host, before and after the change, is recorded in the implementation report. No time cap is set.
