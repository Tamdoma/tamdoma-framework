# Brief: release-owned-scan

## What
Today the repo-tree default-browser-policy selftest walks the whole consumer tree (`default-browser-policy.ts:382-408`, `browser-policy.ts:665-669`, `default-browser-policy.test.ts:23-27`). It will instead give a blocking verdict only on files the installed framework release owns.

The owned set comes from one exported pure function in the updater (`admin-factory-update/scripts/run-factory-update.ts`): the D1 rule `(installed ∪ incoming) ∩ (HEAD ∪ incoming)` minus protected paths, now at `:266-283` (B). `planUpdate` calls it with its own `PlanInput` trees (B). A separate loader reads the installed release and consumer trees from disk, and the scan calls the same rule with those trees and no incoming release (B). The selftest does not compute ownership a second way.

Relay references in other consumer files are reported as migration findings, each with its path and the connector replacement, and do not fail the scan.

The framework source repo and the fixtures keep a full scan, but they pass an explicit identity for it. The scan never infers source mode from a missing marker. A consumer with a missing or unreadable release identity gets a named error, never an empty pass.

Other scanner rules, the MCP checks, the updater's owned-set semantics and marker adoption stay unchanged. Nothing is deleted.

## Why
#132: `hooks:verify` stays red on consumers after the relay-to-connector retirement. The updater never removes markerless relay-era files the consumer owns, and the new relay rule fails closed on them.

Doctor Lanna is still red. The selftest should fail only on what the framework ships, and consumer leftovers should become migration notes with nothing deleted.

## Done-criteria
1. In a consumer fixture with an installed release marker:
   - An unchanged legacy markerless doc with a relay path is reported as a migration finding, with path and replacement, and the scan passes.
   - A consumer-changed doc with a relay path gets the same result.
   - A current release-owned file containing a relay path fails the scan and names that file.

   Proven by the leaf's own tests in `bun run hooks:selftest`.
2. A consumer fixture whose release identity is missing or unreadable gets a named error from the scan, not a pass with zero files.
3. The updater's plans are unchanged (B). Proven by the updater's own fixture suite:
   - An ordinary marker-bearing retirement, where a file was owned by the installed release and is absent from the incoming one, is still removed.
   - An incoming path absent from the installed release is still adopted (B).
   - An installed path absent from the consumer HEAD and from the incoming release is still not owned (B).
4. In the framework source repo, an explicit source identity scans the whole tree and `bun run hooks:selftest` exits 0.
5. The selftest and `planUpdate` take the owned set from the same exported pure function, and `planUpdate` reads no consumer root (B). No second ownership computation exists in `.claude/hooks/`.
