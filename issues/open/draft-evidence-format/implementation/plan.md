# Implementation Brief — draft-evidence-format

Inherited from `planning/plan.md` (approved decision). Synthesized from both implementation consultant positions plus both rebuttal addendums; no decision fork remains. Execution-ready pending the `I-ready` approval gate.

## Inherited Intent Snapshot

- **Requested change:** Loosen the proper-noun evidence reader to tolerate cosmetic markup, and make a genuinely unreadable evidence file halt loudly instead of degrading into a junk allowlist. Both changes in `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`.
- **Execution outcome sought:** `- **Name**: Dr. Jane Smith` parses identically to `- Name: Dr. Jane Smith`; a zero-usable-record file halts with `MISSING_INPUT` (exit 2) naming the path and expected format; covered by two new fixtures.
- **Why this implementation matters now:** A live blueprint run produced 40+ false `proper-noun-source` violations from a correctly-authored but cosmetically-formatted evidence file. The gate must fail loud, not confidently wrong.
- **Constraints and exclusions:** No LLM in the parse/validate/error path (`disable-model-invocation: true`). Cosmetic-only looseness — no structural relaxation, no fail-open, separator stays `:`. No consumer-file remediation. Docs/upstream deferred.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. (Here: strip a wrapper inside the existing reader; delete a junk fallback and its now-orphaned helper; enrich one message — no new modules.)
- **Execution trigger:** Run `implement-issue` once the issue reaches `I-ready`.

## Implementation Scope

Three edits in one source file plus two fixtures wired into the existing harness:

1. `markdownField` (`:285-291`, regex at `:286`) in `.claude/skills/test-content-quality/scripts/proper-noun-core.ts` — balanced cosmetic-wrapper strip on the bullet-field key, enforced by a regex backreference. `normalizeFieldKey` (`:293`) and `tableFieldBlocks` (`:243`) are untouched.
2. `recordsFromMarkdown` final fallback (`:159-160`) — `return []`; delete the now-orphaned `fieldMap` helper (`:175-183`). The `:155` evidence-heading branch and the `:158` guard stay intact.
3. `loadEvidenceRecords` halt (`:68`) — enrich the `MISSING_INPUT` message; keep the code and exit 2.
4. Two fixtures under `.claude/skills/test-content-quality/test/fixtures/` registered in `.claude/skills/test-content-quality/test/run-fixtures.ts`.

## Non-Goals

Carried from `planning/plan.md`: no LLM, no structural relaxation, no fail-open, no consumer-file remediation, no documentation surface. Specifically: no change to `normalizeFieldKey`, `tableFieldBlocks`, frontmatter parsing (`:163`), candidate extraction, surface-form generation, or the separator (stays `:`). No bolded-table-header support (out of scope; the strip is `markdownField`-local). No CLI-spawn re-proof of the pre-existing `MISSING_INPUT → exit 2` mapping.

## Deliverables

- A `markdownField` regex that strips a **balanced** emphasis wrapper (`**`, `*`, `__`, `_`) plus whitespace around the key, holding the inner key class strict (`[A-Za-z_ -]+`) and the separator at `:`.
- A `recordsFromMarkdown` fallback that returns `[]` for a non-empty zero-record file, with the orphaned `fieldMap` helper deleted.
- An enriched `MISSING_INPUT` halt message at `:68` naming the evidence path and the three accepted record shapes.
- A PASS fixture (`proper-noun-bold-field-pass`) proving the balanced cosmetic set plus list-field splitting.
- A HALT fixture (`proper-noun-unreadable-evidence-halt`) proving the loud zero-record halt fires with the right code and message.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

- **Fail-open from over-loosening (highest, inherited).** Mitigation is structural: the strip is confined to `markdownField`, the inner key class is unchanged, the separator stays `:`, and the balanced backreference rejects asymmetric runs (`**Name*` → `null`, not a half-stripped key). The PASS fixture pins the tolerated cosmetic set.
- **Orphaned dead code after the fallback removal.** `fieldMap` (`:175-183`) has exactly one caller — the `:160` fallback. Removing the fallback without deleting `fieldMap` ships dead code and violates the minimal-diff discipline. The execution order deletes both together and the final `git --no-pager diff` confirms no leftover.
- **HALT fixture exercising the wrong path.** If the HALT heading satisfies `isEvidenceHeading` (`:309-310`: a `TITLE_PREFIXES` prefix like `Dr. ` or a `CREDENTIAL_SUFFIXES` match like `, MD`), the `:155` branch fabricates a record and the file does not halt. The fixture heading must be a plain non-evidence title — `# Team` fails both checks and is correct.
- **PASS fixture accidentally exercising a multi-record boundary.** `name` and `display_name` are both record-start keys; two record-start fields in one continuous block can trigger the `startsRecord`/`hasRecordStart` split, making a cosmetic-wrapper fixture quietly test multi-record parsing instead. The PASS fixture uses a single record-start key (wrapped `Name`) and covers the remaining wrapper forms with non-record-start list fields (`Aliases`, `Credentials`, `Affiliations`).
- **Underscore-boundary key (low).** The inner class `[A-Za-z_ -]` admits `_`, so an unwrapped key like `_internal` must still parse via the plain alternative. It does (the plain branch `([A-Za-z_ -]+)` matches it); confirm with a check. None of the supported keys (`name`, `display_name`, `label`, `aliases`, `credentials`, `affiliations`) start or end with `_`.
- **Regex readability (not correctness).** The two-alternative-plus-backreference pattern is dense. If review finds it too opaque, a named `stripBalancedEmphasis` helper on the same path gives identical behavior in ~6 readable lines; the regex is primary because it adds no new symbol and the decision permits but does not require a helper.

