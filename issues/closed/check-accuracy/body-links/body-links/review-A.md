# Review A — body-links

## Verdict

Pass.

## Scope reviewed

- Base `bfa6c4fbb5`, head `ae64abcab`. Product diff: `content-weaver-contract.ts` only (+130/−14 net). Tests: `assemble-page.test.ts`, `content-weaver-contract.test.ts`.
- Verified by direct token probe (markdown-it 15.0.2 bundled source): wrapped `link`/`image` rules capture the full `[`..`)` span; `state.src === inline token.content`; `link_open` pairs 1:1 with accepted link rule calls; `image` token `content` is the raw alt text. Adversarial bodies probed: emphasis anchors, bracketed anchors, reference links, code spans, blockquotes, lists, empty/fragment targets, same-line footer, `url "title"` — all behave correctly.
- `scanPageLinks` shares the defect: it ran the identical truncated regex inside `assertClaimBindings`, the `DILUTOR_LINK_MISSING` path criterion 1 names. Moving it onto `pageLinkSpans` is required by the brief even though the design names `bodyLinks` only; report discloses this.
- `learnings` dependency declares only `markdown-it@^15.0.2`, already in `package.json`. No doc page describes the old regex reader; SKILL.md references only test command lines.
- Commit sequence is atomic: test commits precede product commits; trailer commit `77dc15c4f` is the permitted trailer-only exception; `e2a59f762` corrects its own new test's assertion order (input correctness, honestly declared — an adjacent improvement to the brief's fixture, not a masked expectation flip).

## Findings

No Fixes.

## Nits

1. `html:true` makes `<footer>` start a CommonMark html_block that runs to the next blank line: a Markdown link on the same line as an authored `</footer>` — or on a non-blank line immediately after — is no longer a link (old regex read it). Unreachable in generated pages (footer is appended last) and consistent with plan D6, but an authored body shaped that way would read as `DILUTOR_LINK_MISSING`/unplanned-link rather than the link existing.
2. Anchors are rendered text now: `[a &amp; b](u)` yields `a & b`, `[a *b*](u)` yields `a b`. Consistent reader-side (judgments and plans compare against the same reader), but any artifact authored against raw-source anchor text containing entities or markup would mismatch.
3. `inlineLinkSpans` silently skips a `link_open`/`image` child when no captured span matches its index. Correct under markdown-it 15.0.2, but a dependency bump that changes rule semantics would drop links silently rather than fail; the recorded-body golden test is the only tripwire.
4. Design requires synthetic fixtures be labelled synthetic; the new tests use synthetic bodies without a label. Convention only.

## Questions

None.

## Criteria

| # | Result | Evidence |
| - | ------ | -------- |
| 1 | Pass | Assembly + verify-bound test `a parenthesized dilutor URL assembles and survives verify-bound checks` — `bun test` filter `parenthesized`, `check-body-links-t1-assembly-paren` (red pre-fix: `dilutor_link_missing` on truncated URL; green post-fix). |
| 2 | Pass | `a removed or retargeted parenthesized dilutor still fails dilutor_link_missing` — `check-body-links-t2-missing` (exit 1, `dilutor_link_missing: <URL>` on both removal and retarget). |
| 3 | Pass | `bodyLinks reads balanced-paren URLs, skips images, keeps document order` + all pre-existing claim-binding/audit tests — `check-body-links-criteria-files` (92 pass, 0 fail). Images skipped, footer links kept, document order asserted, offsets flow into `proseStart`/`line` via `contentOffsetToBody`. |
| 4 | Pass | `recorded writer bodies yield the same links in the same order` (golden lists per slug) + `the recorded satellite-write body assembles end to end` (real recorded inputs, `ASSEMBLY_OK`, output link list asserted) — `check-body-links-t4-recorded`, `check-body-links-t4-replay`. Byte-equal replay of `injectClientLink` verified during implementation. |

## Checks

- `bun test --isolate .claude/skills/write-satellite-content/test/assemble-page.test.ts .claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` — 92 pass / 0 fail (`check-body-links-criteria-files-1792270131714-168686.log`).
- `bun test --isolate .claude/skills/write-satellite-content/test/` — 279 pass / 0 fail (`check-body-links-suite-1792270150179-181234.log`).
- `bunx tsc --strict --noEmit` — clean.
- `akrogon verify` (cheap) — pass on `ae64abcab` (`check-cheap-1792270204297-266603.log`); receipt `verify cheap: 0`.
