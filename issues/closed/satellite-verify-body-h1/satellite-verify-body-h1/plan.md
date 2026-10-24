# Plan: satellite-verify-body-h1

Synthesis, slot A, `debate: no` — planned directly from `brief.md`, `design.md` and live surfaces. No outside, model or paid call is under test; every criterion is proven by the leaf's own `bun:test` case on a hand-built finalized-network fixture run through the real `verify-network.ts` entry.

## Read first

- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — `checkPage` (page-body checks; `doc.body` is the input `findBodyH1s` reads), `ITEM_KIND` map at the top, `add`, `pageBucket`, findings → `gateRepairsMain(['emit', ...])`.
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts:334-335` — the detail format `body_h1: body line <n> <text>` on `sessionBody`, kind `paragraphs`; `:61` shows the shared import path.
- `.claude/shared/satellite-markdown/body-h1.ts` — `findBodyH1s(markdown)` → `{ line, text }[]`, 1-based line relative to the argument; no file reads, imports only markdown-it.
- `.claude/skills/write-satellite-content/subroutines/targeted/repair-paragraphs.md` — the `body_h1` resolution already written: delete the named heading line.
- `.claude/skills/_shared/scripts/gate-repairs.ts` — `emit` carries each finding's `items` verbatim into `repairs[].items` (a non-empty string array, required `:108`), which the paragraphs worker reads (`repair.items`).
- `.claude/skills/write-satellite-content/test/verify-network.test.ts` — fixture helpers: `makeRepo`, `writeConfig`, `writeLedger`, `writeProviders`, `writeLinkPlan`, `writeBrief`, `writePage`, `writeEvidence`, `writeWeaveManifest`, `writeGateHandoff`, `runVerify`, `readRepairs`, `repairSpecAbs`.
- `learnings/LESSONS.md` — reviewed; none of the listed lessons binds this leaf.

## Decisions

- **D1 — One detector, one map entry.** `checkPage` imports `findBodyH1s` from `../../../shared/satellite-markdown/body-h1` (the same module `assemble-page.ts:61` imports) and pushes one `add(buckets, site, slug, 'body_h1', 'body line ' + h1.line + ' ' + h1.text)` per returned h1. `ITEM_KIND` gains `body_h1: 'paragraphs'`. No second detector and no new repair kind; `repair-paragraphs.md` already resolves `body_h1` by deleting the heading line.

- **D2 — Scan runs on `doc.body`, unconditionally.** The detector gets `doc.body` — the committed page body without frontmatter — the same text assembly checks (`sessionBody`) and the renderer halt scans (`source.bodyMarkdown`). It runs outside the `staleGen` gate (a stale generation hash already emits `body_hash_mismatch`; the h1 finding must still be produced so repair fixes both in one unit), and before the paragraph prose scan so `body_h1` items precede `unknown_proper_noun` items in the same bucket — matching assembly's ordering (h1 check first, then paragraph scan). Placement: immediately after `const bodyHash = sha256(doc.body);`.

- **D3 — Detail string matches assembly verbatim.** `body_h1: body line <n> <text>` — code `body_h1`, detail `body line <n> <text>`. `gate-repairs emit` joins them back as `body_h1: body line <n> <text>` in `repair.items`, the exact string `repair-paragraphs.md` documents for the worker.

- **D4 — No doc changes.** `subroutines/phases/verify.md` documents route, verdict and emit behavior and lists no finding codes; adding none. `repair-paragraphs.md` and `write-satellite-batch/SKILL.md` already name `body_h1` and its resolution. Design's open point confirmed: `emit` copies finding `items` verbatim into `repair.items`, so a `paragraphs` repair unit's worker sees each `body_h1` item — nothing extra needed in the repair brief.

- **D5 — `verify-network.ts` is the only product file.** The h1 detector module, the halt text in `site-dist.ts`, assembly's check and the repair subroutine are excluded or already correct per the design's binding decisions.

## Interfaces

- `findBodyH1s(markdown: string): { line: number; text: string }[]` — existing export, unchanged.
- Item code `body_h1` → kind `paragraphs` in `ITEM_KIND` — new entry, emitted as `body_h1: body line <n> <text>` in findings `items` and `repairs[].items`.

## Checklist

Serial-solo run: the leaf is one edit site plus its committed test; A implements it, no workers.

### Wave 1

- **U1** — `.claude/skills/write-satellite-content/scripts/verify-network.ts`: add the `findBodyH1s` import beside the `assemble-page` import, the `body_h1` scan in `checkPage` per D2/D3, and `body_h1: 'paragraphs'` in `ITEM_KIND` (D1–D3, D5). Owns the only product path. Criteria: 1, 2, 3.

Doc impact: no agent or human doc changes — `verify.md` lists no finding codes and `repair-paragraphs.md`/`write-satellite-batch/SKILL.md` already document `body_h1` resolution.

## Tests committed at plan

Committed as `8519dcd07` on `satellite-verify-body-h1` before product code.

- **T1** (criteria 1–3, in `verify-network.test.ts`): `body_h1 finding: one item per h1, none for h2/fence, clean after deletion` — fixture site-1 with three finalized pages: page-02's body holds `# page two title` at body line 3 and `# nested heading` at line 9; page-03 holds h2/h3 headings plus `# not a heading` inside a fenced code block; page-01 is the client-link baseline. First `runVerify`: exit 0, `repairs` holds one `paragraphs` entry for `site-1/page-02` with `items` exactly `['body_h1: body line 3 page two title', 'body_h1: body line 9 nested heading']`, no entry for page-03 or page-01, and the repair brief exists at `spec_path`. Then page-02 is rewritten with the h2/fence body, evidence and manifest restamped, and the rerun emits no repair for page-02 (`repairs: []`). **Red on base**: `page-02 repair entry` — `h1Entry` is `undefined` (`check body-h1-criteria: 1`, log `implementation/check-body-h1-criteria-1792741473021-1741050.log`).

