# design-lane proposed final shape 2 (round: final check corrections, A's autopilot pick)

Supersedes final-shape.md for Q4 and Q6 only; Q1, Q2 and F7 as in final-shape.md.

## Q4 [corr F4]
- design-prep's intent writer lists only sites that need raising: sites carrying a package or admitted to a design unit this run whose own build record pins a version below PACKAGE_MIN_RENDERER (the intent file itself is not an input to this decision). Target: RENDERER_VERSION. A built package site at or above the floor is not listed, so its build pin governs (B-built). Sites with no build record are not listed (they already resolve to RENDERER_VERSION).
- The plan-only branch no longer writes renderer-upgrade.json.
- Chrome migration for listed roots-shape sites and the CHROME_SET_INVALID reason line stay as in final-shape.md.

## Q6 [corr F5, F6a, F6b, F6c: narrowed to forward fix]
- Kept: contact brief fact (page renders a contact form whose messages are not delivered) and the page-kind-contact rule (no claim of no form, sending, storing, receipt or reply). Form unchanged (B-contact).
- Dropped: any content-verify or design-prep repair of retained copy. Reason: repairing pre-fix copy needs four new mechanisms (review evidence surface, repair-brief fact, a new finding code with its own cap, scope admission) for a one-time migration of consumer data; the cause (writer never told) is removed at the source.
- Stated limit in the leaf: copy written before the fix is repaired by the consumer once (open the site in an update cycle and re-enter content-review so the writer rewrites with the fact, or edit as the reporter did).
- Standing dissent (B, rebuttal Q6): forward-only leaves the reported contradiction on already-written sites.
