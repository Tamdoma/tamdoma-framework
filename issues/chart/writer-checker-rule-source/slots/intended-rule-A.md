# Intended rule notes A

Written 2026-11-11 by the door before reading B's notes. Evidence tier is better-than-training (inspected code, 2026-11-11). Lines marked (agent) came from a read-only fact agent. Lines marked (A) were read by the door. Skill paths are under `.claude/skills/`.

## Q1 Label word count

Pick: 1a. Delete the word rule.

- Evidence: `shared/chrome-copy-instruction.md:28` and `targeted/repair-chrome.md:22,27` state "1-3 words" (A). `verify-network.ts:2564` puts `min_words: 1, max_words: 3` in the repair brief and a test asserts that object (agent). No code reads `label_constraints` (agent). `chrome-copy.ts` checks 22 characters only, and `data/chrome.schema.json` has `maxLength: 22` and no word count (agent).
- Reason: under the keep test the rule prevents no outcome that the 22-character cap does not already prevent. The cap exists for measured header offsets. Four short words inside 22 characters fit the same header.
- Reason: it is a rule in three places that nothing uses. Deleting it removes three copies with no behavior change in any script.
- Cost: none in code. The writer text changes, so P4's proof covers a real chrome dispatch.

Rejected:

- 1b: a new refusal. Scope Taken forbids making the word count a refusal by accident, and the operator's direction is fewer refusals.
- 1c: keeps a number in prose that no reader needs. Advice that stays is "the label still describes its page".

Pitfall: the test asserting `label_constraints` breaks. It goes with the field (signpost 4a). The repair brief keeps `max_length` only if the context builder does not already print the bound, per transport.

## Q2 Draft slug

Pick: 2a. The script sets it.

- Evidence: the draft file path is already built from the brief's slug (`assemble-page.ts:345-346`, agent). The script compares `draft.slug` with the unit's slug and records `evidence_slug_mismatch` (A, :405-407). The final evidence spreads the raw draft, so the slug in the final file is whatever the writer typed (agent, :664-697). The schema requires `slug` (agent). No writer text tells the writer to write it (A, agent).
- Reason: the script knows the slug before it opens the draft, it used it to find the file. Asking the writer to type it and refusing a mismatch checks the script's own input.
- Shape: assembly writes the unit's slug into the final evidence. The draft's `slug` is not required and not compared. `verify-network.ts` `checkPage` keeps its check on saved final evidence, which still catches evidence of another page.
- This is a change to what blocks (the assembly finding goes), so it is the operator's.
- Cost: `EvidenceDraft` type and the assembly test change. A saved draft from a network in flight that carries a `slug` still assembles, since the field is ignored.

Rejected: 2b keeps a field whose only job is to be compared with a value the script already has, and adds a line to the writer's instructions.

Pitfall: a draft saved under the wrong file name. Not changed: the path comes from the brief.

## Q3 Hub children

Pick: 3a. The text follows the script.

- Evidence: `page-kind-topic_hub.md:20` and `page-kind-topic_cluster.md:17,28` say one `[title](url)` link each, every child exactly once (A). `repair-links.md:26` says "once, anchored on its title" (agent). `verify-network.ts:740-743` checks presence by path only (A). The one-client e2e runner checks presence per child (agent). No audit or renderer reader of count or link text was found (agent, renderer bundles not opened).
- Reason: the outcome to prevent is a child page no hub links to. Presence covers it. A second link to a child, or link words that differ from the title, breaks nothing found.
- Reason: 3b adds two refusals with no consumer.
- Cost: text only. The hub documents and the repair remedy say "link every child" and keep "use its title as the link text" at most as advice.

Pitfall: the brief's `children[]` carries slug, title and url (agent, `prepare-briefs.ts:1039-1045`). The text keeps naming that field so the writer uses the given urls.

## Citation credit carry

Agree it is settled. The code follows the claim-gate-scope decision and the text is stale. Note for the round's challenge check: that decision was an autopilot pick, not operator words (earlier research, not rechecked today).

## Earlier charts read for locks

composition-contract, in-phase-repair, repair-batch-phase, review-prep-contract and satellite-frozen-content-repair hold no rule on label words, the draft slug or hub links (agent, CHART.md files grepped, not read whole). satellite-frozen-content-repair routes #368 body h1, #369 photo gate and #362 dilutor swap through existing repair routes. in-phase-repair holds a general rule of 2 repair rounds per check per artifact.

## Questions the fork does not ask

- Should "exactly once" for dilutor links (`dilutor_link_duplicate`, in five page-kind documents) get the same test? It is enforced, so it is a change to what blocks, and it was not in this chart's list. A candidate for P3's per-predicate review, asked by name if proposed.
