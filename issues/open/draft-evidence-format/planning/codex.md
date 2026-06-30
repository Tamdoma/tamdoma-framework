# Position

Codex's planning position is that this issue should be implemented as a narrow repair to the proper-noun evidence reader, not as a documentation-only fix, project-data cleanup, preflight expansion, or broader fuzzy parser. The failure mode is systemic: a human-readable evidence file can contain an approved name, but the validator fails to parse that name because `markdownField` only accepts a bare key token before `:`, and then `recordsFromMarkdown` fabricates a heading-derived record when no real evidence record was found. (`.claude/skills/test-content-quality/scripts/proper-noun-core.ts`)

The issue brief's "looser + loud" framing is the right contract. "Looser" should mean the parser accepts cosmetic markdown wrapping around field labels such as `- **Name**: Dr. Jane Smith`; it should not mean the validator extracts names from prose or accepts arbitrary separators. "Loud" should mean the existing zero-record `MISSING_INPUT` halt becomes reachable and more diagnostic when an evidence path produces no usable records. (`.claude/skills/test-content-quality/scripts/proper-noun-core.ts`)

The current bug is concentrated in one module. `loadEvidenceRecords` discovers markdown evidence files, flattens `recordsFromMarkdown`, and halts only if the final record array is empty. (`.claude/skills/test-content-quality/scripts/proper-noun-core.ts`) `recordsFromMarkdown` currently prevents that halt for malformed-but-present evidence by returning `recordFromFields(sourceRelativePath, heading, fieldMap(body))` after frontmatter, section fields, and table fields all produced nothing. (`.claude/skills/test-content-quality/scripts/proper-noun-core.ts`) Since `recordFromFields` defaults `display_name` to the heading when no `name` or `display_name` field exists, the fallback turns "no parsed evidence record" into "one fake heading record." (`.claude/skills/test-content-quality/scripts/proper-noun-core.ts`)

The planning brief correctly rejects preflight as the fix location. `preflight.ts` reads the handoff and resolves the content root; it does not load proper-noun evidence, build the allowlist, or inspect evidence records. (`.claude/skills/test-content-quality/scripts/preflight.ts`) Adding evidence parsing to preflight would create a second validation path for a behavior already owned by `proper-noun-core.ts`. The smaller and more durable repair is to fix the reader and halt boundary where the evidence records are actually loaded. (`.claude/skills/test-content-quality/scripts/proper-noun-core.ts`)

The implementation should preserve the advertised evidence contract. The proper-noun subroutine documents three record containers: heading plus bullet fields, YAML frontmatter business/brand names, and markdown roster tables with supported columns. (`.claude/skills/test-content-quality/subroutines/validation/proper-noun-source.md`) The plan should not add a fourth container, such as prose name mining, and should not change the bullet-field separator away from `:`. The validator is a deterministic gate with `disable-model-invocation: true`, so the fix must stay parse-based and fixture-backed. (`.claude/skills/test-content-quality/SKILL.md`)

# Recommended Direction

Use the planning brief's Fork A1, Fork B narrow scope, and Fork C.

For Fork A, implement wrap-and-strip field-key parsing. `markdownField` should continue to recognize bullet field syntax and `:` as the separator, but it should allow optional complete emphasis wrappers around the key token before normalization. (`.claude/skills/test-content-quality/scripts/proper-noun-core.ts`) The supported cosmetic wrappers should be explicit: `**Name**`, `*Name*`, `__Name__`, and `_Name_` should normalize exactly like `Name`; surrounding whitespace inside the bullet and before the colon should not affect the key. The inner key should still be constrained to the existing field-key alphabet, so the repair widens formatting tolerance without widening the structural record grammar. (`.claude/skills/test-content-quality/scripts/proper-noun-core.ts`)

Do not solve this by simply adding `*` and `_` to the existing key character class. The current `normalizeFieldKey` lowercases and converts whitespace to underscores; it does not remove emphasis markers, so `**Name**` would become `**name**`, not `name`. (`.claude/skills/test-content-quality/scripts/proper-noun-core.ts`) A broad key class plus late stripping is workable, but it is a less precise shape than a helper that strips complete wrappers around an otherwise strict key. The strict-key-first approach better matches the issue's "cosmetic only" constraint.

