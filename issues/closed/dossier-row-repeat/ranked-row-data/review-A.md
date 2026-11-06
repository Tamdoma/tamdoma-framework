# Review A: ranked-row-data

Base `2a503ab6f4` — reviewed head `1651ea3d00` (3 commits, 2 files, +363/−13).

## Verification evidence

- `check ranked-row-data-tests: 0` — 5/5 criterion tests green on reviewed head
  (`implementation/check-ranked-row-data-tests-1793892038317-3968719.log`)
- `akrogon verify` green receipt on `1651ea3d00`
- `Test-Change:` trailer present on `1651ea3d00` covering the touched test path
- Diff inspected in full against plan D1–D6 and brief criteria 1–6.

## Judgment

Mechanism matches design: structural `(olOrd, liOrd)` tagging (not text
matching — the elsewhere-sentence criterion holds), the trusted
`rankedListItems` finder, dossier `city.value` per provider, exclusion applied
to `sentences` only after `client_mentions`/`exempt_sentences` derive — the
bound-verdict invariant is preserved by construction and by test. Peer path
shares `siteCity`, so criterion 5 holds. All 7 negative forms flag.

## Findings

### Nits

- **N1 — dead type import.** `import { parse, type HTMLElement }` in
  `verify-network.ts:33` — `HTMLElement` never referenced (param is
  `{el: HTMLElement}` only inside `ranked-list.ts`'s own types). No runtime
  consequence, type-erased; cleanliness only. Deferred: one-line removal
  possible in any later touch; not worth a repair round.
- **N2 — `isDossierRow` belt-and-braces check.** `itemNorms.get(liOrd) !==
  undefined` guard before `forms.includes(...)` is dead — a `Map.get`
  returning `undefined` can never be in `forms` (non-empty strings only).
  Harmless dead condition; not worth a Fix.
- **N3 — `cross-site-copy-rule.md` stays silent on the exemption.** The
  subroutine doc still describes every repeated sentence as flagged. Design
  explicitly excludes the doc (exclusions list), so not a Fix; the doc is
  writer-facing contract text and telling writers that "Name (City)" is a
  data form arguably invites the right rows anyway. Evidence to promote: an
  operator or chart note asking the doc to teach the data-row forms.

## Verdict

**nits** — no Fix: every Fix-bar question (source/consequence/criterion) has
a green test answering it; the nits carry no consequence today.
