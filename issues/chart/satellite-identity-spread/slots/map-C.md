# Opening map: satellite-identity-spread, slot C

Read 2026-10-21. Tiers: operator = INTAKE.md words. Better-than-training = files and commits inspected in this repo that day. Model-knowledge = general practice, no source read. Practitioner = a question or claim an experienced PBN or persona-pool operator would raise, still unverified here.

## What the live code does

1. `renderBusinessName` picks one template per `site_type` and fills it from the archetype name pool plus a topic, all by hash of one deterministic seed. No input names a peer's name, so two sites can render the same string (`generate-persona.ts:548-574`, `renderBusinessName`). Better-than-training.
2. The reported names match the `local_qa` template `{descriptor} {topic} Desk`. The four QA archetype pools hold 12 stems, descriptors and topics each, against 60 in the other eight pools (counted in `data/name-pools/*.json`). With network topics in place of pool topics, the topic slot can shrink to one niche phrase, so the distinct-name space for a QA-heavy network is far smaller than the headline pool sizes suggest. Better-than-training.
3. `network-plan` already solves this exact shape for identity ids: unaffected peers are reserved up front (`network-plan.ts:636-643`), each draw is retried once against `reservedIdentityIds` (`network-plan.ts:802-809`), and `peerState` reads a peer's cell and identity id but not its `business_name` (`network-plan.ts:256-274`). Names are the only peer-visible draw with no reservation. Better-than-training.
4. The preview (`site-draws.ts:617`, `assignPersonaCell`) draws the cell only, never the name, and `network-plan` checks `persona_id` and archetype parity after generation (`network-plan.ts:816-819`). So a name-only retry inside the generator cannot break preview parity, but changing the shared deterministic seed would move cell, voice and name together. Better-than-training.
5. Editorial identity is one verbatim record from a hard-coded pool file, chosen by seed minus blacklist (`generate-persona.ts:418-420`, `selectEditorialIdentity` at `:477`). `niche` is the free-text `config.client.industry` (`network-plan.ts:788`). It feeds `renderTemplate` for tone and writing instructions (`generate-persona.ts:576`) but never touches the identity text. `content-prep` then copies the record into every page brief (`prepare-briefs.ts:852`). Better-than-training.
6. Commit `fb421ec48` mostly swapped nouns (homeowners to readers, permits to official rules) and left the topics in place: tool lists (ed-02), materials and warranties (ed-03), DIY boundaries (ed-07, ed-13), emissions (ed-18), workmanship (ed-20) are still in `editorial-identities.json`. The 36 archetype cells are clean of those words. So #325 is a topic-level defect in one data file, not a spread defect. Better-than-training.
7. The prior leaf locked its shape: same identity ids, same seeded selection, frozen personas not rewritten, fit judged by review and not a banned-word list (`issues/closed/satellite-plan-fit/neutral-identities/neutral-identities/brief.md`, `## Done-criteria`). #325 passed that proof anyway, which is itself a finding about the proof. Better-than-training.

## Forks

### F1. What counts as a duplicate name?

1. O1 Exact normalized string equality only. Cheap and total, but it accepts "Patient Lip Enhancement Desk" next to "Plain Lip Enhancement Desk", which #322 explicitly wants avoided (INTAKE, #322 Expected behavior). Operator.
2. O2 Structural core equality. The generator knows the parts it rendered, so reserve a key built from topic plus the fixed tail (type or publication suffix, or the literal template words) and reject a second site with the same key, whatever descriptor or stem it drew. This removes the reported class without a general string-similarity rule. Risk: in a one-topic network every QA site shares the topic, so the key must include enough parts to leave room, or F3 exhaustion arrives fast.
3. O3 Word-overlap or edit-distance threshold on the rendered string. Catches cases O2 misses across templates, but the threshold is a guess, it can reject names that legitimately share the niche word every sibling must carry, and it needs tuning evidence nobody has yet.
4. O4 Model or operator judgment over the finished name list. Best at "these two read as one brand", worst for determinism and replay. It also moves a mechanical guarantee into a review step that can be skipped.

My pick: O2, with O1 as its floor. The parts are known at render time, so guessing from the finished string throws away information the code already has.

### F2. Where does name reservation live?

1. O1 A new `business_name_blacklist` handoff input, mirroring `identity_blacklist`, with the generator retrying the name on a name-only sub-seed until it clears the list. `network-plan` feeds it from peers plus names drawn earlier in config order, and pre-reserves trailing peers the way it does identity ids. Small, uses an existing pattern, and keeps the cell seed untouched.
2. O2 Allocate names in the shared preview (`previewSiteDraws`) like contact slugs, then pass the result in as an override. One allocation point for every pool draw, and the preview can prove distinctness before any write. Cost: the preview must learn to render names, which today only the generator does, so `renderBusinessName` moves or is exported and the parity check grows.
3. O3 Post-check in `network-plan` that redraws the whole persona under a longer archetype blacklist. Rejected on evidence: it changes cell, `persona_id` and voice to fix a name, and trips the parity halt at `network-plan.ts:816`.

My pick: O1 now. O2 is the cleaner long-term home but it is a bigger move than this defect needs.

