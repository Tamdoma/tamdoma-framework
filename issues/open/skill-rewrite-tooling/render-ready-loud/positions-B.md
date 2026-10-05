# Slot B position: render-ready-loud

## Recommendation

D1. Export the existing reader as `standardPageSlugs(skillPath: string = iaSkillPath): Set<string>` and export a specific `RenderReadyTableError` class. Keep the current module-relative default path and the existing no-argument call in `validateRenderReadyFields`. Parse the consumed table explicitly and throw on unsupported structure instead of returning a partial set. Do not introduce a Markdown dependency or change IA text.

D2. Keep slug completeness in an independent literal test expectation, not a second production slug list. The locked final-shape decision narrows the earlier protected-text wording: runtime rejects missing markers, missing/malformed tables and unrecognized rows, while the test catches removal of otherwise valid rows. A syntactically valid table with a deleted row can still produce a smaller runtime set. Record this limitation rather than claiming runtime detects every lost slug.

D3. Implement and test in one unit owning only `.claude/skills/test-content-quality/scripts/render-ready-core.ts` and the new `.claude/hooks/tests/render-ready-core.test.ts`. Neither agent nor human documentation needs a change. The existing hook test discovery already includes that filename. No credentials, external operations or shared live test resource are required.

## Read first and live evidence

- `docs/reference-index.md`, `.claude/skills/AREA.md`, `.claude/hooks/AREA.md`.
- Authoritative leaf `brief.md` and `design.md`, plus `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.
- `.claude/skills/test-content-quality/scripts/render-ready-core.ts`, especially the default path, call site and reader at lines 24, 39 and 56-77.
- `.claude/skills/arch-create-ia/SKILL.md`, classification table at lines 303-312. Read only.
- `.claude/skills/test-content-quality/test/run-fixtures.ts`, render-ready expectations at lines 1066-1075. Read only.
- `package.json`, hook suite discovery and content-quality fixture command.
- `learnings/LESSONS.md`: use `./` in targeted Bun test paths, avoid redundant derived lists in docs, and save issue artifacts in the authoritative checkout. No lesson history is needed to establish the implementation choice.

F1. The current reader returns an empty set if the marker is absent, scans past arbitrary prose until it encounters a pipe-prefixed table, blindly removes two rows and silently discards unrecognized conditions. A missing cell can instead produce an unnamed `TypeError` at `pageType.includes`.

F2. Executing the current reader and its `slugify` helper from the live source through Bun's transpiler returned exactly `["home","about","pricing","404","privacy","terms","contact"]`. This also preserves the existing `Homepage` parsing behavior. No correction is needed.

F3. Planning baseline `bun run test:content-quality` passed with exit 0, including all ten existing render-ready expectations. `hooks:selftest` is already `bun test --isolate ./.claude/hooks/tests`. This observation does not replace the implementation's required before/after report.

## Concrete changes

A1. Make the export/path change without altering parsing behavior first. Add tests using real temporary skill files and call the exported reader directly. Use a unique `mkdtempSync` directory and test teardown that removes it. Do not edit the real IA skill to generate negative cases. Establish behavioral failures after the minimal export so missing imports do not count as fail-first evidence.

A2. Locate the classification marker and require its table after only blank intervening lines. Prose or a different section before the table means the classification table is missing, even if another table appears later. Validate the two-column header and separator before applying their named header skip rules. Reject absent/incomplete headers and header-only tables. Permit ordinary Markdown spacing and separator alignment rather than pinning separator bytes.

A3. Validate each table row's two cells before reading or skipping it. Keep the current list and suffix slug extraction rules. Name the template-row skip (`pageType` contains `Named template`) and the uncertainty-row skip (trimmed condition equals `When uncertain`). Every other data row must yield nonempty slugs or throw. Report the supplied path, failing condition and row/line where applicable. Filesystem failures should keep their native context rather than becoming an empty set or a catch-all table error.

A4. Leave taxonomy and client-content verdict logic unchanged. The default call continues to read the current IA skill. Do not add caching, configurable skip rules, frontmatter changes or other reader fixes.

## Acceptance evidence

1. Missing marker: a temporary skill without the marker throws `RenderReadyTableError` and identifies its path and missing marker. It fails behaviorally before the parser fix.
2. Missing table: marker followed by prose/no table throws the same named class. Include a later unrelated table so the reader cannot silently consume it. It fails before the fix.
3. Malformed table: missing header/separator, header-only table, wrong cell count and an unrecognized real condition throw the named class with useful context. A condition reworded to `When uncertain about this page` must throw rather than match the uncertainty skip. Each fixed failure has before/after evidence.
4. Valid extraction: call the exported reader with today's explicit IA path and with no argument, comparing each set to the literal seven-element list above. Use an independent equality assertion, not an expectation derived from parsing or another production helper. Valid template and exact uncertainty rows are skipped without adding slugs.
5. Verdict stability: record `bun run test:content-quality` before and after, with all existing render-ready pass/fail expectations retained.

Run `bun test --isolate ./.claude/hooks/tests/render-ready-core.test.ts` for fail-first and fixed reader evidence. Then run `bun run hooks:selftest` to show the new guard participates in the blocking hook suite, plus configured `bun run hooks:parity` and `bun run contracts:verify`. The targeted test and content-quality fixtures take seconds in the observed environment. Full hook-suite duration is unknown. Rerun the reader test on parser/table changes, the content-quality fixtures on reader/caller changes, and configured checks after the final code/test edits. Do not add a whole framework run to this leaf's acceptance requirements.

## Risks and simpler alternative

R1. Blindly removing the first two rows hides a dropped header and can discard a valid slug. Header validation is required before skipping them.

R2. Broad uncertainty matching or accepting empty parsed slugs recreates the silent-loss bug. Test the reworded uncertainty row and reject any non-skipped row with no usable slug.

R3. Over-validating pageType vocabulary or changing slug extraction would broaden scope and could change client verdicts. Validate table structure and supported condition parsing while preserving existing extraction semantics.

The simpler alternative is to add errors around the current `flatMap` and leave table discovery/header splicing intact. Reject it because a removed header or a later unrelated table can still yield a believable partial result. A small explicit table reader removes those silent paths without introducing a general Markdown parser.
