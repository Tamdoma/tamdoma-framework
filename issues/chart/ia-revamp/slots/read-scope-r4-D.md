# read-scope round 4 consult: slot D

2026-11-16. Read: fork sections Consult round 3 and Operator round 4. Checked on disk, with no paid call and no Google load:
- the result-page script of the read skill (`serp-js.ts` in the worktree)
- one saved read file from attempt 3
- the saved content-parsing answer (`integrations/tests/fixtures/dataforseo/content-parsing-live.json`)
- the thin-read rule (`forks/signposts.md` S3, settings) and the real-competitor step (`ia-skill-revamp` brief)
- the local facts method and fixtures (agent report from round 3)

Short forms: `sp` = `forks/signposts.md`. `serp-js` = `.claude/skills/arch-extract-competition-data/scripts/serp-js.ts` in the competition-read-skill worktree.

## Picks in one view

| Code | Point | Pick |
|---|---|---|
| R1c | Competitor's title as the keyword | Yes, in one place: when a read comes back thin. The real competitors' titles give the suggested other query at the stop that already exists. Not an automatic switch after a good read. |
| R6b | No cap on geo-area pages | Agree, if the facts gate rises from 1 entry to 3. The existing local-facts pass already pulls outside data. |

## R1c. Take the keyword from the first real competitor's title

### Does it make sense

Half of it does.

- C1 The sound half: a ranking page's title shows the phrase a real firm chose for that service. It is free evidence and we throw it away today.
- C2 The weak half: making it "the actual keyword" after a good read. The read was made with our phrase. If real competitors rank for it, the read has already proved our phrase. We are no longer unsure.
- C3 Swapping then breaks the round 2 rule that read and target are the same term. Keeping the rule costs a re-read. The first competitor of the re-read may target a third phrase, so it can repeat.
- C4 A swap also has no volume behind it. A phrase with volume that seeks a provider would already be in the Ads ideas, marked, and picked.

### Pick

- K1 When "not sure" is, from existing data. Two points:
  - Before the read: the group has no model-marked term. 1h handles it. The city phrase is read.
  - After the read: the read is thin, meaning fewer than 3 real competitors (`settings.yaml:29`). This is where the operator's idea goes.
- K2 What happens at a thin read. S3 already stops that page: "operator gives another query or records a waiver" (`sp:26`). Today the operator must invent that query. Now the IA suggests one from the titles of the real competitors the thin read did find.
- K3 Who extracts the phrase: the IA model, at that stop. It already marks real competitors there (`ia-skill-revamp brief:7`). It drops the brand and the city, keeps the service words, and writes "<service words> <office city>" by the 1h rule. The phrase must name the same offering, or it is not suggested.
- K4 One competitor or several: use the wording most of the real competitors share. A thin read has 1 or 2, so in practice it is the first one. That is acceptable because the operator confirms it at the stop.
- K5 Re-read: yes, when the operator takes the suggestion. It is the existing rerun for one page, 2 loads. Read and target stay the same term. The stop bounds the loop, because each further change needs the operator.
- K6 Volume check: look the phrase up in the saved Ads idea rows, which is free. If it is not there, log the volume as unknown. No extra paid call, because the other choice is also unknown.
- K7 A good read (3 or more real competitors): keep the read phrase as the target. The titles are saved and shown as evidence only.
- K8 With 1h: 1h picks before the read, and the title suggestion acts after a thin read. A re-read with a city-form phrase follows the same no-merge rule.

### Where the title comes from

- The result-page script already walks each result's `h3`, which is the title Google shows (`serp-js` LINKS: `#rso a h3`). It returns only host and path. Saving the title costs 0 Google loads.
- The extension cuts output near 1,000-1,300 characters (`serp-js` header comment). So the titles need a second script call on the same loaded page, page 1 only, cut at about 60 characters each.
- H1: not needed. No step has it at the IA stop. Content-parsing does return it (`main_title`: "PEST CONTROL IN BUFFALO, NY" in the saved Orkin answer) at $0.00015 a page, but that fetch belongs to wireframe-evidence, which runs later.

Cost: 0 loads and 0 paid calls to save titles. One more script call per page-1 read. 2 loads only when the operator accepts a suggestion.

### Rejected

- O1 Swap the target after every unsure read, no re-read: the target has no read behind it.
- O2 Swap and always re-read: 2 loads per service, and it can repeat.
- O3 First competitor only, no operator check: one page's wording becomes the site's keyword.
- O4 Fetch each competitor page for its title tag and H1: a paid call and a new step for what the result page already shows.
- O5 Ask volume for the extracted phrase with a new paid call after the read: it changes the step order and does not change the decision.

### Evidence

