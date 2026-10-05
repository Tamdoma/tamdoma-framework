# Slot B position: slice-boundary-anchors

## Recommendation

D1. Keep the existing live-skill test and move its complete check into a small, typed function in `.claude/hooks/tests/orchestrator-wrapper.test.ts` taking producer text and returning `void`. Keep the current frontmatter extraction. Assert the output_path anchor exists, the business_name anchor exists, and the latter follows the former before slicing. Assert the resulting slice starts with `- key: output_path`, then retain the existing prohibition on `path_class`. Separate assertion messages identify the missing anchor or reversed order before the content check runs.

D2. Add regression cases beside this test calling the same function on string copies of today's producer text. Cover missing output_path, missing business_name, business_name moved before output_path, and path_class inserted with valid anchors. Use distinct diagnostic substrings in `toThrow` checks, rather than pinning complete message prose. The live-file test remains the positive case. Do not export the helper, add a module, parse YAML, alter the skill, or change unrelated tests.

D3. Record the design's four-part proof in the implementation report. The moved business_name counterexample is the named old-check false positive. Preserve the missing-business_name case as a separate diagnostic regression, without claiming it was an old-check false positive. Keep every existing test and assertion.

## Read first

- Authoritative leaf `brief.md` and `design.md`.
- `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.
- `docs/reference-index.md`, `.claude/hooks/AREA.md`, `.claude/skills/AREA.md`, and `README.md`.
- `.claude/hooks/tests/orchestrator-wrapper.test.ts`, especially the shared producer input test.
- `.claude/skills/design-create-design-system/SKILL.md`, frontmatter input entries at lines 60–65, read only.
- `package.json` and `bunfig.toml`, which define checks and the sandbox preload.
- `learnings/LESSONS.md` and `learnings/history/2026-09-13-bun-test-path-needs-dot-slash.md`. Explicit `./` test paths prevent a zero-test green result.

## Live evidence and criterion interpretation

F1. The current slice uses two unchecked `indexOf` results. In today's frontmatter, output_path is at character 1907 and business_name at 2010. The 103-character slice contains no path_class.

F2. An in-memory copy inserting `path_class: workspace-artifact-root` into output_path and moving the business_name anchor before it produces start=1932, end=1907 and an empty slice. The original content assertion passes falsely. This is the four-part proof's named counterexample.

F3. Removing business_name from that injected copy produces end=-1 and a 1615-character slice containing path_class. The original assertion already rejects this case, but reports path_class rather than the missing boundary. Thus the brief's broad suggestion that either missing anchor necessarily yields a false pass is inaccurate. The required new behavior remains clear: removed business_name reports a missing anchor, reordered business_name reports invalid order, and neither reaches the content assertion.

F4. Planning baseline: `bun test --isolate ./.claude/hooks/tests/orchestrator-wrapper.test.ts` exits 0 with 7 tests passing and 43 expect() calls. The sandbox preload applies from the repository root. The worktree was clean before inspection.

## Concrete changes

A1. Own only `.claude/hooks/tests/orchestrator-wrapper.test.ts`: extract the target assertion block into the typed function, add the four boundary/start checks, and call it from the existing live-file test. Keep the current path_class assertion and its purpose.

A2. Add focused negative cases in this same owned area. Build copies using the actual input-entry anchors and the live source. Insert path_class inside the output_path entry before removing or moving an anchor. Verify fixture transformations actually produce the intended presence/order and preserve the injected path_class so an ineffective mutation cannot make a test green. Keep the real skill bytes unchanged.

A3. Capture the four-part proof and run the leaf checks. No agent or human documentation changes are needed. Issue evidence belongs in the authoritative leaf, never the worktree issue tree. This is one implementation unit, with no shared live resource, external service, credential, or prerequisite leaf needed to execute it. Its completion must precede the later rewrite of the skill whose anchors it protects.

## Acceptance evidence

1. Old false pass: run a `bun -e` probe reading the real skill, inserting path_class after output_path, removing the business_name anchor, then inserting that anchor immediately before output_path. Evaluate the exact original frontmatter/slice/content expressions. Assert that the injected text contains path_class, the end precedes the start, the slice is empty, and the old check passes. Record the complete command and output in the implementation report. No file mutation is required.
2. New rejection: `bun test --isolate ./.claude/hooks/tests/orchestrator-wrapper.test.ts` must pass negative tests invoking the actual shared helper. The moved-anchor case must throw the ordering diagnostic, the removed-business_name case must throw its missing-anchor diagnostic, the missing-output_path case must throw its own diagnostic, and valid anchors with injected path_class must throw the content diagnostic. For fail-first evidence, execute the new regression cases with the old unchecked helper before the repair and record their failure, then rerun after adding the assertions.
3. Valid text: the same command must pass the preserved live-file test against today's skill text. Check the diff contains no skill-file modification.
4. Counts: compare the baseline and final complete-file runner summaries. Final passing test count must be at least 7 and expect() calls at least 43. Also inspect the diff to confirm none of the original tests or assertions was deleted. Negative tests run assertions up to their deliberate failure, so runtime counts supplement, rather than replace, the source review.
5. Configured checks: run `bun run hooks:parity`, `bun run contracts:verify`, and `bun run hooks:selftest`. The last includes the target file and is required by the locked design. Do not add `framework:verify` or other merge/whole-suite requirements. Record actual exit codes and any failures without assuming they predate this change.

The targeted proof takes seconds. Configured checks may take minutes. Rerun the targeted proof and counts after any change to the helper, counterexample construction, or real skill anchors. Rerun the configured checks after implementation changes or rebase. No slow-run restart boundary is needed.

## Risks and simpler alternative

R1. Searching business_name only after output_path would hide the difference between a missing and reordered anchor. Search both independently, then validate presence and order before slicing.

R2. A copied checker in a separate proof script could pass while the live test remains broken. Permanent negatives must invoke the exact helper used by the live-file test. The old expression belongs only in the historical proof.

R3. This remains a textual guard for the two locked anchors. It does not validate all YAML structure, duplicate input keys, or unrelated slice tests. Those limitations remain outside this leaf's scope.

The simpler alternative is adding assertions inline. It repairs the immediate test but cannot exercise mutated string copies through the same check without duplication, and the locked design explicitly requires a small function. The local helper is therefore the smallest compliant implementation.
