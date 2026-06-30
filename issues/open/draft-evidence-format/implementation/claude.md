# Position

The planning decision is settled and correct: balanced wrap-and-strip on the `markdownField` path, separator held at `:`, `return []` at the `:159-160` fallback while preserving `:155`, and an enriched exit-2 `MISSING_INPUT` halt, proven by two fixtures. My independent implementation grounding adds four execution-grade facts the planning brief leaves open, each of which changes *how* the code is written, not *what* is decided:

1. **The balance constraint is best enforced by the regex itself, not a post-match check.** A single backreference makes an asymmetric wrapper fail to match with no helper and no equality test, which is the lowest-complexity way to satisfy "`**Name*` must fail to parse." (`.claude/skills/test-content-quality/scripts/proper-noun-core.ts`)
2. **Removing the fallback orphans `fieldMap`.** `fieldMap` (`:175`) has exactly one caller — the `:160` fallback — so `return []` turns it into dead code that must be deleted in the same change to honor the minimal-diff/no-redundant-code constraint. `firstHeading` stays (still called at `:151`). (`.claude/skills/test-content-quality/scripts/proper-noun-core.ts`)
3. **The HALT fixture's exit-2-plus-message assertion needs the CLI-spawn harness, not in-process `expectHalt`.** `expectHalt` only inspects the thrown `ValidatorHalt.code`; it cannot see the message text or the process exit code. Asserting "exit 2 + path + expected-format substrings" requires the `Bun.spawnSync` + stderr pattern already used by `expectMissingUnitSpecsPathHalt`. (`.claude/skills/test-content-quality/test/run-fixtures.ts`)
4. **The PASS fixture must route a list-like field through the wrapper strip** to prove the strip touches only the key and leaves `fieldValues` `[;,]` splitting (`:297-299`) intact. (`.claude/skills/test-content-quality/scripts/proper-noun-core.ts`)

# Recommended Direction

Three code edits in `proper-noun-core.ts` plus two fixtures wired into `run-fixtures.ts`, in this order.

**1. `markdownField` (`:285-291`) — balanced wrapper strip via backreference.** Replace the pattern

```
/^[-*]\s+([A-Za-z_ -]+):\s*(.+)$/
```

with one that optionally consumes a *balanced* emphasis wrapper and trims whitespace inside it, holding the inner key class strict:

```
/^[-*]\s+(?:(\*\*|__|\*|_)\s*([A-Za-z_ -]+?)\s*\1|([A-Za-z_ -]+))\s*:\s*(.+)$/
```

The captured key is `match[2] ?? match[3]`; values come from `match[4]`. The backreference `\1` forces the closing run to equal the opening run, so `**Name**`, `*Name*`, `__Name__`, `_Name_`, and surrounding whitespace all yield the strict key, while `**Name*` falls through both alternatives and returns `null` — fail to parse, not half-strip. The wrapper never reaches `normalizeFieldKey` (`:293`), so the shared normalizer and `tableFieldBlocks` (`:243`) are untouched, exactly as the decision requires. This keeps the change local to the single bullet-field reader and needs no helper. (`.claude/skills/test-content-quality/scripts/proper-noun-core.ts`)

**2. `recordsFromMarkdown` (`:159-160`) — `return []` and delete the orphaned helper.** Replace

```
const heading = firstHeading(body) || basename(filePath, '.md');
return [recordFromFields(sourceRelativePath, heading, fieldMap(body))];
```

with `return [];`, and delete the now-unreferenced `fieldMap` function (`:175-183`). Leave the `:155` `isEvidenceHeading` branch and the `:158` guard untouched — they are mutually exclusive with the fallback, so the `:155` path is preserved by construction. `firstHeading` (`:313`) remains in use at `:151`. (`.claude/skills/test-content-quality/scripts/proper-noun-core.ts`)

**3. `loadEvidenceRecords` (`:68`) — enrich the halt message.** Keep the `ValidatorHalt('MISSING_INPUT', …)` call and exit path (exit 2 is produced downstream by the CLI runner, confirmed by `expectMissingUnitSpecsPathHalt`); extend the message to name the evidence path **and** the three accepted record shapes (heading + bullet `key: value` fields, frontmatter `business`/`brand` name, roster table). (`.claude/skills/test-content-quality/scripts/proper-noun-core.ts`, `.claude/skills/test-content-quality/test/run-fixtures.ts`)

**4. Fixtures.** PASS fixture as a new `expectRun('proper-noun-bold-field-pass', 'pass', [])` case: `fixtures/proper-noun-bold-field-pass/content/` holds an authored, in-scope page naming the approved person (so a candidate is generated and `requiresProperNounEvidence` fires), and `fixtures/proper-noun-bold-field-pass/business-data/` holds an evidence file under a non-evidence heading whose fields exercise the full balanced set (`- **Name**: …`, `- *Display Name*: …`, `- __Aliases__: a; b`, `- _Credentials_: MD`) — including the list-like `Aliases`/`Credentials` field. HALT fixture as a CLI-spawn case modeled on `expectMissingUnitSpecsPathHalt`: content page with a candidate, `business-data/team.md` = `# Team` plus prose and no parseable field, asserting `exitCode === 2`, `stderr` includes `MISSING_INPUT`, the evidence path, and an expected-format substring. Register both in the `results` array. (`.claude/skills/test-content-quality/test/run-fixtures.ts`)

