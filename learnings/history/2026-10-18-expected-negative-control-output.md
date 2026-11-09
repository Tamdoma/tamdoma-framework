# Expected negative-control output was mistaken for a failing check

Date: 2026-10-18
Case: framework replay-cases, merge attempt 103f2d01-10ef-4460-a3f8-09276f08b94e.

The merge review classified remote-image's printed FAIL as M5. The command actually runs proxy-control.js followed by run.js. The control deliberately inserts a fetch, forwards its child's output and asserts that child status is 1. The normal run then passes, and the owning command exits 0.

Evidence: .claude/skills/dev-build-astro/test/remote-image/proxy-control.js asserts result.status === 1; replay-cases/implementation/check-checkfix%20remote-image-1792339940011-2921302.log contains both “proxy control: attempted fetch rejected” and the normal “all assertions passed”. B corrected M5 during the repair re-check.

Learning: inspect the owning command's status and the control's intended outcome before treating nested failure text as a failed check. This is review judgment, not a product defect or a new automated-check requirement.

## 2026-10-22 — phone-chrome-fit recurrence

B initially listed remote-image's deliberate rejection as merge finding M4. During the repair re-check, `proxy-control.js` confirmed it injects a fetch and requires child status 1. The repaired full-suite log `phone-chrome-fit/implementation/check-merge-verify-rerun-1792623738091-818480.log` contains `remote-image proxy control: attempted fetch rejected`, the normal `all assertions passed`, and a successful owning command. The later stderr FAIL line is the buffered negative-control output, not a second failing normal invocation. A's transient/inconsistent explanation is also superseded by this trace. B withdrew M4. Same cause and scope as the existing lesson, so no new active line or issue.

## 2026-10-22 — lifecycle-prune-references recurrence

B's merge review treated remote-image's forwarded negative-control stderr as an additional failed unit. During the round-2 re-check, the unchanged `proxy-control.js` showed it injects an image fetch and asserts child status 1 before the normal run. The successful full-suite log `issues/open/lifecycle-prune-references/lifecycle-prune-references/implementation/check-verify-1792699268186-2468530.log` contains `remote-image proxy control: attempted fetch rejected`, `[PASS] no network attempts during build` and `remote-image: all assertions passed`. The later stderr FAIL is the expected injected fetch. B withdrew the remote-image failure classification and superseded A's network-flake interpretation. The actual hook timeouts had made the earlier merge check red and passed on the full unchanged-head rerun. Same mechanism as the active lesson, so no additional lesson line or issue.

## 2026-10-29 — archetype-copy-rules recurrence

B classified forwarded remote-image control stderr as merge finding F2 while a separate six-site heading fixture caused the required suite to fail. Repair re-check confirmed that unchanged `proxy-control.js` deliberately injects a fetch, forwards its child's output, and requires child status 1. The owning `bun run test:remote-image` passed on head and base, with both `remote-image proxy control: attempted fetch rejected` and the normal `all assertions passed`. Evidence: `issues/open/archetype-templates/archetype-copy-rules/implementation/check-checkfix-remote-image-1793304103963-699876.log` and `check-checkfix-remote-image-base-1793304274954-712058.log`. B withdrew F2. The existing judgment lesson covers the same cause and scope, so no new active line or issue was added.

## 2026-11-08 — photo-relevance-review recurrence

B classified the same forwarded negative-control stderr as merge finding M1 while an eight-second recorded-audit test timeout made the parent suite red. The unchanged `proxy-control.js` inserts a fetch, forwards its child's output and asserts child status 1. The normal `run.js` invocation then passes. Evidence: `issues/open/photo-relevance-review/photo-relevance-review/implementation/check-verify-1794162727266-2711759.log` contains the expected control rejection and normal success; `check-checkfix-m1-remote-image-1794162877190-3254272.log` and `check-checkfix-m1-remote-image-run-1794162883915-3259606.log` both have exit 0. B withdrew M1 during repair re-check. The real recorded-audit failure was classified separately as inconsistent after the same test passed with the merge run's pinned Bun. Same cause and scope as this existing judgment lesson, so no additional active line or issue.
