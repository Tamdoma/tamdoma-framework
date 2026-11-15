# Leaf recheck B

## F3. The superseded proof still makes the false capture claim

`issues/chart/rewrite-sibling-check/slots/leaf-drafts/rewrite-copy-review/readiness.yaml:79` still says criterion 3's recording observes earlier-phase review admission and stale completion. That contradicts the new proof's explicit statement that the capture resets the requested phase and does not observe this (`:99`) and the corrected architecture (`issues/chart/rewrite-sibling-check/slots/leaf-drafts/rewrite-copy-review/design.md:116`).

**Fix:** remove the superseded proof entry at `readiness.yaml:71`, or replace its claim with references to K10/K11 and their actual limits. The new observations should be the evidence for this property.

## F4. The new literal resolver command is not executable as specified

The command passes inline JSON to `--overlay` (`issues/chart/rewrite-sibling-check/slots/leaf-drafts/rewrite-copy-review/design.md:74`). The CLI expects a JSON **file path** and calls `readJsonFile` on that argument (`.claude/hooks/infrastructure/handoff-resolver.ts:1244`, `:1284`). A free invocation with that argument shape exited 1 with `ENOENT`, trying to open the JSON string as a filename.

After that is corrected, the overlay also needs `outputs.deliverable_dir`. The command supplies only inputs, but the resolver only synthesizes the log path and reports other missing outputs; it does not infer the pages root from `previous_phase_handoff_path` (`.claude/hooks/infrastructure/handoff-resolver.ts:1193`, `:1202`, `:1208`). The existing recording helper sets the copy root explicitly (`.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts:323`).

**Fix:** write the review overlay to a scratch JSON file, include `outputs.deliverable_dir` copied from this round's writer handoff, and pass the file path to `--overlay`. Observe that exact command on a scratch consumer and verify its resolved handoff before prescribing it in parallel.md.
