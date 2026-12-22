# Leaf review 1, chart orphan-copy, leaf design-asks-build

Seat B, t6kd, restarted, return slots/leaf-review-1-B.md, 2026-12-17. Each finding was checked in the source first.

- F1 fixed: the check is the last gate, after Gate 13, and Gate 11 is landing only. brief.md criterion 6 and design.md say why.
- F2 fixed: the gate says to run from the repository root without the leading slash. Both forms were run. The proof of criterion 6 runs the command with `.spec/` paths.
- F3 fixed: failed sets end through the cleanup. Temporary folder empty after a failed check and a failed normal run. brief.md criterion 2 states the limit. A failed membership step still leaves its folder, as today, and is outside the criterion.
- F4 fixed: the Step 6 example is in scope and in the tried form.
- F5 fixed: charting-cases.ts now runs the real runner both ways, knows a missing flag by the runner's own refusal and has report-b-items. The gallery and the map-free list were run directly, and the design asks the builder for the same runs.
