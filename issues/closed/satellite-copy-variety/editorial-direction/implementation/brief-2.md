# Worker brief 2 — part-label definition + assembly refusal

Worktree: `/home/ivan/.akrogon/worktrees/framework/editorial-direction-u2`
Unit: U2 (plan decision D5; criterion C6)

## 1. Goal

One part-label definition (`PART_LABELS`) that both assembly and the
instructions' agreement test read, plus assembly refusing a body heading
whose text equals an internal part label of the brief's `page_kind`.

## 2. Acceptance criteria

1. `bun test ./.claude/skills/write-satellite-content/test/assemble-page.test.ts` passes end to end, including the appended `part-label heading findings refuse with the heading text` describe:
   - `provider_review` body containing `## The Verdict` → exit 1, stdout contains `part_label_heading` and `The Verdict`, no page written;
   - the same body with `## What the Rating Means for Your Home` → `ASSEMBLY_OK <slug>`, page written.
2. `PART_LABELS` covers all 15 `CanonicalPageKind` values exactly, built from the 15 `page-kind-*.md` files' current `required_sections`/`optional_sections` backtick lists.
3. `findBodyH1s` keeps its exact signature and export; the frozen renderer bundles are untouched.

## 3. Read-first

- `.claude/shared/satellite-markdown/body-h1.ts` — the detector to extend (`findBodyHeadings(markdown): {line,text,tag}[]`; `findBodyH1s` becomes the h1 filter).
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` — `findBodyH1s` import + the `body_h1` finding loop ~line 375 and `addFinding` usage; `brief.page_kind` field.
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — `CanonicalPageKind`.
- The 15 `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-*.md` — extract each backtick label from the `required_sections`/`optional_sections` lines verbatim (e.g. provider_review required: `the opening`, `the verdict`, `the pros and cons`, `the alternatives comparison`, `the call to action`; optional: `the pricing note`). `thank_you` has only required (`the confirmation`, `the onward reading`); `topn_list` has none listed — give it `optional: []`.
- `.claude/skills/write-satellite-content/test/assemble-page.test.ts` — the appended describe and `baseBrief`/`makeSite` helpers.

## 4. Change list and interfaces

- New `.claude/skills/write-satellite-content/scripts/page-kind-parts.ts`:
  - `PART_LABELS: Record<CanonicalPageKind, {required: string[]; optional: string[]}>` — all 15 keys, labels verbatim from the files.
  - `partLabelsFor(kind: string): {required: string[]; optional: string[]} | undefined` → `PART_LABELS[kind as CanonicalPageKind]` (undefined for unknown kinds).
- `.claude/shared/satellite-markdown/body-h1.ts`: extract `findBodyHeadings(markdown): {line:number; text:string; tag:string}[]` (every heading_open token: line = `token.map![0] + 1`, text = next token's content, tag = `token.tag`); `findBodyH1s` filters tag `'h1'`, same return type. Keep the doc comment updated minimally.
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts`: after the existing `findBodyH1s` loop (before hash checks), scan `findBodyHeadings(sessionBody)`; when `brief.page_kind` resolves via `partLabelsFor` to a label list, a heading whose normalized text equals a normalized label emits `addFinding('paragraphs', 0, 'part_label_heading: <text> at body line <n>')` and the function returns before hash checks — same early-return position as `body_h1`. Normalization: reuse `normalizeFragment` from `./editorial-direction` if that module already exists in this worktree; if not (parallel wave 1), define the identical normalization inline here (`toLowerCase`, non-alphanumeric→space, collapse, trim) — do not create a second exported normalizer.
- `verify-network.ts`: add `part_label_heading: 'paragraphs'` to `ITEM_KIND` (~line 122) so the finding routes to the paragraphs worker.

Owned paths: `page-kind-parts.ts` (new), `body-h1.ts`, `assemble-page.ts`,
the `ITEM_KIND` line in `verify-network.ts`. No other edits to
`verify-network.ts`.

## 5. Do-not

- Do not write or edit any test. The appended describe in `assemble-page.test.ts` is committed and is the contract; a wrong or red test returns a mismatch.
- Do not edit any `page-kind-*.md` file (another unit owns them); copy the labels out, do not move them.
- Do not touch `renderers/` (frozen bundles keep their inlined copy).
- Do not scan frontmatter — pass the same `sessionBody` string the h1 loop uses.
- Do not add kind-specific exceptions: an unknown `page_kind` simply skips the check.
- Return a mismatch with evidence instead of widening scope; the exception is a revised brief from A. Every exclusion above exists because sibling units own the named files and the committed test is the proof.

## 6. Steps

1. Read body-h1.ts, the assemble finding block, and the 15 page-kind files' label lines.
2. Write `page-kind-parts.ts` with all 15 entries.
3. Extend `body-h1.ts`.
4. Edit `assemble-page.ts` (imports + the label scan).
5. Add the `ITEM_KIND` entry.
6. Run the command in section 7 until green (file also runs a live-prep fixture; expect ~minutes).

Advisory size: ~4 files, under ~16 turns.

## 7. Commands

`akrogon run-check --name 'u2-assemble' -- bun test ./.claude/skills/write-satellite-content/test/assemble-page.test.ts`

## 8. Done-when, evidence, report

All section-2 criteria green, commit id returned with the report,
changed files and reasons, the run-check cite line, limitations and
unverified criteria named.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
