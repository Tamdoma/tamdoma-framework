# Brief 5: assemble-page script

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/content-batch`. Run all commands from the worktree root.

## 1. Goal

Ship `scripts/assemble-page.ts <brief_path> <body_path>` turning a session-written body into the final page with links, front matter, evidence, and diagnostics (plan D4, D5; AC3, AC4 plus assembly slices of AC14, AC15).

## 2. Numbered acceptance criteria

- AC5.1 A body with a banned token, an off-allowlist proper noun, or a missing anchor judgment exits 1 with `ASSEMBLY_FINDING <code> <slug> paragraph-<N> <detail>` lines naming page and paragraph, and writes nothing.
- AC5.2 A clean body exits 0 printing `ASSEMBLY_OK <slug> <body_sha256>`, writing the page (injected client and dilutor links, contract front matter), and final evidence (adds `generation.body_sha256`, preserves `anchor_judgments_body_sha256` byte for byte). Output validates against the page and manifest contract schemas.
- AC5.3 Prose is never rewritten: test asserts every non-link body line is byte-identical between input body and final page body.
- AC5.4 Three rejection tests: edited judged body with old evidence, recomputed `generation.body_sha256` with stale judgment hash, changed link target. All refuse with a `links` diagnostic for the whole page.
- AC5.5 `SOURCE_CHANGED` guard: bound hash set and on-disk page hash differs before the first write refuses with no write; new pages (null bound hash, no file) skip the check.
- AC5.6 Swap-repair assembly refuses unless the body holds no `replace_url` link, the `dilutor_url` link count equals the pre-repair `replace_url` count, and every body link has an anchor judgment. Concurrent assembly of two pages leaves `link-plan.json` and `dilutors.json` byte-identical.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Leaf `plan.md` D4 and D5, leaf `design.md` "One path for every writer", "Anchor judgments", "Update cycle units" (assembly rules)
- `scripts/content-weaver-contract.ts` (`injectClientLink`, `injectDilutors`, `runReviewPageChecks`, `assertMethodologyNote`, `pageBodySha256`, `validateAnchorJudgments`)
- `data/page-brief.schema.json`, `data/page-evidence.schema.json`, `data/page-frontmatter.schema.json`
- Pattern to copy: `injectClientLink` plus `injectDilutors` reuse (call them, never reimplement link placement).

## 4. Change list and needed interfaces

- `scripts/assemble-page.ts` (new): load brief plus body; `SOURCE_CHANGED` guard; banned-token scan with paragraph numbers; proper-noun check against brief allowlist; evidence-draft validation (`meta_description`, judgments); link injection via contract functions; front-matter write (`title` from brief, `meta_description` from draft); page plus evidence write via temp plus rename; contract validation before reporting OK. Swap-repair mode triggers when the brief carries `dilutor_swap_pending` repair context.
- `test/assemble-page.test.ts` (new, `bun:test`): hermetic tmp fixtures; AC5.1-AC5.6.
- Confirm the exact contract-helper signatures in the worktree on arrival; on conflict return a mismatch.

## 5. Do-not, reasons and exceptions

- Do not generate, reroll, or patch prose; the session owns every word. Exception: none.
- Do not write `link-plan.json` or `dilutors.json`; only finalize touches shared plan files. Exception: none.
- Do not compute `anchor_judgments_body_sha256`; copy it from the evidence draft unchanged. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Reasons restated: session prose ownership, single plan writer, and judgment-hash provenance stay intact unless B revises this brief.

## 6. Ordered steps

1. Write `test/assemble-page.test.ts` for AC5.1-AC5.6; run red.
2. Write `assemble-page.ts` in order: loading plus `SOURCE_CHANGED`, scans plus draft validation, injection plus front matter, writes plus contract check; run green per group.
3. Run existing skill tests plus the section 7 command.

Advisory size: about 2 files and under 16 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

```bash
export AKROGON_BASE=a96cd9eaf48495ec5b1bf7285256752d650adfed
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when AC5.1-AC5.6 hold with pasted red/green output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
