# Rebuttal: content-gaps, slot B (2026-12-03)

Read: content-gaps-merged.md, my own notes, the five files under `../direct/consumer/`, and the source cited below. Paths are relative to `.claude/skills/` unless they start with another root. The merged file states my positions correctly.

## 1 · Q1 contact in the cut

No disagreement. Position changed: contact is in.

I checked the consumer files. Three contact intents ask what happens after sending, which `write-satellite-content/subroutines/targeted/page-kind-contact.md:23` forbids ("may not promise what happens after"): `site-3-direction.json` "explain how a correction request is handled", `site-4-direction.json` "say how a report is checked before a page changes", `site-5-direction.json` "explain how submitted questions are chosen". `site-1-direction.json` "say what kind of message the journal can answer" touches "answered". Only site-2's contact list is clean.

## 2 · Q1 form

Disagree with A,C. I hold: the whole `direction` goes for both kinds.

- The A,C form removes `section_intents` from `direction.required` (`write-satellite-content/data/page-brief.schema.json:176-183`) for all 15 kinds, to keep two fields on two kinds.
- Neither kind's duties read those fields. thank_you reads `editorial_identity.voice` and `topic_focus` (`page-kind-thank_you.md:17-18`). contact reads `voice`, `site_reason`, `topic_focus` and `entity_intake` (`page-kind-contact.md:17-19`).
- A's own evidence weighs against keeping `required_facts` there: site-5's required fact became the opening of 23 pages. Two fewer pages carrying it is no loss.
- The branch already exists for `dilutor_choice` (`write-satellite-content/scripts/page-brief.ts:153`).

## 3 · Q2 neighbour fields

Position changed toward C, in part. Apply the same test to `site_reason` and `topic_focus`. Leave `voice` to the reviewer's reading unless it names a record.

The new evidence moved me. `site-5-direction.json` `question_detail` holds "price the answer, naming the costs a quote tends to leave out". That wording comes from ed-06's `site_reason` ("Honest budgeting counts the costs quotes tend to leave out") and `topic_focus`, not from its `research_method` (`arch-define-entity/data/editorial-identities.json`, ed-06). Rewriting the method alone leaves the producer of that intent in place, so prep writes "price the answer" again on a site with no prices.

I expect few changes outside the price and contract identities (ed-03, ed-06, ed-11, ed-19). The leaf records a verdict per field, as A proposed for the method.

## 4 · Q2 distinctness check

Disagree with C. No disagreement with A.

A first-3-word match on the 20 texts is an output-text match standing in for a reader's judgment of similarity. The standing design's model-choice line excludes it without a named one-right-answer source, and none is named. Twenty sentences in one file are read by the reviewer in one pass.

## 5 · Q3 floor scope

Disagree with C. I hold: exact headings only.

- No report shows an exact body sentence repeated inside one site. The reported opening is a shared prefix with different endings, which an exact-sentence floor does not catch.
- Table cells are collected as body entries with only the bare-name exemption (`_shared/libraries/network-text/index.ts:841-846`). One site's ranked list, comparison and provider profiles restate the same provider facts in cells of four or more words. A within-site sentence floor would flag those on every review site.
- Signpost 7a charts only a seen defect.

## 6 · Q3 floor place

Position changed toward C: a separate within-site function, with one condition.

C's reading of the printers is right. `gateReport` prints a group's carriers and then only sites that hold no carrier (`_shared/libraries/network-text/gate.ts:243-250`), so a within-site group would print with no peer page. My keeper rule also does not fit `carriers`, which today means every writable entry with a pair (`index.ts:1117`).

Condition: the function lives in `network-text` and reads the same collected entries and normalizer. It is not a second pass over `copy-evidence.json` inside `verify-network.ts`. That keeps one reader of headings.

One point the leaf must state: which gate reruns after a copy-review edit. The reported network renamed 51 headings in review rounds after content-verify. If only the render gate runs after such an edit, the function is called there too.

## 7 · Q3 keeper order

Mild disagreement with C. Non-carrier first is common ground. After that I hold manifest order.

Entries are collected in manifest order (`index.ts:818`, `for (const row of manifest)`), so the keeper is the first entry of the group and needs no sort key. Depth then slug needs `url_path`, which a text entry does not carry. Both orders are deterministic, so I accept C's if A prefers it.

## 8 · Q3 producer sentence and prefix summary

No disagreement with A's extension to required facts and openings. The consumer file confirms it: `site-5-direction.json` `required_facts` is "The questions come from patients in Houma, Louisiana and the surrounding Terrebonne area."

Disagree with C's prefix summary. It needs a prefix length, which has no named source. The judge already reads every page's `opening_paragraph` (`write-satellite-content/scripts/verify-network.ts:1455-1465`). The summary adds a computed number beside evidence the judge already holds.