## Ordered Execution Structure

Execute in order; each step is independently verifiable.

### Step 1 — `markdownField` balanced-wrapper strip

Replace the pattern at `:286`

```
/^[-*]\s+([A-Za-z_ -]+):\s*(.+)$/
```

with

```
/^[-*]\s+(?:(\*\*|__|\*|_)\s*([A-Za-z_ -]+?)\s*\1|([A-Za-z_ -]+))\s*:\s*(.+)$/
```

The captured key is `match[2] ?? match[3]`; the value comes from `match[4]` and continues into the existing `fieldValues(key, match[4])` call. The backreference `\1` forces the closing run to equal the opening run, so `**Name**`, `*Name*`, `__Name__`, `_Name_`, and inner/surrounding whitespace all yield the strict key, while `**Name*` matches neither alternative and returns `null`. Double-token alternatives (`\*\*`, `__`) precede single-token (`\*`, `_`) so the wrapper closes against the same run it opened with. The `\s*` before `:` is retained so the wrapped case tolerates a pre-colon space symmetrically with the plain path. The wrapper never reaches `normalizeFieldKey` (`:293`), leaving the shared normalizer and `tableFieldBlocks` (`:243`) untouched.

### Step 2 — fallback `return []` plus dead-code removal

In `recordsFromMarkdown`, replace `:159-160`

```
const heading = firstHeading(body) || basename(filePath, '.md');
return [recordFromFields(sourceRelativePath, heading, fieldMap(body))];
```

with `return [];`. Then delete the now-unreferenced `fieldMap` function (`:175-183`). Leave the `:155` `isEvidenceHeading` branch and the `:158` guard untouched — they are mutually exclusive with the fallback, so `:155` is preserved by construction. `firstHeading` (`:313`) stays in use at `:151`.

### Step 3 — enriched halt message

At `loadEvidenceRecords` (`:68`), keep the `ValidatorHalt('MISSING_INPUT', …)` call and exit path (exit 2 is produced downstream by the CLI runner). Extend the message to name the evidence path **and** the three accepted record shapes: heading + bullet `key: value` fields, frontmatter `inputs.business.name` / `inputs.brand.name`, and roster tables with name columns.

### Step 4 — fixtures

**PASS — `proper-noun-bold-field-pass`** (`expectRun('proper-noun-bold-field-pass', 'pass', [])`):

- `fixtures/proper-noun-bold-field-pass/content/` — an authored, in-scope page naming the approved person so a candidate is generated and `requiresProperNounEvidence` fires.
- `fixtures/proper-noun-bold-field-pass/business-data/` — an evidence file under a **non-evidence heading** whose fields use one record-start key and exercise all four balanced wrappers plus list splitting:

  ```
  # Team

  - **Name**: Dr. Jane Smith
  - *Aliases*: Dr. Smith; Jane Smith
  - __Credentials__: MD
  - _Affiliations_: Northstar Clinic
  ```

  Single record-start key (wrapped `Name`) avoids an accidental multi-record split; `Aliases`/`Affiliations` carry list values so the `fieldValues` `[;,]` split (`:297-299`) stays covered through the strip.

**HALT — `proper-noun-unreadable-evidence-halt`** (in-process named helper):

- `fixtures/proper-noun-unreadable-evidence-halt/content/` — a page with a candidate so evidence is required.
- `fixtures/proper-noun-unreadable-evidence-halt/business-data/team.md` — `# Team` plus prose, no parseable field line.
- Assertion via a named in-process helper in `run-fixtures.ts` that catches the thrown `ValidatorHalt` and asserts `code === 'MISSING_INPUT'` plus message substrings (the evidence path and an expected-format hint). This directly tests the new contract — that the halt fires and what it says. The `MISSING_INPUT → exit 2` mapping is pre-existing infrastructure already covered by `expectMissingUnitSpecsPathHalt` and `expectCliHaltQuarantine`, so a CLI-spawn exit-2 re-proof is optional, not required.

Register both cases in the `results` array.

## Review Addendum

