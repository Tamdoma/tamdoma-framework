# Design: architecture-gate

## Binding decisions, verbatim

### checker-rules (issues/chart/checker-false-reports/forks/checker-rules.md)

#### Taken

A's picks under autopilot, 2026-10-28. No standing consultant dissent; B and C final positions match each pick.

- Q3: check 8 matches `md(` only; `fail-nested-mdinline` flips to a pass case; a `<p set:html={md(...)}>` fail case stays in the same self-test; header comment and message drop mdInline; content-rendering-helpers.md hard rule 1 names `md()` or `mdInline()` per rule 4 (A,B,C; rule 1 wording from B). Reason: `marked.parseInline` emits no `<p>`, and four docs already prescribe the form. Rejected: changing the build rules and rewriting consumer components.
- Q4: check 12 finds its map entry through `findComponentMapEntryForFile`, which also accepts a declared path with a leading `src/components/` prefix (path match first, basename only for bare declarations); the opening tag is read whole, ignoring `>` inside quotes and `{...}`; class strings in `class:list` count like `class=` (A,B,C; prefix acceptance B,C, A switched). Reason: all three modes block the reporter's components, and the prefix names the file unambiguously; refusing it silently is the current bug. Check 13 keeps passing because it shares the helper. Rejected: lookup only (two reported modes stay); a real Astro parser (cost without need); refusing the prefix (C: only acceptable as a loud map error, which is new surface).
- Q7: four parallel leaves by checker file, one issue holding all six sources, no blocked-by (A,B,C): binding-checks (#448, #455), link-paragraph-coverage (#449), architecture-gate (#452, #453), analytics-sink-skip (#458). Reason: candidate-binding.js is touched by one leaf only, and two fewer lifecycle cycles than one leaf per issue. Rejected: six leaves (B's map, withdrawn).

Ownership here: Q3, Q4; Q7 for the split. Excluded: Q1 (binding-checks), Q2 (link-paragraph-coverage), Q5 (binding-checks), Q6 (analytics-sink-skip).

### Correction after leaf review (A, 2026-10-28, from slots/leaf-review-B.md F8-F14 and leaf-review-C.md)

- Q4 `class:list` (B F12, C; true entries B F17): array entries that certify are string literals, template literals, bare identifiers resolved as `class={id}` is (frontmatter assignment for map parity, `contentAreaClasses*` for legacy), and object entries whose value is the literal `true`; object entries with any other value and `cond && x` expressions do not certify. The prefix strip lives in `findComponentMapEntryForFile`; `scan-helpers.js` is unchanged (C).
- Red-first scope (B F8, C): only repaired false reports are shown red on the base; preserved negatives and already-passing forms stay green.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

- Bug fixes: criterion 1's mdInline case, criterion 3's two path forms, criterion 4's `class:list` identifier form, `class:list` with a path-form entry and the `>`-before-prose case, and criterion 5 are shown red on the base and green after; the bare-filename form, the `class:list` string-literal form with a bare entry and the `>`-after-prose form pass on the base and stay green (C).
- Delete the false expectation with its reason: the `fail-nested-mdinline` self-test asserts the wrong rule (mdInline emits no `<p>`); it becomes a pass case, and a `md()`-in-`<p>` fail case keeps check 8's negative proof (criterion 1).
- Check 12 has no fixture today (C). Its cases join the existing markdown-field self-test (`--self-test-markdown-fields`, run by `test:sb-arch-markdown-fields` inside `test:sb-arch-selftests` in `framework:verify`); no new script. Use multi-token prose class strings so the identifier `proseClasses` cannot match by substring (B).

## Leaf architecture

Owned surfaces: `.claude/skills/dev-build-astro/scripts/lib/architecture/rendering-checks.js` (`checkNestedParagraphSetHtml`, `checkContentAreaClasses`, `findComponentMapEntryForFile`); `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` (header comment, check 8 message, self-test); fixtures under `.claude/skills/dev-build-astro/test/markdown-field-fixtures/`; `.claude/skills/dev-build-astro/subroutines/phases/content-rendering-helpers.md` hard rule 1. Open for the plan: whether `kit/quickref.md`, `libraries/astro-syntax-quickref.md`, `libraries/content-separation-patterns.md` or `component-build.md` state a rule that contradicts criterion 1; they were read at charting as agreeing.

State changed and its consumers:

- `findComponentMapEntryForFile` gains the `src/components/` prefix form, stripped inside that function; `scan-helpers.js` `normalizeComponentPath` is unchanged and not owned (C); its other consumer is check 13 (`hasMarkdownRender` path), which must keep its behavior (criterion 7). Path match first; basename only for a declared value with no `/`.
- Check 12's tag read: the opening tag runs from its `<` to the first `>` outside quotes and `{...}`; class values are taken from `class=` and `class:list=`. In `class:list`, only unconditional array entries certify: string literals, template literals and bare identifiers, with identifiers resolved as `class={id}` already is (frontmatter assignment for map parity, the `contentAreaClasses*` name for legacy); object entries and conditional expressions do not certify (B F12, C). No JavaScript evaluator. The map-parity and legacy branches both use it.

Exclusions: exact-string prose parity rules (unchanged); the component map contract text in design-create-components (unchanged); component-loader path resolution.
