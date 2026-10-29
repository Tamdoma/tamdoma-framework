# Opening map, slot A

Written before reading map-B.md or map-C.md.

## #447 stale site-design test

- Mechanism (better-than-training, 2026-10-28): commit 773deea1a made `checkContactForm` reject any form `action`; the test case at "the contact rule ... action allowed" still writes `action="/sent"` and expects no violation. The second red, "check-site-design CLI > a valid site exits 0", is likely the same stale contact fixture in `writeSite` (not confirmed).
- Why it stayed: no package script runs `site-design.test.ts` (INTAKE F1), and the coverage guard only refuses files that leave verify relative to base (F2). A test file that was never wired in can rot forever.
- Fix: correct the stale expectations to the current contract (action rejected), and wire the file into a verify script.
- System fix: the coverage guard also refuses a committed test file that no `framework:verify` step runs, with an explicit allowlist holding a reason per excluded file. This turns "never wired" from silent to loud. Cost: today's unreached files must each be wired or allowlisted once; count unknown (717 test files in git).

## #461 stray files in the release

- Mechanism: ec649c713 "add issues" swept a session scratchpad folder and a `__pycache__` .pyc into main; the release snapshot ships main.
- Why: the operator's issue-record commits stage the whole tree; `.gitignore` has no rule for these.
- Fix: delete both files; add `.gitignore` rules for `__pycache__/` and session-id folders at the root.
- Pitfall: a consumer that already deleted the folder would see it as a local edit until the release drops it; once the release no longer contains it, the updater should treat the deletion as matching. To confirm in run-factory-update.ts.

## #460 consumer receipt test

- Mechanism: the test needs framework git history (`git show <source_revision>`), absent in consumer repos.
- The property it proves (the recorded epilogue hash equals the epilogue at the recorded revision) is about framework history, true once when the receipt was recorded. A sibling test already proves replay without the object.
- Options: a) record the epilogue text or hash provenance in the fixture so the test needs no git object; b) run this test only where the object exists (a mode split); c) delete the test as a duplicate of the sibling if the sibling catches the same drift. Pick c if the sibling proves the same bug, else a.

## Split

- L1 site-design-test-truth: fix the two stale cases and wire the file into verify.
- L2 unreached-test-guard: the coverage guard refuses unreached test files, with reasons allowlisted. Independent of L1 in code, but L1's file is one of the unreached ones.
- L3 release-strays: delete strays, `.gitignore` rules.
- L4 receipt-replay-consumer: #460.
All framework, all parallel except L2 must either wire or allowlist site-design.test.ts (blocked-by L1 or allowlist it).