- Operator: "take the first real competitor ... look at the keyword that they are mostly targeting ... title tag and maybe the H1 ... only in case where we are not sure" (round 4).
- Repo: `serp-js` LINKS and header comment. `sp:26` and `sp:76`. `settings.yaml:29`. `ia-skill-revamp brief:7`. Content-parsing fixture: cost 0.00015, `main_topic[].main_title`, no title-tag field in the item.
- Repo: saved attempt 3 reads. The first non-directory result is often a home page: `pestcontrol-buffalony.com/index.cfm` leads the wasp read and is second in the rodent and mouse reads.
- Model-knowledge: Google rewrites the title it shows for many pages, mostly by trimming or moving the brand. So the `h3` is close to the title tag, not always equal. Not checked.

### Pitfalls

- Home pages. A general home page ranks for many services and its title says "pest control". The same-offering check in K3 removes it.
- Brand words. Some brands are made of keywords, for example the host `buffalorodentcontrolco.com`. The model must compare the title with the host name.
- Lists. Titles often name several services ("Bee, Wasp & Hornet Removal"). The model takes the part that names our offering, or suggests nothing.
- A thin read with 0 real competitors has no title to use. Then it is the operator's own query or the waiver, as today.
- The saved path is cut at 80 characters (my QD6). Titles do not depend on it, but a later page fetch does.

## R6b. No cap on geo-area pages

### Pick

Agree with no cap. The cap stood in for "is each page distinct", and a count does not measure that. Raise the facts gate instead.

- G1 "Pull the data" is already met. The local-facts pass is outside research by design. It saves "outside facts about each place the business serves" and only "facts an outside page states". It forbids inventing a fact. The owner's text is read first but is not required. So client facts are already optional. Nothing changes here.
- G2 Gates that stay, in order:
  1. The area is a row in `geo-areas.md`.
  2. It has an Ads code and its type is not Neighborhood.
  3. The main term's volume there is 20 or more.
  4. It has at least 3 local-facts entries of at least 2 kinds. Today the rule is 1 entry.
- G3 Why 3 entries of 2 kinds: one fact is one sentence. That page is the parent office's page with the town name changed. Three facts fill a short local section. The recorded runs found 4-6 entries per place, so 3 is reachable.
- G4 Pages are still ordered by volume. The order sets build priority and no longer cuts anything.
- G5 Nested areas (Williamsville inside Amherst) stay with the operator's record, as all three slots said in round 3.

Size of the risk: on Buffalo I expect about 15 of 24 areas above the floor (model-knowledge, not measured). That is inside the 10-15 practitioners name. The risk appears with a client who lists 50 areas in a large metro. The floor is weak there, because a large suburb clears 20 easily. The facts gate is then the only real limit, which is why it must be more than 1 entry.

Cost: no loads. No new paid call beyond the round 3 volume call. The facts pass already researches every row.

### Rejected

- O6 Keep the cap of 10: the operator said no, and a count does not show whether a page is distinct.
- O7 No cap and the 1-entry gate: a page with one outside fact is a near copy.
- O8 Require client facts per area: the operator said they are optional.
- O9 A cap per office: the same objection as O6.
- O10 A higher volume floor in place of the facts gate: volume shows demand, not whether we have anything to say.

### Evidence

- Operator: "we will not put any restrictions ... we can pull the data and make the page more relevant ... We don't have to get any actual facts from the client, but these would be good to have" (round 4). "these pages have to be unique" (round 1).
- Repo: `write-research-voc/libraries/local-facts.md` intro and Method step 3. `scripts/check-local-facts.ts:188-191`: `NO_AREA_FACTS` prints only at zero entries, and there is no minimum.
- Repo: fixture counts per place: Summit 5, New Providence 5, Berkeley Heights 5, Chatham 4, Madison 4, two counties 6 each. Types found: history 10, landmark 6, community 3, geography 3, neighbourhood 1.
- Practitioner: Darren Shaw, Whitespark, 2024-10-22: "Create landing pages for a maximum of the most important 10-15 city names you want to rank." https://whitespark.ca/blog/rank-in-cities-with-no-physical-address/
- Practitioner: Elizabeth Rule, Sterling Sky, 2024-01-09, on a page for every city: "Typically, no, but it depends."
- Model-knowledge: Google's spam policy on doorway pages names pages aimed at regions or cities and substantially similar pages. Not opened this round.

### Pitfalls

- Most recorded facts are history and landmarks. They make a page different but not more useful to someone with a pest problem. Geography and housing facts do. The door could ask the facts pass to look for those first. That is a wording change in an existing step.
- Proof from the client in that town (a review, a job) is what practitioners rate highest for these pages. It stays optional, but the page should use it when the records hold it.
- Sections are inferred from the parent office, so every geo page under one office has the same structure. Only the local section differs. That is the reason the facts gate matters.
- 3 and 2 are my picks. No source gives a number.
- With no cap, each extra page still costs writing, design and build time. The page plan at the existing IA stop shows the count before that work starts.
