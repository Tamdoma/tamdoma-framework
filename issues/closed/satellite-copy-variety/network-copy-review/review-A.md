# Review A — network-copy-review (initial)

Base `142f61e9e`, reviewed head `82124dd3a`.

## Verified

- `akrogon verify` on 82124dd3a: `verify leaf 82124dd3a: green` (blocking
  checks receipt, log `implementation/check-cheap-1793037997679-514171.log`).
- Targeted: `verify-network.test.ts` 64/0, `cross-site-copy-rule.test.ts`
  4/0, `content-batch-negative.test.ts` 5/0,
  `readable-outbound-links-e2e.test.ts` 10/0, `chrome-copy-e2e.test.ts`
  1/0 — logs `implementation/check-fix-*`.
- Peer-only collisions emit no repair (emit iterates affected `sites`
  only); nothing written under peer dirs.
- Verdict routing, repair limit, exemptions and rule agreement match the
  committed tests and plan D1–D9.

## Fixes

### F1 — Verdict binds extracted fields, not the compared body

Realistic source: the writer's own paragraphs-repair loop. A repair
session rewrites a colliding mid-body sentence (exactly what
`cross_site_sentence_repeat` and `cross_site_copy_review` repairs target)
and republishes the page.

Consequence today: `evidence_sha256` is `sha256(JSON.stringify(serialized))`
over per-page `headings`, `opening_paragraph`, `client_mentions`,
`heading_sequence`, `exempt_sentences` — the body itself is absent. A
mid-body rewrite that leaves those extracts identical produces the same
hash, so the bound verdict stays valid and the next run accepts on a
verdict judged over the old text. With a `findings` verdict left in place
the same loop instead re-routes the finding and halts
`VERIFY_COPY_REPAIR_LIMIT` on a body change the verdict never saw.

Criterion: brief done-criterion 4 — "a page body change makes the verdict
stale again" — unconditional over body changes; design.md:25 locks
"verdict binding by body hash". The committed test only exercises a
rewrite that happens to change `opening_paragraph`, so the gap is
uncovered.

Repair: put the body itself under the hash — either a per-page
`body_sha256` field in the serialized surface, or the authored sentence
list (`sentences`) so the judge sees mid-body text too. Either lands in
`collectCopyEvidence`'s `serialized` map.

## Nits

- N1. Judgment surface is extracts only (no authored sentences), so
  mid-body near-verbatim/token-synonym repeats are unjudgeable. Deferred
  with criterion 2's judgment leg to the operator live run; promotion
  evidence is a live session missing a mid-body synonym pair, or repair
  to F1 adopting the `sentences` variant.
- N2. `checkCopyRepairLimit` halts when a copy-flagged page's body is
  unreadable rather than skipping; unreachable today since copy items
  require collected sentences. Promotion evidence: a real run reaching a
  copy item with a null body.

## Docs check

Changed docs (verify.md, quickref, repair-paragraphs, SKILL.md,
cross-site-copy-rule.md): every named path exists
(`subroutines/shared/cross-site-copy-rule.md` resolves, rule file named
in verify.md exists). `disclaimer_sentences` was dropped from the
exemption list to match the implementation (plan note N1) — consistent.
No AREA.md in the diff. No documented behavior left stale elsewhere.

## Verdict

`fix` — F1.