### F3. Exhaustion, overrides, and pool size

1. On exhaustion the generator must halt with a named error, as `assertIdentityPoolFits` already does for identities (`generate-persona.ts:471`, called at `network-plan.ts:623`). The alternative failure modes are an unbounded retry loop or silently reusing a name, and the second is the bug being fixed.
2. Two sites carrying the same `business_name_override`, or an override that collides with a generated or frozen name: halt and name both sites. Rewriting an operator-set override to make it distinct breaks operator intent. `renderBusinessName` returns the override untouched today (`generate-persona.ts:549`), and nothing compares overrides across sites.
3. Enlarging the four QA pools from 12 to 60 entries lowers collision odds but guarantees nothing, and pool authoring quality drops when it is done to fill a quota. It is a nice companion to reservation, not a substitute. Decide separately, and do not let it block F2.
4. A pre-flight capacity check, analogous to `assertIdentityPoolFits`, could refuse a network whose site count exceeds the distinct-name space for its site-type mix and topic count before any site is drawn. Worth taking only if the space can be computed honestly from the pools and templates.

### F4. How do editorial identities stop assuming physical work?

1. O1 Rewrite all 20 records at topic level, stating each as a reader question and an evidence habit that holds in trades, a medical spa, and a non-physical niche such as legal or software. Keep ids, schema and seeded draw. Data-only, no new input, no capacity change. Risk: records so general they stop differentiating siblings, which is the pool's other job.
2. O2 Tag records by niche family and filter before the draw. Needs a taxonomy over the free-text `client.industry`, a classifier or an operator field, and enough records per family that the site-count cap at `network-plan.ts:623` does not drop below real network sizes. Every new niche family is a standing authoring debt.
3. O3 Template the identity text with `{niche}`, as archetype cells already do through `renderTemplate`. Keeps one pool and adds niche words, but niche words are not niche fit, and a trade topic with "medical spa" pasted in reads worse than a neutral one.
4. O4 Per-network operator or model authored identities, passed through a pool path the way name pools already are (`pool_paths`). Best fit, no 20-record ceiling, but it adds an authoring step, loses the seeded-draw guarantee, and in a regulated niche it can invent expertise claims that then copy into every brief.
5. O5 Drop `topic_focus` from the record and let the sitemap and research carry topics, leaving only reason, method and voice. Fewer moving parts, but it is a persona schema change (1.1.0 to a new version) that reaches `persona.schema.json`, `prepare-briefs`, and every frozen-persona reader.

My pick: O1. #325's own expected behavior is "fits the client niche, or stays neutral" (INTAKE, #325). O2 and O4 build a classification or authoring system to beat a bar the report does not set. If O1's records come out interchangeable in the F5 probe, that is the evidence that would justify O4.

### F5. What proof would have caught the current pool?

1. The #284 proof was review judgment over one non-trade replay plus a plumbing regression, and the pool still shipped trade topics. Repeating that proof unchanged proves nothing.
2. The probe before handoff should apply the new pool to at least three unlike niches (a trade, a medical or beauty service, a non-physical service) and judge every record, not only the drawn ones, on whether `topic_focus` and `research_method` can be acted on in that niche without inventing products, repairs or paperwork. Judged by a thinking reviewer against named niches, not by a banned-word list, which the prior leaf rejected and which would pass a record about "fix-or-replace judgments" forever.
3. Add the same three-niche persona generation as a done-criterion fixture so a later pool edit re-runs it. A pool is edited by hand over years. Without a standing fixture the trade frame will creep back one plausible record at a time.
4. Keep the mechanical half mechanical: ids unchanged, same seed draws the same id, record count still covers the largest supported network.

### F6. Scope over already-planned networks

