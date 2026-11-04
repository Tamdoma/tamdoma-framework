# Final re-check C: site-identity round 1 corrections

No defect.

Checked 2026-11-01: with cycles present but none open, `affectedSites` returns only open sites of the last cycle (`update-cycle.ts:92-97`), so the corrected step 4's open-cycle failure cannot reach a closed-cycle site. The init fixed-name set matches what the preview can allocate on a fresh network, where no recorded or kept names exist yet. The 1b sequence (implement, re-weave, refresh dists and renderer expectations in one leaf) is the same order the last re-record (2674f4dbe1) already ran.
