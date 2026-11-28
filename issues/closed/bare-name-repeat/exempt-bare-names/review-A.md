# Review A: exempt-bare-names

Base: `519043f1863206b7394cc5b75d605ae209997883`. Reviewed head: `6059077bf4c744e9d49f255063b7ac8d8e37fefe` (4 commits: test, fix, refactor, docs).

## Verification evidence

- `akrogon verify` leaf receipt in `issues/verify-runs.jsonl` run `e5548f83`: sha `6059077bf4` matches the reviewed head, setup 0, cheap exit 0 (`check-cheap-1795628903837-647192.log`).
- `check proof-satellite-content: 0 implementation/check-proof-satellite-content-1795628871309-637941.log` — 945 pass, 0 fail, 42 files including `verify-network.test.ts`, `network-text.test.ts`, `cross-site-copy-rule.test.ts`; read back, whole log ends with the runner's own summary.
- T1 red-before confirmed in `check-c1-bare-names-red-1795628503332-533362.log` (`(fail)` with the four cross-site repeat items), T1 green-after in `check-u1-bare-names-1795628700272-604605.log`; T2 deliberate-break red in `check-c2-substring-break-red2-1795628525955-544002.log` (repairs.length 0 under the substring exemption), green in `check-u1-substring-guard-1795628703248-606941.log`.
- `check-u2-typecheck` log read back: the tsc command echo only, exit 0 — a clean compile, no error lines.
- No AREA.md files in the diff, so no path-listing check applies.
- No paid or live operations anywhere in the leaf; nothing unexplained in the record.

## Judgment against plan, brief, design

- D1/D2 implemented exactly: `bareNameNorms` covers the client name plus every provider of every geography, normalized both sides; the cell guard stayed on `exemptNorms`/`isDossierRow` only. Whole-equality, never substring.
- D3 confirmed against live code independently: `repeatGroups` filters `!entry.exempt` before any pairing, so the exemption covers both sides of every pair; plan-owned entries never carry (`isCarrier` requires owner writer), so no pairing change was needed.
- D4 deletion complete: grep of `verify-network.ts` shows no `CollectedSentence`, no `sentences` field, no `isDossierRow`/`dataRows`/`peerGeography` — only `exempt_sentences`/`disclaimer_sentences` and prose comments remain. `rankedDataRows` import and re-export both present (lines 54, 1286), satisfying the design correction. `positionedPageSentences` still feeds `allSentences`, so `client_mentions` and copy-evidence serialization keep byte-identical inputs; serialization never read `sentences` (verified at the serialization map and `judgedEntryOf`), so criterion 4's "output unchanged" holds by construction and the copy-cycle tests pass.
- Exclusions honored: `#561` `dossierRowForms` (name+city, based-in) untouched and ranked-row-only; no splitter change; no migration. The bare-name form now being redundant inside ranked rows is the design's stated intent, not drift.
- Criterion 5 read personally: the bullet `- A text unit (table cell, sentence or bullet lead-in) that is only a recorded business name — the client name or a dossier provider name — is never a repeat on any page kind.` sits inside `## Exempt matches`; the writer-context propagation tests pass with it.
- Tests judged against the bar: T1/T2 are deterministic at the real boundary (the real verify entry over hand-written fixtures, no mocks of the unit under test); fail-before/pass-after both recorded; the only changed test file carries the `Test-Change` trailer on the planning-era commit and no product commit touched it after.
- Doc sweep: changed behavior is the collector exemption; the one doc governing it is `cross-site-copy-rule.md`, updated in the same diff. `verify.md`, `quickref.md`, `SKILL.md` lines 52/109 and `rendered-review-prep.md` name no exemption content and stay correct. No documented behavior claim contradicts the diff.

## Considered and rejected as findings

- Bare provider names in chrome strings or meta descriptions repeated across sites still flag. Out of the brief's scope, which names text units (cell, sentence, bullet lead-in) only; chrome carries intentional reuse of business identity and a strict reading of the locked scope governs. No consequence today beyond the locked design, so not even a Nit: the exclusion is the brief's own.
- `pushEntry`-collected fields (photo alt, home-display, sitemap labels) are not exempted by `bareNameNorms`. Same scope reasoning — the design's owned surface is the unit loop in `collectSite`, and the design correction confirms the shape.
- The redundant `.filter((norm) => norm !== '')` on a set whose members are all non-empty at the point of use: mirrors the neighboring `exemptNorms` construction style; trivial consistency choice, no defect.

## Verdict

`ready` — no Fixes, no Nits.