For Fork B, keep `:` as the only field separator. The value side of `markdownField` already consumes the rest of the line after the colon, so punctuation inside the value is not the parser problem. (`.claude/skills/test-content-quality/scripts/proper-noun-core.ts`) Accepting an em dash or en dash as a separator would be a structural expansion of the evidence format, not cosmetic tolerance. The synthesis should state that "em-dash tolerant" means value-side punctuation or fixture wording only unless the operator explicitly reopens the structural separator decision.

For Fork C, replace the final fallback in `recordsFromMarkdown` with a zero-record result. The `isEvidenceHeading(section.heading)` branch inside section parsing should stay intact because it is a distinct supported path for headings that are themselves person or credential records. (`.claude/skills/test-content-quality/scripts/proper-noun-core.ts`) The final fallback should go because it fires only after frontmatter parsing, field-block parsing, table parsing, and evidence-heading section parsing found no records. At that point, returning a heading shell hides the real failure.

The halt message in `loadEvidenceRecords` should keep the `MISSING_INPUT` code and exit-2 behavior, but the message should explain the expected evidence shapes. The proper-noun subroutine already treats missing or unreadable evidence as HALT, and the current fixture harness already has `expectHalt` coverage for `MISSING_INPUT` paths. (`.claude/skills/test-content-quality/subroutines/validation/proper-noun-source.md`) (`.claude/skills/test-content-quality/test/run-fixtures.ts`) A good diagnostic should name the evidence path and say that usable records must be heading plus bullet fields, frontmatter business/brand names, or roster table rows.

Tests should be added to the existing content-quality fixture harness rather than a new runner. `package.json` exposes `test:content-quality`, and `run-fixtures.ts` is already the registry for proper-noun PASS, FAIL, and HALT cases. (`package.json`) (`.claude/skills/test-content-quality/test/run-fixtures.ts`) The new fixture coverage should prove both halves of the contract: cosmetic labels parse, and an evidence file with no usable records halts instead of producing a fake allowlist.

# Risks

The highest risk is fail-open parsing. If the implementation accepts too much syntax as a field, the gate could accidentally approve an unapproved person name. That would invert the safety purpose of `proper-noun-source`, which is to require source-backed person names, credentials, and affiliations in authored writer markdown. (`.claude/docs/validation.md`) Keep the parser change limited to complete cosmetic wrappers around strict keys.

The second risk is deleting the wrong heading behavior. `recordsFromMarkdown` has two heading-related paths: the section-level `isEvidenceHeading(section.heading)` path and the final fallback path. (`.claude/skills/test-content-quality/scripts/proper-noun-core.ts`) The section-level path should remain because it recognizes evidence headings such as `# Dr. Hyun Joon Lee, MD`. The final fallback should be removed because it turns non-evidence headings into records after every real extractor has failed.

The third risk is asymmetric or malformed wrapper handling. Accepting `**Name*`, `_Name__`, or marker characters inside a key would be broader than cosmetic markdown tolerance. The implementation should either use a small helper that strips only matching complete wrappers or a regex shape that captures the inner key only when the wrapper pair is complete.

The fourth risk is test brittleness around diagnostics. The new HALT fixture should assert the halt code and meaningful substrings such as the evidence path and expected record-format hint, not the full wording. The message should be useful to an operator without making harmless copy edits break the suite. (`.claude/skills/test-content-quality/test/run-fixtures.ts`)

The fifth risk is directory semantics surprise. `loadEvidenceRecords` aggregates records across all markdown files in a directory and halts only when the aggregate is empty. (`.claude/skills/test-content-quality/scripts/proper-noun-core.ts`) Removing the final fallback means a malformed file inside an otherwise valid evidence directory may be ignored rather than halting. That preserves current aggregate semantics. The acceptance fixture should cover the incident shape: a single evidence file, or an all-malformed evidence path, yielding zero usable records.

The sixth risk is scope creep into documentation and upstream authoring. The planning brief explicitly defers evidence-format documentation and write-time guidance. The implementation should update only code and fixture assets needed for the parser and halt contract, not broaden the issue into skill-doc rewrites.

