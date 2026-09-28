# Brief-1: prose variance core (Unit 1)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/prose-variance-u1` (detached at lane HEAD). Edit only inside that worktree.

## 1. Goal

Rewire the variance half of `checkLlmTic` to prose-block segments. Binds plan D1, D2, D3, D4, D5, D8: thresholds unchanged, bans path untouched, leaf-block selector, terminated-sentences-only split, same halt guard and message, no new dependency.

## 2. Numbered acceptance criteria

- U1.1: `proseBlockTexts(html)` returns trimmed non-empty texts of leaf matches for `p, li, h1, h2, h3, h4, h5, h6, td, th, blockquote, figcaption, dt, dd, button, nav a, header a, footer a`. A `blockquote > p` nest counts once (inner `p` only). `nav`/`footer` anchors are included; a body anchor outside any listed block is excluded.
- U1.2: `sentenceLengthsFromBlocks(blocks)` matches `/[^.!?]+[.!?]/g` per block, counts words per match with `/[a-z0-9]+/g` on lowercased text, drops zero lengths. Unterminated tails never count.
- U1.3: `checkLlmTic` computes variance from U1.1+U1.2 over every HTML file, keeps the existing `stripHtml` whole-text path for bans, and keeps the guard `lengths.length > 1` plus halt `LLM_TIC_DETECTED` / `sentence_length_variance:${variance}`.
- U1.4: fail-first proof. A temp script shows on one sample page (2-sentence prose plus nav plus 20-link footer): the old inline `stripHtml(...).split(/[.!?]+/)` expression yields merged or unterminated lengths (red), while the new helpers yield exactly the 2 prose lengths (green). Uniform prose yields equal lengths (CV 0).

## 3. Read-first list

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` lines 680-740 (`allHtml`, `stripHtml`), 781 (`parse` use), 844-860 (`checkLlmTic`), 1234-1242 (`coefficientOfVariation`)
- `.claude/skills/test-audit-satellite-network/scripts/check-llm-tic.ts` (wrapper, do not change)
- `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts` `directText` plus `el.querySelector` / `el.text` as the parser pattern to copy
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the grounding index only for a gap in this list.

## 4. Change list and needed interfaces

- Owns: `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` only.
- Must land first: none. This unit is the prerequisite for Unit 2 (fixtures).
- Shared test resource: none. Proof is a temp script you delete before commit.
- Add and export:
  - `const PROSE_BLOCK_SELECTOR: string` (the D3 selector)
  - `function proseBlockTexts(html: string): string[]` (parse, `querySelectorAll`, drop matches where `el.querySelector(PROSE_BLOCK_SELECTOR) !== null`, map `el.text`, trim, drop empties)
  - `function sentenceLengthsFromBlocks(blocks: string[]): number[]` (D4 split and word count)
- Reuse `htmlFiles`, `siteDist`, `coefficientOfVariation`, `stripHtml` as they are.

## 5. Do-not, reasons and exceptions

- Do not touch `sentence_length_variance_min/max` values, the bans JSON load, or the banned-word counting: C2 forbids threshold drift and D2 freezes the bans path. Exception: none.
- Do not touch fixtures, tests, docs, or any other file: Units 2 and 3 own them; one-unit commits keep picks clean. Exception: a revised brief from B.
- Do not change halt codes, messages, or the `node-html-parser` version guard: D5/D8 freeze the contract. Exception: none.
- Do not add a dependency or abstraction: the parser is already installed (ponytail rung 5). Exception: none.
- Do not leave the temp proof script in the tree: N4 requires deletion before commit. Exception: none.
- Return a mismatch with evidence to B instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Reasons restated: threshold/bans freeze (C2/D2), one-unit ownership, contract freeze (D5/D8), no new deps, no temp files left behind.

## 6. Ordered steps

1. Write temp proof script first (U1.4): sample HTML with 2-sentence prose, a nav, and a 20-link footer; print old-expression lengths (red) beside new-helper lengths after implementation (green). (Advisory size: 1 file, under 8 turns.)
2. Implement `PROSE_BLOCK_SELECTOR`, `proseBlockTexts`, `sentenceLengthsFromBlocks` in `audit-core.ts` (U1.1, U1.2).
3. Rewire only the variance lines of `checkLlmTic` to the helpers (U1.3).
4. Run the temp script: old lengths show the merge bug, new lengths are exactly the 2 prose counts; uniform prose gives equal lengths (U1.4).
5. Run the section 7 command (test_changed).
6. Delete the temp script, then `git add` only `audit-core.ts` and commit with message `prose-variance u1: prose-block sentence lengths`.
7. Do not run `bun run test:audit-satellite-network` as a gate: existing merge-dependent fixtures stay red until Unit 2 lands.

## 7. Commands

Run with the lane base (B's supplied value, already resolved):

```bash
export AKROGON_BASE=172cdc14cff486b9c2025d1d3c31dfb508b5d625
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Run `bun install` in the worktree first if `node_modules` is absent. B runs the full audit suite separately.

## 8. Done-when, evidence and report

Done when U1.1-U1.4 hold, the section 7 command exits 0, the temp script is deleted, and one commit holds only `audit-core.ts`. Paste the temp-script output and the command result in the return. Keep limitations and unverified criteria explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
