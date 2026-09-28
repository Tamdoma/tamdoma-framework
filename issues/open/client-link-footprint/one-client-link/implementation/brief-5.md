# Brief 5: content verify + writer docs

## 1. Goal

Land plan D6-verify (invention removal in verify-network), D8 (rank marker +
refusal rule), D10-authored (pre-build authored-link checks), and every writer
doc the plan names. Prerequisites: brief-1 and brief-3 landed (0.2.0 shape,
contract/assemble/finalize real).

## 2. Numbered acceptance criteria

- AC1: `verify-network.ts` no longer invents footer links (the three literals
  at old `:443`, `:576`, `:593` gone); review checks take written body +
  geography; dilutor-choice builders omit `client_link`.
- AC2: pre-build authored checks per placement, matching I5 (host equals client
  host or a subdomain, repeats included, citations counted): home = exactly
  one client-domain link in the homepage body, none on other pages; rank =
  exactly one on the planned top-N page, none elsewhere; footer = none anywhere
  authored. Failures are `links` findings naming site + page.
- AC3: a rank page with no client-domain link — including one with a recorded
  `no_natural_host` refusal — is a verify failure, never an explained refusal.
- AC4: negatives, each a named finding: extra client link in body copy,
  client-domain citation, home site with no link, second link on another rank
  item.
- AC5: writer docs updated, one claim sweep per file (grep every client-link
  sentence in each touched doc, not just the first): SKILL.md, kit/quickref.md,
  finalize/link-plan-injection.md, phases/per-site.md, all page-kind-*.md
  (topn_list: `body_link_host` → `ranked-list`, marker as first numbered entry
  in place of the client name), repair-links.md, repair-paragraphs.md,
  repair-review.md, validation/post-weave.md (steps 3–4 for optional links),
  validation/anchor-text-probe.md (optional + phrased links).
- AC6: `write-satellite-batch/SKILL.md` literal assembly command handles a
  missing brief `client_link` (no injection, no crash) and applies the evidence
  draft's `client_anchor_text` override for partial links; verified by running
  the literal command verbatim from the doc on a linked and an unlinked page.
- AC7: `verify-network.test.ts` green.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/verify-network.ts`
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-topn_list.md`
- `.claude/skills/write-satellite-content/subroutines/validation/post-weave.md`
- `.claude/skills/write-satellite-content/subroutines/validation/anchor-text-probe.md`
- `.claude/skills/write-satellite-content/test/verify-network.test.ts`
  (pattern to copy for verify tests)
- `.claude/skills/write-satellite-batch/SKILL.md` (the literal command)
- This skill folder's `ponytail.md`
- Open the index only for a gap in this list.

## 4. Change list and needed interfaces

Owned paths:

- Under `write-satellite-content/`: `scripts/verify-network.ts`,
  `test/verify-network.test.ts` (+ fixtures it needs), `SKILL.md`,
  `kit/quickref.md`, and the subroutines listed in AC5.
- `write-satellite-batch/SKILL.md` (literal command only).

Consumed from brief-3: optional `LinkPlanPage.client_link`,
`effectiveClientAnchor(link, draftText?)`, evidence `client_anchor_text`,
manifest entries that omit refused/absent client links. Read the landed code;
do not re-derive from this paragraph if it disagrees (mismatch instead).

Chunks that must land first: brief-1, brief-3. Consumed by: brief-8 (e2e).

## 5. Do-not, reasons and exceptions

- Do not edit contract/assemble/finalize/prepare-briefs or their tests:
  brief-3 owns them. Exception: a revised brief from B.
- Do not touch `write-network-link-plan/*`: legacy exclusion. Exception: none.
- Do not leave a second stale claim in any touched doc: grep every
  client-link sentence per file. Exception: none.
- Negative tests that guard removed literals must build the literals without
  the literal (string concat), so the plan's closing grep stays clean.
  Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope
  or an interface; the exception is a revised brief from B authorizing that
  change.
- Restated: code owned elsewhere, legacy untouched, full-claim doc sweeps,
  self-match-proof negatives — mismatch, not improvisation, when reality
  disagrees.

## 6. Ordered steps

1. `verify-network.ts` (AC1–AC3): tests first (placement matrix + rank-refusal
   failure), then deletions + checks.
2. Negatives (AC4) in `verify-network.test.ts`.
3. Docs (AC5): one file at a time with its grep sweep.
4. Batch command (AC6): update, then run verbatim twice (linked + unlinked).
5. Section 7 command + targeted verify tests.

Advisory size: about 25 files (mostly small doc edits), under 50 turns.

## 7. Commands

Run `bun install` once in the worktree first. Then only:

```bash
AKROGON_BASE=c52e78ff52af8cadbfbdb4ccf6bb232e6bf4a27f bun run hooks:parity && AKROGON_BASE=c52e78ff52af8cadbfbdb4ccf6bb232e6bf4a27f bun run contracts:verify
```

plus targeted `bun test ./…` paths for the verify tests. Never the full suite.

## 8. Done-when, evidence and report

Done when AC1–AC7 hold with pasted command results, including the verbatim
batch-command runs. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