# Risks

- **Underscore-boundary key regression (low, worth a verification line).** The inner key class `[A-Za-z_ -]` already admits `_`, so a key that legitimately *starts or ends* with `_` (e.g. `_internal`) parsed before and would now require a balanced `_…_` wrapper or fall to the plain branch. The plain branch `([A-Za-z_ -]+)` still matches `_internal`, so this is safe — but confirm the plain alternative is reached for unwrapped underscore keys, and that none of the supported keys (`display_name`, `name`, `label`, `aliases`, `credentials`, `affiliations`) start/end with `_`. (`.claude/skills/test-content-quality/scripts/proper-noun-core.ts`)
- **Regex density (readability, not correctness).** The two-alternative-plus-backreference pattern is compact but dense. If review prefers readability over the one-liner, the Simpler Alternative below trades a few lines for an explicit helper with identical behavior.
- **Fixture under-coverage of the uniform reader.** `markdownField` feeds both `fieldMap` (now deleted) and `fieldBlocks` (`:216`). With `fieldMap` gone the strip is exercised only through `fieldBlocks`; the PASS fixture must route its bold fields through a section so `fieldBlocks` is the path under test. No second reader needs the change. (`.claude/skills/test-content-quality/scripts/proper-noun-core.ts`)
- **HALT fixture exercising the wrong path (the planning deeper-round risk, re-confirmed).** If the HALT heading satisfies `isEvidenceHeading` (`:309-310`), `:155` fabricates a record and the file does not halt. `# Team` fails both `TITLE_PREFIXES` and `credentialsFrom`, so it is the correct heading. (`.claude/skills/test-content-quality/scripts/proper-noun-core.ts`)

# Simpler Alternative

Keep the original strict regex and add a small private helper on the `markdownField` path: capture a widened key, then `stripBalancedEmphasis(raw): string | null` returns the inner key when the leading and trailing runs match (or both absent) and `null` otherwise; `markdownField` returns `null` when the helper does. Behavior is identical to the backreference regex; it trades one dense line for ~6 readable ones and a named function. I recommend the backreference regex as primary (lower net complexity, no new symbol, the decision explicitly says a helper is permitted but not required), and offer this only if review finds the regex too opaque. Either way the strip stays on the `markdownField` path and never enters `normalizeFieldKey`.

# Checklist

### Edit 1 — `markdownField` balanced wrapper strip

- [ ] Replace the `markdownField` regex (`:286`) with the balanced-wrapper-plus-plain alternation; key = `match[2] ?? match[3]`, values = `fieldValues(key, match[4])`.
- [ ] Confirm `**Name**`, `*Display Name*`, `__Aliases__`, `_Credentials_`, and inner/surrounding whitespace normalize to the strict keys; confirm `**Name*` and `_Name` return `null`.
- [ ] Confirm the wrapper is stripped before `normalizeFieldKey` (`:293`); leave `normalizeFieldKey`, `tableFieldBlocks` (`:243`), and frontmatter parsing (`:163`) untouched.
- [ ] Confirm the value side (`\s*(.+)$`) is unchanged and `fieldValues` `[;,]` splitting (`:297`) still applies to list keys.
- [ ] Confirm an unwrapped underscore-boundary key (`_internal`) still parses via the plain branch (regression check).

### Edit 2 — fallback `return []` + dead-code removal

- [ ] Replace `recordsFromMarkdown` `:159-160` with `return [];`.
- [ ] Delete the orphaned `fieldMap` function (`:175-183`); confirm no remaining caller.
- [ ] Leave `:155` (`isEvidenceHeading` branch) and `:158` guard intact; confirm `firstHeading` still used at `:151`.

### Edit 3 — enriched halt

- [ ] Extend the `:68` `MISSING_INPUT` message to name the evidence path and the three accepted record shapes; keep the `MISSING_INPUT` code.
- [ ] Confirm exit 2 still flows from the CLI runner (no change to the throw site beyond the message).

### Edit 4 — fixtures

- [ ] Add `fixtures/proper-noun-bold-field-pass/{content,business-data}/`; evidence file uses the full balanced set under a non-evidence heading and includes a list-like field; register `expectRun('proper-noun-bold-field-pass', 'pass', [])`.
- [ ] Add `fixtures/proper-noun-unreadable-evidence-halt/{content,business-data}/` with `business-data/team.md` = `# Team` + prose, no field; add a CLI-spawn case (modeled on `expectMissingUnitSpecsPathHalt`) asserting `exitCode === 2`, `stderr` contains `MISSING_INPUT`, the evidence path, and an expected-format substring.
- [ ] Register both cases in the `results` array.

### Verification / preservation

- [ ] `bun run hooks:typecheck` green.
- [ ] `bun run test:content-quality` green; existing `proper-noun-pass` and `proper-noun-frontmatter-table-pass` still pass unchanged.
- [ ] Gate stays deterministic; no model invocation introduced; structural contract otherwise unchanged; no fail-open on genuinely absent names.

