# Repair 1: tighten dossier loader (evidence bijection, integer review count)

## 1. Goal

Enforce two locked shape invariants the loader currently accepts loosely. Refines plan D5; findings review-B F1 and review-A N1.

## 2. Numbered acceptance criteria

1. `loadProvidersDossier` throws `PROVIDERS_SCHEMA_INVALID` when a geography's `ranking.evidence` has more entries than providers (extra entry for a non-listed provider), not just on duplicates or missing coverage.
2. `loadProvidersDossier` throws `PROVIDERS_SCHEMA_INVALID` when any `google_review_count` value is a non-integer number; `google_rating` still accepts any number; null counts still load.
3. `test/review-page-contracts.test.ts` gains one regression test per criterion (temp dossier file, `loadProvidersDossier`, expected throw); the stale `'seeded.review.author.name'` entry in `TOKEN_VALUES` is removed.
4. `bun test ./.claude/skills/write-satellite-content/test/` passes; the five-pattern criterion-1 grep over both skills still returns nothing.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` (`validateDossierGeography`, `validateDossierProvider`, `assertNullableSourcedNumber`)
- `.claude/skills/write-satellite-content/test/review-page-contracts.test.ts` (imports, `TOKEN_VALUES`, bun:test pattern)
- This skill folder's `ponytail.md` (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).
- Open the reference index only on a gap in this list.

## 4. Change list and needed interfaces

- `scripts/content-weaver-contract.ts`: in `validateDossierGeography`, reject when `evidenceNames.length !== names.length` (message names the geography, e.g. `... extra evidence entry`); in `validateDossierProvider` (or a minimal extension of the nullable-number helper), require `Number.isInteger` for `google_review_count.value`. No signature changes to exported functions.
- `test/review-page-contracts.test.ts`: import `loadProvidersDossier` from `../scripts/content-weaver-contract`; build each bad dossier by parsing `test/fixtures/providers.json`, mutating one geography, writing to `mkdtempSync`, and asserting the throw with `/PROVIDERS_SCHEMA_INVALID/`; delete the stale token entry.
- No other files.

## 5. Do-not, reasons and exceptions

- Do not change any check matcher (`assertSourcedNumbers`, `assertKnownProperNouns`, `assertMethodologyNote`) or dispatch logic; reason: review-A N2 confirms the D7 algorithm as specified; exception: none.
- Do not add persona threading to dispatch; reason: recorded limitation, locked scope; exception: none.
- Do not reformat, refactor, or touch cosmetics (review-A N4); reason: minimal repair diff; exception: none.
- Do not change scope on surprise; return a mismatch with evidence instead; exception: a revised brief from B authorizing the change.
- Restated: loader strictness + two regression tests + one dead-token deletion only, and any scope surprise is a mismatch return, unless B revises this brief.

## 6. Ordered steps

1. Demonstrate red: show the current loader accepting an extra-evidence dossier and a `4.5` review count (one `bun -e` run, pasted) (criteria 1-2).
2. Tighten the loader (criteria 1-2).
3. Add the two regression tests; remove the stale token (criterion 3).
4. Run `bun test ./.claude/skills/write-satellite-content/test/` from the worktree root and the criterion-1 grep; paste both (criterion 4).
5. Run section 7 command.

Advisory size: about 2 files and under 12 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

From the worktree root only:

```bash
export AKROGON_BASE=92c08936e48657d5876b21bd13b4aef49ac3ebe9; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted red/green runs, pasted suite + grep + section-7 output. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
