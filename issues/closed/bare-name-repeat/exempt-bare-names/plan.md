# Plan: exempt-bare-names

Leaf worktree: `/home/ivan/.akrogon/worktrees/framework/exempt-bare-names`. No live or paid calls; all proofs are deterministic bun tests on hand-written fixtures. This leaf is not a slow run; no restart boundaries apply.

## Read-first paths

- `.claude/skills/_shared/libraries/network-text/index.ts` — the one collector; `collectSite` sets `exempt` per unit; `repeatGroups` drops exempt entries before grouping.
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — `networkTextFindings` turns repeat groups into `cross_site_sentence_repeat` items; `collectPageCopy`/`collectPeerCopy`/`collectCopyEvidence` carry the dead `sentences` chain.
- `.claude/skills/write-satellite-content/subroutines/shared/cross-site-copy-rule.md` — single source of the rule; § Exempt matches gains one line.
- `.claude/skills/write-satellite-content/test/verify-network.test.ts` — criterion-proof home (its own header comment says so); harness: `writeProviders`, `writeConfig`, `writeLedger`, `writePage`, `writeWeaveManifest`, `writeGateHandoff`, `runVerify`, `readRepairs`.
- `.claude/skills/_shared/libraries/network-text/network-text.test.ts` — collector unit tests, inside `test:satellite-content`.
- `.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts` — propagates every § Exempt matches bullet into the writer context and forbids restatement in `subroutines/phases/verify.md`; a new bullet must satisfy both.
- `docs/reference-index.md` + `.claude/skills/write-satellite-content/SKILL.md` (line 52, 109) — doc surface; SKILL.md lines describe the rule file generically, no wording change needed.
- `learnings/LESSONS.md` — read; no lesson covers this mechanism (2026-10-26 shared-detector normalization is about caller preparation, not this exemption).

## Decisions

