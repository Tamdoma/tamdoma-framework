# Fork notes, slot A: answer-attribution (written from A's research before reading B and C)

## Q1
- Pick: answer author becomes the site's own publisher reference `{"@id": "<site>#publisher"}`; `Answer.url` and the about `#answer-author` node removed. Reason: keeps Google's recommended author property with an entity the site truly is. Cost: one constructed reference per page.
- Rejected: omit author (loses a recommended property); client expert when credited (no visible credit exists, needs a new flag); `Answer.url` = own page (no anchor contract).
- Evidence: better-than-training, Google QAPage docs fetched 2026-10-29: Answer requires only `text`; author, author.url and url recommended; author may be Person or Organization; author.url should be a profile page that uniquely identifies the author. Same page: "Don't use QAPage markup for content that has only one answer for a given question with no way for users to add alternative answers" (local_qa question pages are exactly that).
- Pitfall: dangling `@id` refs after node removal; removed by existing `fillSchemaPayload` removed-id stripping.
- Not asked: is QAPage itself eligible for these pages at all (Google says no for single site-written answers).

## Q2
- Pick: renderer at `site-dist.ts` `fillSchemaPayload`, next frozen version; templates, mapper, stored schema unchanged; existing networks repin and rebuild. Reason: drift lock (`network-plan.ts` `checkDrift`) and the jsonld-slot-fill precedent.
- Rejected: planner change for new networks (breaks replans), drift exception (weakens a lock).
- Pitfall: SKILL step 5 keeps teaching the public client binding; fixed by a doc line.

## Q3
- Pick: `networkQAChecks` refuses built local_qa JSON-LD carrying client name, expert name or client host, package sites at any renderer version naming the repin (precedent `jsonld-markers.ts`).
- Rejected: delete only (destination asks the audit to check the rule).
- Pitfall: name scan could false-positive on body mentions inside `Answer.text`.
