# U2 Report — delete the dead CollectedPage.sentences chain

Commit: 9adbac10119d597da9c59606acb7da207bd26d46

## Summary

Deleted the unused `CollectedPage.sentences` field and its whole feed chain from `verify-network.ts`: the `CollectedSentence` interface, the `sentences` field, the `isDossierRow` import, the `dataRows` computation plus its comment, the `sentences` computation and both return entries, the `geography` parameter of `collectPageCopy`, the `peerCity`/`peerGeography` lookup in `collectPeerCopy`, the now-unused `dossier` parameters of `collectPeerCopy` and `collectCopyEvidence`, and the trailing arguments at both call sites. The `olOrd`/`liOrd` keys dropped out of the `allSentences` mapping; `positionedPageSentences` stays the source. The `rankedDataRows` import and re-export, `exempt_sentences`, `client_mentions` and `pageMarks` are untouched; `siteCity`, `DossierGeography` and `inputs.dossier` keep their live callers. copy-evidence.json output is unchanged by construction since serialization never read `sentences`.

Diff: 1 file, 10 insertions, 31 deletions, `verify-network.ts` only.

## Fill-in lines

Changed files and reasons: `.claude/skills/write-satellite-content/scripts/verify-network.ts` — sole owner path; removed the dead `CollectedPage.sentences` chain per plan decision D4.

Tests run:
- `akrogon run-check --name u2-typecheck -- bun run skills:typecheck` — passed. `check u2-typecheck: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/bare-name-repeat/exempt-bare-names/implementation/check-u2-typecheck-1795628744926-616803.log`
- `akrogon run-check --name u2-dossier-rows -- bun test --test-name-pattern "dossier rows" ./.claude/skills/write-satellite-content/test/verify-network.test.ts` — 1 pass, 0 fail. `check u2-dossier-rows: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/bare-name-repeat/exempt-bare-names/implementation/check-u2-dossier-rows-1795628747805-617451.log`
- `akrogon run-check --name u2-verdict-bound -- bun test --test-name-pattern "verdict bound before the change" ./.claude/skills/write-satellite-content/test/verify-network.test.ts` — 1 pass, 0 fail. `check u2-verdict-bound: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/bare-name-repeat/exempt-bare-names/implementation/check-u2-verdict-bound-1795628749584-617637.log`

Known limitations: none known.

Unverified criteria: none.

## Excerpts

Typecheck:
```
$ tsc --noEmit -p tsconfig.skills.json
check u2-typecheck: 0
```

dossier rows test:
```
(pass) ranked row data exclusion > identical dossier rows on two sites produce no repeat finding; a bound verdict stays valid [92.15ms]
 1 pass
 199 filtered out
 0 fail
check u2-dossier-rows: 0
```

verdict bound test:
```
(pass) ranked row data exclusion > a verdict bound before the change accepts the same run without rebinding [97.52ms]
 1 pass
 199 filtered out
 0 fail
check u2-verdict-bound: 0
```

Step 6 grep (case-insensitive `sentences` in verify-network.ts) — only permitted identifiers and prose comments remain:
```
50:  pageSentences,
51:  aboutSentences,
53:  positionedPageSentences,
242:  disclaimer_sentences?: string[];
1286:export { aboutSentences, normalizeSentence, pageSentences, positionedPageSentences, rankedDataRows };
1300:  exempt_sentences: string[];
1332:// headings and section-root display titles. Disclaimer sentences are marked
1362:    return { ..., client_mentions: [], exempt_sentences: [] };
1373:    [...marks, ...headings].flatMap(pageSentences)...
1383:  const allSentences = positionedPageSentences(body)
1387:  const client_mentions = allSentences
1390:  const exempt_sentences = [...new Set(allSentences.filter((sentence) => sentence.exempt)...
1391:  return { ..., client_mentions, exempt_sentences };
1465:      exempt_sentences: page.exempt_sentences,
1477:// sentences, headings, meta descriptions, chrome, sitemap labels) against
1862:      type: 'object', required: ['slug', 'kind', 'headings', 'opening_paragraph', 'client_mentions', 'heading_sequence', 'exempt_sentences'],
1868:        exempt_sentences: { type: 'array', items: { type: 'string' } },
2001:    exempt_sentences: page.exempt_sentences,
```

No `CollectedSentence`, no `sentences` field on `CollectedPage`, no `isDossierRow` anywhere in the file. No test file was written or edited.