Synthesis context (pre-review): synthesis resolved the two inter-position deltas before execution: (1) delete the orphaned `fieldMap` in the same change (Codex's "confirm `fieldMap` inherits" checklist item is moot post-change — nothing reaches `fieldMap` once the fallback returns `[]`); (2) the HALT assertion is the in-process named helper, not a CLI spawn (Claude retracted the CLI-spawn-required framing; the exit-2 mapping is already covered). Plus two micro-adoptions: keep `\s*` before the colon, and use a single record-start key in the PASS fixture.

### Review - Claude

- Last review date: 2026-06-30
- Checked by agent: Claude
- Checker LLM: claude-opus-4-8
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Codex's implementation matches the synthesized execution brief exactly across all four edits; both gates green; diff scope is parser + two fixtures + registration only. No findings.

#### Fix Checklist

- [x] Step 1 — `markdownField` (`:286`) regex is the agreed backreference form `/^[-*]\s+(?:(\*\*|__|\*|_)\s*([A-Za-z_ -]+?)\s*\1|([A-Za-z_ -]+))\s*:\s*(.+)$/`; key = `normalizeFieldKey(match[2] ?? match[3])`, value `match[4]`; double-token alternatives precede single-token; `\s*` before colon retained.
- [x] Step 2 — `recordsFromMarkdown` fallback returns `[]`; orphaned `fieldMap` deleted; `:155` `isEvidenceHeading` branch and `:158` guard intact; `firstHeading`/`basename` still used at `:151-152` (no orphaned imports).
- [x] Step 3 — `loadEvidenceRecords` `MISSING_INPUT` message enriched in place with evidence path + the three accepted shapes; code and exit unchanged.
- [x] Step 4 — PASS fixture `proper-noun-bold-field-pass` (`# Team` non-evidence heading, single record-start key `**Name**`, all four wrappers, list fields) and HALT fixture `proper-noun-unreadable-evidence-halt` (in-process named helper asserting `MISSING_INPUT` + path + format substrings); both registered in `results`.
- [x] `bun run hooks:typecheck` green; `bun run test:content-quality` green (40 PASS, including both new fixtures).
- [x] `tableFieldBlocks`, `normalizeFieldKey`, frontmatter parsing, candidate extraction untouched; no fail-open; no model in the loop.

## Regression Checklist

- [x] Existing `proper-noun-pass/` and `proper-noun-frontmatter-table-pass/` fixtures still pass unchanged.
- [x] Gate stays deterministic; no model invocation introduced.
- [x] Structural contract unchanged: a line that is not a cosmetically-wrapped `key: value` field is still not a field; separator stays `:`.
- [x] No fail-open: a name genuinely absent from evidence is still flagged; `**Name*` and other asymmetric runs return `null`.
- [x] An unwrapped underscore-boundary key (`_internal`) still parses via the plain alternative.
- [x] `tableFieldBlocks` (`:243`), `normalizeFieldKey` (`:293`), and frontmatter parsing (`:163`) are byte-for-byte unchanged.
- [x] `git --no-pager diff` shows only `proper-noun-core.ts`, the two fixture directories, and the `run-fixtures.ts` registration changed.

## Rollout Notes

Framework-internal test-gate change; no runtime/service rollout. Verification gates:

- [x] `bun run hooks:typecheck` green.
- [x] `bun run test:content-quality` green.

## Done Means

The proper-noun gate reads an approved name written with ordinary bold/whitespace markup as the same record as the plain form, and a genuinely unreadable evidence file stops the checkpoint with an exit-2 `MISSING_INPUT` diagnostic that names the file and the expected format — with no model in the loop, no widening of the structural contract, and no dead code left behind.

## Grounding Anchors

- `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`
- `.claude/skills/test-content-quality/test/run-fixtures.ts`
- `.claude/skills/test-content-quality/scripts/preflight.ts`
- `.claude/skills/test-content-quality/subroutines/validation/proper-noun-source.md`
- `issues/config.yaml`

## Doc/Code Tensions

None observed during the implementation grounding pass. The planning-pass tensions (the "empty allowlist" vs. junk-fallback mechanism, and the superseded preflight-check framing) are resolved and recorded in `planning/plan.md`; the implementation grounding re-confirmed the cited line anchors against live `proper-noun-core.ts` and `run-fixtures.ts` with no new divergence.

## Addendum Log

- 2026-06-30 — Implementation scaffold seeded during import; awaited planning approval.
- 2026-06-30 — Implementation synthesis. Both consultant positions converged independently on the same backreference regex, `return []` with `:155` preserved, an enriched in-place `MISSING_INPUT` halt, and two fixtures in the existing harness. Resolved the two inter-position deltas (delete orphaned `fieldMap`; in-process named-helper HALT assertion over CLI-spawn) and folded in two micro-refinements (keep `\s*` before the colon; single record-start key in the PASS fixture to avoid an accidental multi-record split). Rewrote the brief into an ordered execution plan. No decision fork; phase advances to `I-synth` pending the execution-ready approval gate.
- 2026-06-30 — Claude contract review (model claude-opus-4-8) of Codex's implementation in worktree `draft-evidence-format`. Inspected the committed diff (`proper-noun-core.ts`, `run-fixtures.ts`, two fixture directories); confirmed all four steps match the brief, no orphaned imports, scope clean, both gates green (40 fixtures PASS). No findings. Composed target merge-ready; phase already `C-ready`, so held without transition, awaiting operator merge approval.
