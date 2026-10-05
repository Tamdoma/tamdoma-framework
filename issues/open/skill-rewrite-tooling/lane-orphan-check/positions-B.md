# Slot B position: lane-orphan-check

## Recommendation

D1. Keep the five recognised verbs and existing adjacency semantics. Extract their checked spans once, with source offsets, and use those spans for both missing-lane checks and orphan-lane checks. Enumerate exact lane-sentence occurrences outside fenced code independently of directive discovery. An occurrence covered by no recognised, known-target directive span produces a blocking `cross_skill_lane` finding with an orphan-specific message and its own line number. Reusing the existing blocking kind avoids changing report classification beyond this behavior.

D2. Export `CrossSkillCall` and `crossSkillCalls(skill: string, root: string): CrossSkillCall[]` with the design's five string fields. Reuse the same span analysis for recognised calls. Recover orphan calls independently of the five-verb pattern, by locating the preceding backticked known skill within the sentence's local call context. Preserve paragraph, list and table-cell boundaries, so another item or cell cannot donate a target. Emit `verb: 'orphan'` when no recognised span covers the sentence, and `target: ''` when no known target is available. Use root-relative slash-normalized `file`, matching scanner findings, and source order. Trim `args` only, preserving punctuation, backticks, internal whitespace and newlines between the target's closing backtick and the sentence. A changed action must change the row.

D3. Implement in one unit owning the scanner and its existing test file. Span extraction, orphan validation and exported inventory share code and tests, so splitting those paths across concurrent workers adds coordination without useful independence. Do not change skill markdown, kit templates, the verb list, or register/harness formats.

## Grounding and live evidence

F1. `checkCrossSkillLane` currently continues when a line has no recognised known-target directive. `crossSkillAdjacentText` supplies the paragraph/list/table window, then each directive narrows it at the next recognised known-target directive or unescaped table-cell delimiter. Preserve these exact limits with offsets into the original normalized SKILL.md. Its paragraph helper omits blank separator lines when joining blocks, so offsets cannot be inferred directly from that joined string.

F2. T34 explicitly expects an unfenced standalone canonical sentence to pass. This is superseded by the locked orphan rule. Replace that expectation with blocking orphan coverage, and retain fenced exemption coverage with both the directive and sentence inside the fence. Existing T30–T43 guard following paragraphs, indentation, escaped pipes, same-line calls and forward-only annotation ownership.

F3. Baseline inspected on 2026-10-05: `scanRepo()` reports 92 skills, exit 0, no violations, no shape findings and no scanner errors. `bun test --isolate ./.claude/hooks/tests/scan-skill-shape.test.ts` passes 59 tests. Four live SKILL.md lane occurrences follow `Invoke`, exactly as the brief describes. Planning changed no code and read no peer position.

## Concrete changes

A1. Add shared internal span records covering directive verb, target, target-end offset and checked end offset. Preserve `fencedLineIndices`, known-skill discovery and the existing directive matching behavior. Inventory exact unfenced lane occurrences by offset, including multiple occurrences on one line. Check full sentence containment rather than merely whether its line falls within a span. Avoid duplicate rows caused by overlapping adjacency windows.

A2. Continue reporting every recognised directive missing its sentence. Add one orphan finding per uncovered sentence, even if its target is absent or unknown. Export the per-skill inventory using existing filesystem/name helpers and read only that skill's SKILL.md as call content. Other skill directories establish which names are known, but kit and subroutine markdown do not become call sources.

A3. Add fail-first regressions for `Call` replacing `Invoke`, a standalone sentence, and a sentence detached across a paragraph/list/table boundary. Add export coverage with independently written expected rows for recognised `stage_1`, reworded `stage_1`, and recognised `stage_2`, plus a targetless orphan and fenced exclusion. Preserve multiple distinct calls and root-relative file identity. Reuse the existing temporary fixture setup and cleanup.

## Acceptance evidence

- C1 / brief criterion 1: before implementation, show the `Call` fixture's orphan finding and exit assertions fail against the old scanner. After implementation, show the same fixture passes and invoke the real CLI with `--root <fixture> --json` to assert exit 1 and the blocking orphan finding. T34's replacement proves a targetless standalone occurrence also fails.
- C2 / brief criterion 2: capture scanner JSON before and after on unchanged skill markdown, compare every stable field after excluding only `elapsed_ms`, and record both exits. The baseline is clean, so any new finding is a failure. Store proof output under the authoritative leaf's implementation evidence, not in the worktree's issues tree.
- C3 / brief criterion 3: import the export and compare source, target, file, verb and args for the three action/verb cases. Deliberately break orphan discovery or action extraction to show the corresponding test turns red. Assert multiple calls are neither merged nor duplicated.
- C4 / configured checks: run the targeted test file, `bun run hooks:selftest`, `bun run hooks:parity`, and `bun run contracts:verify`. Targeted and scan checks take seconds. Full selftest duration is unknown until run. Repeat targeted tests after parser changes and all listed checks after the final source/test changes. Add no whole-framework or extra merge-check requirement.

## Risks and simpler alternative

R1. A nearest-name search across the whole file can select a target from another cell, earlier call or teaching text. Bound orphan recovery to local adjacency and choose the last known backticked target before the sentence within that context. Keep the literal sentence's resolver/tool tokens out of target and args extraction.

R2. A recognised directive without a lane sentence remains invalid, but the design does not define its exported `args`. Recommended total inventory behavior: include the recognised call and trim the remainder of its checked span as args when no sentence exists. This is a narrow unresolved interface choice for synthesis, not permission to allow missing lanes. Arbitrary unrecognised prose with no lane sentence cannot be inventoried under the locked scope.

R3. `.claude/workflow/skill-shape-contract.md#cross-skill-lane-annotation` describes existing recognised-directive requirements but does not state the new orphan obligation. It is a relevant documentation gap outside the design's owned paths. No agent or human doc edit is proposed in this leaf, and no kit/register work is included.

The simpler independent sentence search plus a second adjacency parser would require fewer initial edits but duplicate the rule and risk disagreeing on tables and wrapped paragraphs. Prefer one small span extractor rather than a Markdown parser or expanded verb list.

## Read first

- Authoritative leaf `brief.md` and `design.md`.
- `docs/reference-index.md`, `.claude/hooks/AREA.md`, `.claude/skills/AREA.md`.
- `.claude/workflow/skill-shape-contract.md#cross-skill-lane-annotation`.
- `.claude/hooks/scripts/scan-skill-shape.ts` and `.claude/hooks/tests/scan-skill-shape.test.ts`.
- `package.json` for actual check entry points.
- `learnings/LESSONS.md`, particularly the test-path prefix and authoritative-artifact-location lessons.
- `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.