1. Fresh networks only, frozen personas untouched. This is the standing prior decision and it keeps home titles stable, since `satellite-page-titles` took the pick that network-plan sets the home `display_title` to the persona `business_name` (`issues/chart/satellite-page-titles/forks/home-title.md`, `## Taken`).
2. An operator step for in-flight networks (the skinsation run in #325): replan the affected sites, then re-run content-prep so the copied briefs match. A pool edit alone changes nothing already on disk, and a persona replan alone leaves 226 stale briefs. If the chart wants that network fixed, it must be named as an operator step in the leaf, not implied by the pool change.
3. Non-colliding names must stay byte-identical before and after F2. If the retry changes base name picks for everyone, every replan renames every site and drags home titles, schema brand and footer names with it. Make that an explicit done-criterion with a fixture network.

## Practitioner questions

1. Q1 Is a distinct string enough, or is the shared shape itself the footprint? Ten siblings named "{adjective} {niche} Desk", "Journal", "Notes", "Answers" still read as one template family to a reviewer or a search quality rater. Model-knowledge.
2. Q2 Does anything check a generated name against the client name, the providers being reviewed, or a real business in that city? A satellite that accidentally takes a reviewed provider's name, or a trademarked one, is a worse failure than a sibling duplicate. Model-knowledge. Nothing in `generate-persona.ts` or `network-plan.ts` compares against `client.name`. Better-than-training.
3. Q3 Is distinctness scoped to one network only, or also across two networks for the same client and niche, where a repeat name would link them just as well? The intake scopes it to one network. Operator. Worth one operator answer before F2 hard-codes the scope.
4. Q4 Which niches must the identity pool survive, named concretely? "Non-trade" is not a test set. Medical and legal niches also carry safety and claims risk that a DIY-boundaries identity makes worse. Practitioner.
5. Q5 What is the largest network this system is expected to plan? The identity pool caps it at 20 today, and `local_qa` sites draw from 12 cells (`siteTypeEligibility`, `generate-persona.ts:201-206`), so a QA-heavy network hits a wall before the identity cap. Better-than-training. If 25-site networks are coming, pool capacity is its own fork, not a side effect of this chart.
6. Q6 Do operators actually read the drawn names and identities before content runs? In #325 the operator caught it by hand after 226 briefs were written. Operator. If nobody reads them, a printed name-and-identity table at the end of network-plan is worth more than a smarter pool.

## Pitfalls and what removes each

1. R1 A partial replan gives an affected site the name of a frozen peer that comes later in config order. Removed inside F2 by pre-reserving all unaffected peers before the first draw, plus a fixture where the replanned site precedes the peer.
2. R2 The name retry reseeds the whole persona and breaks preview parity or silently changes voice. Removed by a name-only sub-seed and a done-criterion that `persona_id`, cell and `voice_seed` are unchanged when a name is retried.
3. R3 A second noun-swap "neutral" rewrite that keeps trade topics, which is exactly what `fb421ec48` did. Removed by the F5 three-niche probe judged on topics, and by showing that probe failing on today's pool before handoff.
4. R4 Near-duplicate rejection so strict that a one-topic QA network cannot be named at all. Removed by the F3 halt with a named error and by testing the reported shape: 10 sites, one niche phrase.
5. R5 Pool or identity edits drift back over time as new records and descriptors are added for the next trade client. Removed by the standing fixture in F5 and a pool-edit note in the data folder stating the niche-neutral rule.
6. R6 The fix lands but the running skinsation network keeps its wrong identities and briefs, and the issue reads as unfixed. Removed by deciding F6 explicitly and writing the replan plus content-prep resync as an operator step if it is wanted.
7. R7 Duplicate home titles persist because a site's name changed but its home `display_title` was snapshot-frozen. The page-titles pick keeps a recorded title for snapshot-covered homes, so name distinctness does not automatically repair those. Name it as out of scope or as a check, not a surprise.

## Grouping

G1. Two parallel leaves under one issue, provided #325 takes the data-only route (F4 O1). The name leaf owns `generate-persona.ts`, `network-plan.ts` and their tests. The identity leaf owns `editorial-identities.json` and a three-niche fixture. Neither needs the other's output: reservation works against today's pool, and the pool rewrite works while names can still collide.

G2. If #325 takes F4 O2, O3 or O4, sequence them or merge into one leaf. Those routes change `HandoffInputs`, `validateHandoff` and the same `network-plan.ts:785` call site the name leaf changes, so parallel worktrees would collide on the same hunks and the same test files.

G3. One shared proof fixture serves both: plan a 10-site non-trade network and assert distinct names and identities in every `persona.json`, then run content-prep and assert the briefs carry them. Give that fixture to whichever leaf lands second, or keep it as an issue-level check, so it is not built twice. That is a shared cost, not a dependency.

G4. No dependency runs from this chart to `satellite-page-titles`. That chart already took its pick. It only raises the cost of #322, because a duplicate name is now also a duplicate home title.

## Evidence index

1. E1 INTAKE.md, `## Source: Tamdoma/tamdoma-framework#322` and `#325`, operator tier, read 2026-10-21. Duplicate and near-duplicate names on sites 7 to 9, trade-framed identities on a 10-site medical spa network, 226 briefs copied before anyone warned.
2. E2 `.claude/skills/arch-define-entity/scripts/generate-persona.ts:201-206,280,409-420,471-490,503-574`, better-than-training, read 2026-10-21.
3. E3 `.claude/skills/arch-define-entity/data/editorial-identities.json` (20 records), `data/archetypes.json` (36 cells), `data/name-pools/*.json` entry counts, `data/persona.schema.json`, better-than-training, read and counted 2026-10-21.
4. E4 `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts:256-274,623,636-643,784-819`, `.claude/skills/_shared/scripts/site-draws.ts:617-627`, `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts:852`, better-than-training, read 2026-10-21.
5. E5 Commits `fb421ec48` (niche-neutral identity records and warm cells) and `1ab24c82a` (identity pool, persona 1.1.0, generator draw), better-than-training, `git show` 2026-10-21.
6. E6 `issues/closed/satellite-plan-fit/neutral-identities/neutral-identities/brief.md` and `design.md`, better-than-training, read 2026-10-21. Locked ids, seeded selection, frozen personas, review-judged fit.
7. E7 `issues/chart/satellite-page-titles/forks/home-title.md`, `## Taken`, better-than-training, read 2026-10-21.
8. E8 Q1, Q2 and Q4 rest on model-knowledge about generated brand names in private blog networks. No external source was read for them, and they are stated as questions for that reason.
