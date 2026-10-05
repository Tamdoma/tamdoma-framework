# Slot B rebuttal: lane-orphan-check

## Agreement

D1. Both positions agree on the substantive fix: enumerate unfenced lane sentences independently of the verb filter, and share the existing recognised-directive checked-span definition across validation and the exported inventory. Preserve the five verbs, known-target resolution, current adjacency limits, blocking exit behavior and SKILL.md-only call content. Both support one scanner/test implementation unit and root-relative files in deterministic source order.

D2. Accept A's `cross_skill_lane_orphan` finding kind in place of B's proposed reuse of `cross_skill_lane`. The locked design permits either. A distinct kind makes the two failures directly identifiable for the consuming proof harness, whose design explicitly includes finding kind in finding identity. Add it as blocking in the existing severity table. This resolves a representation preference, not a behavioral fork.

D3. Accept A's defined handling of recognised calls without a lane sentence: include the call with the trimmed remainder of its checked span as args, while retaining the missing-lane violation. Both positions support this choice. Preserve trailing punctuation and internal whitespace rather than interpreting action text. The live stage_1 call yields `with action \`stage_1\`.` including its period.

## Corrections for synthesis

F1. A's orphan target-recovery proposal says “same line for table rows.” That is too broad. The live checker narrows a table directive to its own cell, ending at an unescaped pipe, and existing T36b proves another cell cannot provide its annotation. Use that same cell boundary when recovering an orphan target. Concrete fixture: `| Call \`admin-target-skill\` with action \`stage_1\`. | <lane sentence> |` must produce a targetless orphan row, not a row falsely associating the previous cell's call with this sentence. An escaped pipe remains part of the cell. This is a correction to A's mirrored-window wording, not a new parser feature.

F2. The preceding-block recovery must preserve forward adjacency from the candidate target's line. A sentence in an indented list continuation may recover a target from its own list item, but a new list item must not recover the preceding item's target. For paragraph form, a preceding non-empty block is eligible only when the candidate target's existing forward adjacency reaches the sentence. Candidate names inside fenced code cannot supply a runtime target. Reuse the current forward-window helper rather than introduce an independent reverse adjacency rule. This retains A's dropped-verb paragraph case without making “previous block” a blanket allowance.

F3. T34 currently combines a fenced directive with an unfenced standalone lane sentence and expects exit 0. Change that obsolete expectation to an orphan failure, preserving a separate fixture where both sentence and directive are fenced and remain exempt. Do not claim all proposed tests fail before implementation: orphan-positive tests must fail before the fix, while existing clean and fence cases protect unchanged behavior. Export behavior gets the standing design's deliberate-break evidence after introduction.

## Acceptance and scope

A1. Keep B's explicit CLI fixture proving exit 1, plus fail-first orphan coverage and exported row assertions. For the action criterion, hold the recognised verb constant while changing `stage_1` to `stage_2`, and separately replace `Invoke` with `Call` while holding the action constant. A's paired fixture changes both at once. Separate comparisons prove each change independently with little extra setup.

A2. Capture the actual live scanner JSON before and after on unchanged skill markdown. Compare stable fields, excluding only elapsed_ms, and record both exits. Run the targeted test file, hooks:selftest and the configured hooks:parity/contracts:verify checks. A's proposed hooks:typecheck is useful source validation, not an added whole-suite acceptance requirement.

A3. Keep the documentation gap recorded without delegating a scope expansion to the implementer. The locked architecture owns only the scanner and its tests. A one-sentence contract edit is outside those paths. No skill, kit, register or harness changes belong here.

No unresolved substantive fork remains after applying F1–F3. The explicit limitation remains: an unrecognised verb with no lane sentence cannot be found by this guard. The locked design protects lane sentences and recognised directives, not arbitrary prose.

## Evidence inspected

Both positions, the previously read locked brief/design, live `crossSkillAdjacentText` and `checkCrossSkillLane`, the existing adjacency tests and T34, and the consuming `rewrite-proof-harness/design.md` finding adapter. No peer rebuttal was read. No code was changed during this pass.
