# Final-shape check (Slot B): photo-gate-holds-reply

1. **Target-record staleness across visits (`design.md:31, 42, 45`):** `design-satellite-homepage/SKILL.md:53` also invokes `photo-gate.ts --network <id> --sites <ids>` as a detour outside `network-photo-gate`. If a prior visit or detour left a narrow target record (e.g., `["site-3"]`), a later `network-photo-gate` visit that never ran `photo-gate.ts` (or only touched `site-3/06-images/photos.json`) would check only that stale subset unless the gate verifies the target record's own freshness.
   - **Smallest change:** Require the target record itself to exist with `mtimeMs >= phase_entered_at - 100` (the same visit rule already applied to `photos.json`); an absent or predating record fails the gate.

2. **Stray chart tag in `brief.md:16`:** Done-criterion 4 still carries `(B,C)` (`lacks 06-images/photos.json (B,C);`).
   - **Smallest change:** Delete `(B,C)` from `brief.md:16`.