- D1: In `collectSite`, compute `bareNameNorms` once as a `Set` of `normalizeSentence` over `dossier.client.name` and every `dossier.geographies[].providers[].name` (all geographies, not only the site's), dropping empty norms. Design states exactly this input set; dossier names are trimmed in real use, and an empty normalized form must not exempt the empty-text case (already unreachable since empty norms skip collection).
- D2: The exempt flag for collected text units becomes `bareNameNorms.has(norm) || (unit.kind !== 'cell' && (exemptNorms.has(norm) || isDossierRow(...)))`. The `unit.kind !== 'cell'` guard stays exactly where it is (design correction 2026-11-25), so headings/titles/bindings in cells keep today's treatment and only bare dossier names newly exempt cells.
- D3: The exemption applies before grouping, so it covers both sides of any pair. Verified against live code: `repeatGroups` filters `!entry.exempt` from `joined` before pairing, and `hasPair`/`pairQualifies` only ever see non-exempt entries. **Open for the plan — confirmed: yes, the exemption applies on both sides of a pair by construction; no pairing change needed.** A plan-owned entry (sitemap `providers`, `client_link.anchor_text`) repeated across sites never forms a carrier group either, since `isCarrier` requires `owner === 'writer'`; nothing to add there.
- D4: In `verify-network.ts` delete the whole dead chain the design names: `interface CollectedSentence`, `CollectedPage.sentences`, the `sentences` computation in `collectPageCopy` (including its inline position mapping), the `dataRows` computation feeding it, the now-unused `geography` parameter on `collectPageCopy`, the `site.geography` argument in `collectAffectedCopy`, `peerCity`/`peerGeography` in `collectPeerCopy` and its now-unused `dossier` parameter, the `dossier` parameter on `collectCopyEvidence` and at the call site (line ~2663), the `isDossierRow` import. Keep `positionedPageSentences` as the collector input for `allSentences` (switching to `pageSentences` would alter `client_mentions` punctuation and break "copy-evidence.json output is unchanged"); keep the `rankedDataRows` re-export (design correction) — `collectSite` in network-text remains its consumer. `judgedEntryOf`, the copy-cycle baseline and the serialized evidence never read `sentences` (verified at lines 1485, 2013), so copy-evidence.json is unchanged by construction; criterion 4's proof is the existing suite.
- D5: Rule-doc line, placed as one bullet under `## Exempt matches`: `- A text unit (table cell, sentence or bullet lead-in) that is only a recorded business name — the client name or a dossier provider name — is never a repeat on any page kind.` Wording satisfies cross-site-copy-rule.test.ts mechanically: the bullet is injected into the writer context verbatim (self-consistent by construction) and must not already appear in `subroutines/phases/verify.md` (it does not — verify.md is untouched).
- D6: Test names: `cross-site repeat: bare client and provider names in table cells and bullet lead-ins produce no finding` (criterion 1) and `cross-site repeat: a repeated sentence containing the client name among other words still flags` (criterion 2), added inside the main `describe('verify-network')` block beside the existing cross-site repeat tests, with harness extension `writeProviders(repo, geographies, clientName)` (new optional third parameter defaulting to `'Client Co'`). Names are 4+ words (`Henderson Family Dental Clinic`, `Rosewood Garden Surgery Center`) so the `prose` word floor of 4 admits the cell units pre-fix and the red-before is real for cells, not only bullet lead-ins.
- D7: The two fixture article pages (`comparison-01`, kind `article` — a page kind other than `topn_list`) share one table with each bare name alone in a data cell and one bullet list with each bare name alone as the item; intro/closing prose embeds the site id so nothing else collides. No shared headings (writer-owned repeated headings flag independently).

## Interfaces needed (all exist)

- `normalizeSentence` — `_shared/libraries/sentence-normalize.ts`, already imported in network-text.
- `collectNetworkText`/`repeatGroups` — unchanged signatures.
- Bun `--test-name-pattern` — verified working on bun 1.4.5.
- No new proof machinery; no new dependencies.

## Wave checklist

One wave, three units; disjoint owned paths, no shared test resource beyond the read-only suite command, no ordering dependency. Units are small; wave of 3 is within the cap.

### Wave 1

- U1 — bare-name exemption in the collector.
  Owns: `.claude/skills/_shared/libraries/network-text/index.ts` (only `collectSite`'s unit loop).
  Implements D1, D2. Targeted proof: `bun test --test-name-pattern "bare client and provider names" ./.claude/skills/write-satellite-content/test/verify-network.test.ts` (green) plus `bun test --isolate ./.claude/skills/_shared/libraries/network-text/network-text.test.ts`.
- U2 — dead `sentences` chain deletion.
  Owns: `.claude/skills/write-satellite-content/scripts/verify-network.ts`.
  Implements D4. Targeted proof: `bun run skills:typecheck` and the ranked-row tests `bun test --test-name-pattern "dossier rows" ./.claude/skills/write-satellite-content/test/verify-network.test.ts`.
- U3 — rule doc line.
  Owns: `.claude/skills/write-satellite-content/subroutines/shared/cross-site-copy-rule.md`.
  Implements D5. Targeted proof: `bun test --isolate ./.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts`.

### Docs affected (one line each)

- `.claude/skills/write-satellite-content/subroutines/shared/cross-site-copy-rule.md` — gains the exempt-match bullet (U3).
- No other agent or human doc is affected: `SKILL.md` lines 52/109 describe the rule file generically; `rendered-review-prep.md` names halt codes only; `quickref.md` points at the file without restating it; AREA.md files carry no exemption wording.

## Done-criteria proof map

| # | Criterion | Observation that proves it | Proof command | Size | Rerun trigger |
| --- | --- | --- | --- | --- | --- |
| 1 | Bare client/provider name in a table cell or bullet lead-in produces no cross-site repeat finding off `topn_list` | `repairs.json` after `runVerify` on the two-site fixture: zero `cross_site_sentence_repeat` items for the fixture bodies that collided pre-fix. Product failure caught: a regression in the exemption reintroduces #878's false positive. Test: T1 in `verify-network.test.ts`. | `bun test --test-name-pattern "bare client and provider names" ./.claude/skills/write-satellite-content/test/verify-network.test.ts` | seconds | any change to `network-text/index.ts` or the test file |
| 2 | A repeated sentence containing the client name among other words still flags | same run artifact: a `cross_site_sentence_repeat` item quoting the containing sentence, absent only when whole-unit exact match holds. Product failure caught: over-broad (substring) exemption hiding real copy repeats. Test: T2 same file. | `bun test --test-name-pattern "client name among other words" ./.claude/skills/write-satellite-content/test/verify-network.test.ts` | seconds | same as 1 |
| 3 | #561 ranked-row behavior on `topn_list` unchanged, `based in` forms ranked-only | the pre-existing `ranked row data exclusion` describe block (5 tests, e.g. `authored rows, wrong city, blurbs, prose, other lists and elsewhere sentences still flag`, provider rows off-list still repeat) passes unchanged. | `bun run test:satellite-content` (the configured runner covering `verify-network.test.ts` and `network-text.test.ts`) | minutes | same as 1, plus any change to `verify-network.ts` |
| 4 | `verify-network.ts` drops `CollectedPage.sentences`; copy-evidence.json output unchanged | the pre-existing copy-cycle tests reading copy-evidence.json (`a verdict bound before the change accepts the same run without rebinding`, copy-cycle-bound describe) pass with the field deleted; serialization never included `sentences` (verified at verify-network.ts:1485 and 2013), so output is unchanged by construction. | `bun run test:satellite-content` plus `bun run skills:typecheck` (the compile surface proves no declaration or fill of `sentences` survives) | minutes | any change to `verify-network.ts` |
| 5 | `cross-site-copy-rule.md` § Exempt matches names a unit that is only a recorded business name | the reviewing seat reads the one added bullet (D5). Model-facing record: the file itself is the record the reviewer reads; function checks exist already in `cross-site-copy-rule.test.ts` (bullet presence in writer context, no restatement in verify.md). Unproven: nothing — the criterion is the text's presence, observable directly. | `bun test --isolate ./.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts` for the function checks; the criterion proof is the diff line itself read in review | seconds | any change to the rule file |

All proof commands use runners existing at base (`bun test`, the configured `test:satellite-content` script, `skills:typecheck`); only test content is new in the test commit.

## Condition tracing (D1/D2 against the criteria)

- Whole-unit equality (criterion 2's condition): T2 is the case failing on a substring-exemption violation. Red evidence: deliberate-break run shown at planning (temporary `norm.includes(...)` edit, discarded before the test commit) — recorded below.
- Every unit kind including cells (criterion 1): T1's table cells are `kind: 'cell'` units role `prose`; pre-fix they join repeat groups (4+ word names pass the floor). Red evidence: T1's natural red at planning — recorded below.
- Client name and provider name, both in the bare set (criterion 1): T1 plants each in a cell and a bullet lead-in; either one missing from the set leaves its pair flagging and T1 red. Same red run covers it.
- Every page kind (criterion 1, "other than topn_list"): the fixture uses kind `article`; topn behavior is pinned by criterion 3's existing tests. No additional violation case: the exemption has no page-kind branching to break (single unconditional `bareNameNorms.has(norm)`), so no page-kind-dependent decision exists to violate.
- Normalized equality (normalized client/provider names): fixture names carry no punctuation variance in the dossier, but `normalizeSentence` is applied identically on both sides in one expression; a skipped normalization on the dossier side is the same violation class as a missing set entry, covered by T1's red.
- D4 deletion completeness (criterion 4): traced, no test case — `sentences` has no reader (lines 1485, 2013 verified) so its deletion cannot change a runtime value; `skills:typecheck` catches any surviving declaration or fill. `geography` parameter removal cannot reach review checks: `site.geography` stays populated by `loadSite` (line 434) and is consumed at lines 773-813 independently of `collectPageCopy`.

## Red-before evidence (recorded at planning)

- T1 (criterion 1), natural red for missing behavior — `check c1-bare-names-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/bare-name-repeat/exempt-bare-names/implementation/check-c1-bare-names-red-1795628503332-533362.log`. Output: `expect(repeatItems).toEqual([])` failed with four items received — `cross_site_sentence_repeat: "Henderson Family Dental Clinic" also on site-2`, `cross_site_sentence_repeat: "Rosewood Garden Surgery Center" also on site-2`, and the mirrored pair for site-1 — proving the unexempted bare names collided pre-fix across the cell and bullet lead-in pairs. One run covers all three criterion-1 conditions (cells included, client and provider names in the set, kind `article`): any of them unexempted leaves its pair in this list.
- T2 (criterion 2), natural state green pre-fix (preserved behavior) — `check c2-containing-sentence-pre: 0 .../implementation/check-c2-containing-sentence-pre-1795628508685-535341.log`.
- T2 deliberate-break red for the whole-unit-equality violation — `check c2-substring-break-red2: 1 .../implementation/check-c2-substring-break-red2-1795628525955-544002.log`. Temporary edit (discarded before this commit, never part of the leaf diff): `exempt` gained `[client name, ...provider names].map(normalizeSentence).some((n) => n !== '' && norm.includes(n))` — a substring exemption. Output: `expect(repairs.length).toBe(2)` received 0, the containing sentence hidden exactly as criterion 2 forbids. The first break attempt (`check c2-substring-break-red: 1`) red-harmed itself with an unbalanced paren and was re-cut correctly.
- T1 re-green check after discarding the break edit: the temp edit touched only `network-text/index.ts`, restored by `git checkout` to byte-identical base; T1's natural red stands on that base state.

## Notes for review

- The design wins over the brief on one surface: brief criterion 3 mentions "<Provider> based in <City> staying limited to ranked rows"; the design correction (2026-11-25) additionally keeps the `unit.kind !== 'cell'` guard on the old `exemptNorms`. Both are consistent; no conflict.
- `CollectedPage.exempt_sentences` stays: it feeds the serialized evidence and the copy-cycle baseline and is unrelated to the deleted `sentences` field.