## Rebuttal Addendum

Codex's independent implementation position and mine converge on the load-bearing shape and, strikingly, on the same mechanism: we independently arrived at the same backreference-enforced balanced-wrapper regex, `return []` at the final fallback with `:155` preserved, an enriched in-place `MISSING_INPUT` message, and two fixtures in the existing content-quality harness. That independent convergence on the exact regex form is strong corroboration that the shape is right. The rebuttal below is the two places the two positions actually differ — one where I hold a tighter line than Codex, one where Codex corrects me — plus one micro-note.

**1. Where I hold a tighter line: deleting the fallback orphans `fieldMap`, and Codex's plan leaves it as dead code.** Codex's checklist says "Confirm `fieldMap` and `fieldBlocks` inherit the new bullet-field behavior because both call `markdownField`." That premise is false after the change Codex itself prescribes. `fieldMap` (`:175`) has exactly one caller in the whole module — the `fieldMap(body)` call inside the final fallback at `:160` — which Codex replaces with `return []`. Once that line is gone, `fieldMap` is unreachable; `fieldBlocks` (`:216`) calls `markdownField` directly (`:220`) and never routes through `fieldMap`. So Codex's "confirm `fieldMap` inherits the new behavior" item is moot (nothing reaches `fieldMap`), and worse, leaving the function in place ships dead code, which violates the minimal-diff/no-redundant-code discipline this issue is bound to. The correct instruction is: delete `fieldMap` (`:175-183`) in the same change, and verify no caller remains. (`.claude/skills/test-content-quality/scripts/proper-noun-core.ts`)

**2. Where Codex corrects me: the HALT assertion should be in-process, not a CLI spawn.** My independent position argued the HALT fixture must use the `Bun.spawnSync` CLI pattern to prove "exit 2." Measured against the live harness, Codex's narrower call is better: a named in-process helper that catches the thrown `ValidatorHalt` and asserts `code === 'MISSING_INPUT'` plus the message substrings (path + expected-format hints) directly tests the actual new contract — the message content and the fact that the halt now fires. The `MISSING_INPUT → exit 2` mapping is pre-existing infrastructure already covered by `expectMissingUnitSpecsPathHalt` and `expectCliHaltQuarantine` (`:211-227`, `:170-189`), so re-proving exit 2 through a fresh subprocess for this fixture is belt-and-suspenders, not load-bearing, and stderr-substring matching is more brittle than reading `ValidatorHalt.message` directly. I retract the "must use CLI-spawn" framing as over-strict and adopt Codex's in-process named helper as the primary HALT assertion; a CLI-spawn exit-2 check is optional, not required. (`.claude/skills/test-content-quality/test/run-fixtures.ts`)

**3. Micro-note on the regex: keep `\s*` before the colon.** The two regexes differ only in that mine has `\s*:` after the wrapper/key while Codex's closes directly on `:`. Codex's form rejects a space before the colon in the wrapped case (`- **Name** : value`), whereas the plain path already tolerates it via the space in the key class plus `normalizeFieldKey` trimming. For symmetry with the brief's "surrounding whitespace" language and to avoid a wrapped-vs-plain asymmetry, I keep the `\s*` before the colon. This is a one-character nuance, not a fork. (`.claude/skills/test-content-quality/scripts/proper-noun-core.ts`)

**4. Adopt Codex's diff-inspection step.** Codex's checklist closes with `git --no-pager diff` to confirm only the parser, fixtures, and registration changed. I adopt it — and it is exactly the check that would catch a leftover dead `fieldMap` from point 1.

Net: no decision fork remains. Both positions land on the same regex, `return []` with `:155` preserved, the enriched in-place `MISSING_INPUT` message, and two fixtures in the existing harness. The only deltas are additive and mutually compatible: delete the orphaned `fieldMap` (my correction to Codex), prefer the in-process named-helper HALT assertion over a CLI spawn (Codex's correction to me), keep `\s*` before the colon, and add the diff-inspection step. Synthesis can finalize without escalation.

## Addendum Log

- 2026-06-30 — Initial independent implementation position from the approved `planning/plan.md` decision. Grounded in a re-read of `proper-noun-core.ts` (`:63-160`, `:175-311`) and `run-fixtures.ts`. Added four execution-grade specifics: backreference-enforced balanced wrapper, deletion of the orphaned `fieldMap` helper (single caller confirmed), CLI-spawn harness for the exit-2/message HALT assertion, and list-field coverage in the PASS fixture.
- 2026-06-30 — Claude implementation rebuttal against Codex's independent implementation position only (not its rebuttal). Noted independent convergence on the same backreference regex. Held a tighter line on deleting the orphaned `fieldMap` (Codex's "confirm fieldMap inherits" item is moot post-change). Conceded the HALT assertion should be the in-process named helper, retracting my CLI-spawn-required framing (exit-2 mapping already covered by existing CLI-halt tests). Kept `\s*` before the colon; adopted Codex's diff-inspection step. No decision fork.
