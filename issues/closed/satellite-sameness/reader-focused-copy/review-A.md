# Review A: reader-focused-copy

Base: `7ed70ac92334aa2478378b756869d587391290cf`
Reviewed head: `78d13146cf708319e7266f7895f186fdedca4307`

## Scope checked

Full diff `base..HEAD`: 8 files (+206/−7). Read `plan.md`, `design.md`, `brief.md`, `implementation/report.md`; re-read the six touched instruction files in full and the two touched test files; verified the live mapping `cross_site_copy_review → paragraphs` in `scripts/verify-network.ts:169` (repair-paragraphs is the correct owner) and confirmed no live `.md` carries the retired gap instruction outside the scanned set.

## Criterion-by-criterion

1. quickref.md `## Writing brief` carries both canonical bullets with the three allowances verbatim, drops the gap tail — confirmed against the diff and `reader-focused-copy.test.ts` tests 1-2 (green, head).
2. Lane reads `writer_brief_path`/`writer_brief_section` unchanged (blueprint `satellite-network-v2.md:42-43` supplies them); repair-paragraphs gains a reference sentence, not a restatement (matches design's restating-consumer rule — verify.md alone carries the bullets verbatim); verify.md step 2 contains both bullets verbatim. Scan covers every `.md` under both skills' instruction dirs plus the two SKILL.md/kit files.
3. `cross-site-copy-rule.md` `## Rule` holds the two finding bullets naming `cross_site_copy_review`; `## Exempt matches` holds the unique-reader-useful-heading exemption; `verify.md` step 2 carries all three verbatim plus the extended judgment sentence; the mechanical-floor heading exemption bullet is byte-identical on both files. `collectCopyEvidence` already emits `headings`/`heading_sequence` — no script change, matching the design exclusion.
4. `sent or stored` absent from `page-kind-thank_you.md`; Validation ban `The confirmation claims no delivery, receipt, or reading` and both required parts intact.
5. `how it researches`/`research_method` still required with added reader-facing framing.

## Proof and process checks

- Planned proof commands run under `akrogon run-check` and cited correctly; `akrogon verify` green on head.
- `Test-Change:` trailers present on the three test commits; each cites plan criterion/decision or real output. The three extractor corrections (`2a2540d86`) fix wrong expectations, not product; the cross-site-copy-rule scoping (`78d13146c`) matches plan D4's judge-vs-writer split and keeps every non-finding bullet under verbatim agreement.
- A red check during the pass (writer-guidance case) had a cause in the leaf diff and was repaired — no retry/known-red needed. No test-file commit lacks its trailer.

## Findings

### Nit

- N1. `.claude/skills/write-satellite-content/test/reader-focused-copy.test.ts` imports `join` from `node:path` and never uses it. No runtime consequence today (biome lint passes — `akrogon verify` green); cosmetic drift if imports are later tightened. Promotes to a Fix only if a lint rule change starts failing on unused imports.

### Docs

No agent or human doc outside the diff describes the changed behavior; quickref.md and the subroutine files are the documents. No AREA.md touched; reference-index pointers unchanged.

## Verdict

`nits`