## Criterion → proof map

| # | Criterion | Boundary & observation | Proof command | Size | Rerun trigger |
|---|---|---|---|---|---|
| 1 | h1 page emits paragraphs repair with one `body_h1` item per h1, line and text as `findBodyH1s` reports | `verify-network.ts` `main` over the hand-built finalized network; before: `repairs` has no `site-1/page-02` entry at all; after: one entry, kind `paragraphs`, items exactly the two `body_h1: body line <n> <text>` strings. Catches: #368's gap — content-verify passing h1 bodies with no repair unit, leaving `BODY_H1_PRESENT` halts unroutable. | `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t 'body_h1 finding'` | seconds | `checkPage`, `ITEM_KIND`, or `body-h1.ts` change; consumer: gate-repairs `emit` reading findings, then the paragraphs repair worker reading `repair.items` |
| 2 | no `body_h1` item without an h1 (h2+ headings, `#` in a code fence) | same boundary; before/after: page-03 (h2/h3 + fenced `#`) produces no repair entry; the assertion is `undefined` in `repairs`. Catches: a naive `#`-prefix regex flagging fences or deeper headings. | same command | seconds | `findBodyH1s` or the scan's input text change; consumer: same repair worker, which would receive a phantom item |
| 3 | after the h1 line is deleted and the page reassembled, verify emits no `body_h1` item | same boundary; before: `site-1/page-02` carries the entry; after deleting the h1 lines and restamping evidence+manifest, the rerun's `repairs` is `[]`. Catches: a detector reading a stale source (brief body, manifest) instead of the committed page. | same command | seconds | `checkPage` input or repair-brief path change; consumer: emit's `repairs: []` verdict advancing the gate |

No new proof machinery: `bun test`, the fixture helpers and `runVerify` all exist at `AKROGON_BASE` (`bce7309d`); the run uses the repo's `akrogon run-check` wrapper. The brief names no whole-suite run, so no `merge_checks` addition; `test:satellite-content` remains the check covering this file.

## Risks

- **R1** — `findBodyH1s` also flags ATX-adjacent setext h1s and h1s inside lists/blockquotes (by design, shared with assembly and the renderer halt). A finalized body containing one produces a `body_h1` item; that is the intended unified behavior, not a false positive.
- **R2** — The scan is cheap per page but runs over every manifest page on every verify; `markdown-it` parse is already paid for `paragraphs`/`bodyLinks` scans. No new dependency: `markdown-it` is already in `package.json` and `body-h1.ts` imports nothing else.

## Open limitations

- Verify flags the h1 but the repair worker must still delete the line through `repair-paragraphs.md`; a repaired page that keeps an h1 resurfaces as a `body_h1` item on the next verify run — intended retry loop, not covered by a new mechanism here.
