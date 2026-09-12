# 2026-09-12 derived-list duplication in docs

## Case

`write-content/kit/contracts.md:233` was updated to describe the slug-scoped conventional-title exemption and, alongside naming `arch-create-ia/SKILL.md` as the source, inlined the current derived set "(home, about, pricing, 404, privacy, terms, contact)". The code derives the set by parsing the classification table at runtime, so the doc's parenthetical is a second copy that can silently drift when the table changes.

## Evidence

Review A nit N1 on humanizer-exemptions: `render-ready-core.ts` `standardPageSlugs()` parses the table per call; the contracts.md enumeration is correct today but is not checked by any test.

## Learning

When code derives a set from a source document, a sibling doc that cites the source should not also enumerate the current result — the enumeration is a drift surface no check guards. Name the source and the rule; leave the list out, or mark it illustrative.