# Simpler Alternative

One simpler alternative is to loosen only `markdownField` and leave the fallback in place. That would likely fix the reported bold-label incident, because `- **Name**: Dr. Jane Smith` would finally parse. I do not recommend it because it leaves the silent-degradation mechanism intact for every other unreadable evidence shape. The user asked for "looser + loud," and the loud half is what turns a future parser miss into an actionable HALT instead of a cascade of false `proper-noun-source` failures.

Another simpler alternative is to leave parsing strict and only improve the `MISSING_INPUT` message. That also fails the issue. The message cannot help if the fallback prevents `records.length === 0`, and the operator would still see ordinary content violations instead of the true evidence-format problem. (`.claude/skills/test-content-quality/scripts/proper-noun-core.ts`)

A third alternative is to add a new preflight evidence check. That is worse than the planned repair because preflight currently validates handoff and content-root resolution only. (`.claude/skills/test-content-quality/scripts/preflight.ts`) Duplicating evidence parsing there would create parallel behavior that could drift from the validation runner.

A fourth alternative is broad separator support, such as accepting `- Name - Dr. Jane Smith` or `- Name -- Dr. Jane Smith`. That is not a safe simplification. It changes the evidence grammar and creates a larger fail-open surface than the issue requires.

# Checklist

- [ ] Keep the implementation scoped to `.claude/skills/test-content-quality/scripts/proper-noun-core.ts` plus content-quality fixtures.
- [ ] Update `markdownField` so bullet keys wrapped by complete cosmetic markers `**`, `*`, `__`, or `_` parse as the same key as the unwrapped form.
- [ ] Keep the captured inner key constrained to the existing strict key shape.
- [ ] Keep `:` as the only key/value separator.
- [ ] Preserve existing value parsing so value-side punctuation and dash characters continue to behave as they do today.
- [ ] Ensure the loosened key parsing is shared by both `fieldMap` and `fieldBlocks`, since both call `markdownField`.
- [ ] Leave frontmatter parsing unchanged.
- [ ] Leave roster-table row parsing unchanged unless a tiny shared key-normalization helper is needed and existing table headers remain compatible.
- [ ] Preserve the section-level `isEvidenceHeading(section.heading)` record path.
- [ ] Remove or reshape only the final no-record fallback so files with no usable evidence records return zero records.
- [ ] Keep the halt code as `MISSING_INPUT`.
- [ ] Enrich the zero-record halt message with the evidence path and expected evidence shapes.
- [ ] Add a passing fixture where evidence uses bold and whitespace-wrapped bullet labels for a real approved name.
- [ ] Include at least `Name` and one list field such as `Aliases`, `Credentials`, or `Affiliations` in cosmetic-wrapper coverage so value splitting still behaves.
- [ ] Add a HALT fixture for a non-empty evidence file that produces no usable records.
- [ ] In the HALT fixture, assert exit 2, `MISSING_INPUT`, and useful diagnostic substrings rather than exact full text.
- [ ] Register the new fixture cases in `.claude/skills/test-content-quality/test/run-fixtures.ts`.
- [ ] Confirm existing proper-noun fixtures remain unchanged in outcome, especially frontmatter/table evidence and multi-record cases.
- [ ] Run `bun run hooks:typecheck`.
- [ ] Run `bun run test:content-quality`.
- [ ] Do not remediate any consumer-project evidence file as part of this issue.
- [ ] Do not add model invocation, fuzzy extraction, or prose-name mining.

## Rebuttal Addendum

Pending rebuttal against Claude's independent planning position. Codex materially rewrote its independent planning position on 2026-06-30, so any earlier Codex rebuttal should be treated as stale.

## Addendum Log

- 2026-06-30 - Codex wrote the independent planning position from `planning/plan.md` and live code grounding; Claude's independent position remained pending at that time.
- 2026-06-30 - Codex added a planning rebuttal after reading Claude's independent planning position.
- 2026-06-30 - Codex rewrote its independent planning position in more detail from `planning/plan.md` and live code grounding only; Codex reset its rebuttal addendum to pending because the independent position changed materially.
