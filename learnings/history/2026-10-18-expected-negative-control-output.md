# Expected negative-control output was mistaken for a failing check

Date: 2026-10-18
Case: framework replay-cases, merge attempt 103f2d01-10ef-4460-a3f8-09276f08b94e.

The merge review classified remote-image's printed FAIL as M5. The command actually runs proxy-control.js followed by run.js. The control deliberately inserts a fetch, forwards its child's output and asserts that child status is 1. The normal run then passes, and the owning command exits 0.

Evidence: .claude/skills/dev-build-astro/test/remote-image/proxy-control.js asserts result.status === 1; replay-cases/implementation/check-checkfix%20remote-image-1792339940011-2921302.log contains both “proxy control: attempted fetch rejected” and the normal “all assertions passed”. B corrected M5 during the repair re-check.

Learning: inspect the owning command's status and the control's intended outcome before treating nested failure text as a failed check. This is review judgment, not a product defect or a new automated-check requirement.
