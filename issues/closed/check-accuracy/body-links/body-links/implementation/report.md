# Implementation report: body-links

Mode: serial-solo (plan wave 1 has one unit). Base `bfa6c4fbb5`, head `ae64abcab`.

## Changed files

- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`
  (d7551c348→9c2a10b21, ae64abcab): one `MarkdownIt({html:true, linkify:false})`
  with `autolink` disabled backs both page-link readers. Inline `link`/`image`
  rules are wrapped to record accepted spans against `state.src` (inline
  tokens carry no `map`), attributed to their `inline` token by string
  identity. `pageLinkSpans` walks `inline` and `html_block` tokens, keeps the
  footer pattern on token content, and maps content offsets to body offsets
  per content line. `bodyLinks` and `scanPageLinks` consume it unchanged in
  contract; anchors read rendered (`[a *b*](u)` → `a b`). `String(attrGet())`
  coerces the bundled v15 type (`string | number | null`).
- Test files (test-first, pre-product):
  `assemble-page.test.ts` T1/T2 (83e1ffe2d→d7863ebc5),
  `content-weaver-contract.test.ts` T3 (same commit),
  trailer-only citation commit (1ea42ef45→77dc15c4f),
  test expectation correction (fca7e92c8→e2a59f762).

## Deltas from the regex reader (noted in plan D6, kept for review)

- `[x](u)` inside code spans, fenced code or non-footer raw HTML is no longer
  a link; its URL now fails `RAW_URL_IN_TEXT` rather than being silently
  stripped. Stricter, and writer bodies never carry these shapes.
- Reference links `[a][b]` / `[a]` now resolve as links (parser semantics).
- `assertClaimBindings` anchors read rendered text; plain anchors unchanged.

## Commands and results

| Command | Commit | Result | Log |
|---------|--------|--------|-----|
| `bun test --isolate ./.claude/skills/write-satellite-content/test/assemble-page.test.ts ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` | ae64abcab | 92 pass, 0 fail | `check-body-links-criteria-files-1792270131714-168686.log` |
| `bun test --isolate ./.claude/skills/write-satellite-content/test/` | ae64abcab | 279 pass, 0 fail | `check-body-links-suite-1792270150179-181234.log` |
| `bunx tsc --noEmit --strict ... content-weaver-contract.ts` | ae64abcab | clean | inline output |
| `akrogon verify` (`checks.cheap`) | ae64abcab | `verify cheap: 0`, `verify leaf ae64abcab: green` | `check-cheap-1792270204297-266603.log` |

All commands seconds; no slow runs.

## Done-criterion → proof

1. Parenthesized dilutor assembles; URL survives finalization + verify → T1
   "a parenthesized dilutor URL assembles and survives verify-bound checks":
   `ASSEMBLY_OK`, page body contains the full Wikipedia URL, and the two
   verify-network reruns (`assertClaimBindings`, `validateAnchorJudgments`)
   pass on the written page. Green on ae64abcab (was red pre-fix with the
   #289 signature `dilutor_link_missing` on the truncated URL,
   `check-body-links-t1-assembly-paren-1792269928003-4191573.log`).
2. Removed/replaced link fails `dilutor_link_missing` → T2 green (was already
   green pre-fix; the finding names the planned URL,
   `check-body-links-t2-missing-1792269931514-4194245.log`).
3. Images not links; footer order kept → T3 first test green (was red
   pre-fix, `check-body-links-t3-bodylinks-paren-1792269929909-4192681.log`).
4. Recorded body yields same links in same order → golden lists over all four
   recorded pages + `ASSEMBLY_OK home` replay green
   (`check-body-links-t4-recorded-...`, `check-body-links-t4-replay-...`),
   unchanged before and after the fix as required.

## Limitations

- `scanPageLinks` moved to the parser alongside `bodyLinks` (plan note):
  required by criterion 1, same file, flagged for review.
- `stripMarkdownLinks`/`stripLinks` keep the old regex per plan D7; a `)`
  residue after a paren URL cannot start a capitalized run.
- No doc files affected: SKILL.md documents links as Markdown already.

## 2026-10-17 check.fix — F1 repair

B's review handed one item to A: criterion 1 lacked proof through
finalization and network verification (review-B.md, F1). Plan note added by
B records the required step.

Repair `c5170f53f` adds two cases to `verify-network.test.ts` on the
existing network fixture and AC7.4 runner chain (`makeRepo`, `runScript`
assemble/finalize dispatch, `runVerify`, `readRepairs`):

1. Labelled synthetic case "a parenthesized dilutor URL survives assembly,
   finalize and verify end to end": a brief assigning
   `https://en.wikipedia.org/wiki/Eastside_(King_County,_Washington)` runs
   real `assemble` -> `finalize` -> `verify`; asserts the finalized
   `weave-manifest.json` dilutor entry carries the full target and the
   emitted anchor `the Eastside guide`, `placed_dilutor_urls` holds the
   full URL, and verifier repairs are `[]`.
2. Recorded case "the recorded writer bodies assemble, finalize and verify
   clean on the real inputs": the recording's brief/body/evidence files are
   copied unmodified for all four pages; matching link-plan/dilutors/
   providers/sitemap/chrome/persona are written around them; all four
   assemble, finalize emits dilutor manifest entries with the recorded
   anchors and full targets, and verifier repairs are `[]`.

Deliberate-break proof: dropping the dilutor manifest loop in
`finalize-network.ts` (`for (const dilutor of [] as typeof dilutorList)`)
turned both new cases red on the manifest assertion; reverting restored
green. The break was never committed.

### Commands and results (check.fix)

| Command | Commit | Result | Log |
|---------|--------|--------|-----|
| `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t "parenthesized\|recorded writer"` | c5170f53f | 2 pass | `check-body-links-f1-network-cases-1792270950310-815320.log` |
| `bun test --isolate ./.claude/skills/write-satellite-content/test/` | c5170f53f | 281 pass, 0 fail | `check-body-links-suite-rerun2-1792270958864-816399.log` |
| `akrogon verify` (`checks.cheap`) | c5170f53f | `verify cheap: 0`, `verify leaf c5170f53f: green` | `check-cheap-1792270993217-824512.log` |

One mistyped earlier run (`bun test --isolate .claude/.../test/` without
the `./` prefix) exited 1 as a filter miss, logged as
`check-body-links-suite-rerun-1792270950414-815426.log`; the corrected
command above is the kept proof. No product code changed in this pass.

Prior base `bfa6c4fbb5`, reviewed head `ae64abcab`; refresh was a no-op
(branch already on current main), new head `c5170f53f`.
