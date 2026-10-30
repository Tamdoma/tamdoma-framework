# Fork notes, slot C: answer-attribution

Own position per question, five parts each. Evidence tiers: `[code]` inspected in this repo at HEAD `654f303d19`, 2026-10-29. `[web]` fetched 2026-10-29. `[pract]` judgment.

## Q1. What built local_qa carries for `author` and `url`, and the about `#answer-author` node

### Pick

Delete all three, replace with nothing. Built `question_detail` JSON-LD is `QAPage > Question > acceptedAnswer: Answer {text}` plus the site's own `#publisher` Organization node, unchanged. The about page loses the `#answer-author` node and keeps `#publisher` and `AboutPage`.

Reason: nothing on a satellite page supports any answer author. No byline exists on the visible page, so any named author fails Google's rule that marked-up content must be visible and a true representation of the page. `author` is only a recommended property, so deleting it loses no eligibility. Deletion also works on every stored payload shape, including hand-edited ones, with no existence check on a target node (Q2 depends on that). Cost: the recommended `author` property is absent. That is the whole cost.

### Rejected

- Author becomes `{"@id": "<site>#publisher"}`. Supportable and adds no new strings, but it keeps an authorship claim that buys no eligibility, and everything downstream gets harder: the renderer must construct the ref and confirm the publisher node exists in that payload, and the audit must parse `@id`-only authors. It also leaves a field ready to be "enriched" with `url`/`sameAs` again later. A field that does not exist cannot drift back.
- Client expert kept when visibly credited. No current network credits the expert anywhere visible, so this keeps a config flag, the mapper's client tokens, its Person purity exception, and a visibility check in the audit, all for zero current users. A visibly credited shared expert across satellites is still a cross-site tie, only now a truthful one. If a network ever wants a real visible byline and profile page, that is a new feature with its own chart.
- `Answer.url` pointed at the page's own URL. Harmless and even matches Google's example shape (`<page>#acceptedAnswer`), but our rendered pages have no such anchor element, and the property adds no eligibility. One more field the renderer must build correctly per page, for no stated benefit.

### Evidence

- `[web]` Google QAPage structured-data docs, developers.google.com/search/docs/appearance/structured-data/qapage, fetched 2026-10-29: `Answer` has one required property, `text`. `author` is recommended only, and `author.url` should be a page that uniquely identifies the author, "most likely a profile page of the Q&A website". No such page exists on a satellite.
- `[web]` Google structured-data policies, same host, fetched 2026-10-29: "Don't mark up content that is not visible to readers of the page" and structured data "must be a true representation of the page content", with hidden content named as a ground for losing eligibility.
- `[code]` `templates/local-qa-question-detail.json` and `local-qa-about.json`: author is an inline client-bound object, `Answer.url` is the client site, nothing references `#answer-author` by `@id`, and a `#publisher` Organization node already sits in both graphs. Deleting the three pieces leaves no dangling reference.
- `[code]` Intake observation, 2026-10-29: the expert's name appears on no visible page on 3 of 3 sites.

### Pitfalls

- P1: Some other consumer reads `acceptedAnswer.author` from built pages and breaks. Removes it: the only readers I found are the audit itself (Q3 replaces it) and a renderer test fixture patcher (`dev-render-satellite/test/fixture-ctx.ts`, rewrites stored authors to Person). The leaf updates or deletes that patcher and re-records expectations; state this test churn in scope, do not discover it mid-leaf.
- P2: A stored payload carries `suggestedAnswer` or a differently nested Answer that a template-shaped delete misses. Removes it: strip by node type and `@id` suffix wherever they sit in the graph, never by exact path (carried into Q2).

### Not asked

- N1: Should the visible page ever gain a byline, so a future author could be supported visible-first? My position: no byline is the settled reader surface for local_qa; the markup follows the page, not the reverse.
- N2: The about page's `AboutPage.description` uses the `expert_bio` slot, which the renderer fills with `meta_description`. The slot name claims a biography the content is not. Out of this fork's destination, but it is the same "names what it cannot support" defect inside the same template, and someone should say whether it stays.

## Q2. Where the rule lives, given the drift lock

### Pick

Renderer only. The strip runs where `site-dist.ts` `fillSchemaPayload` already transforms stored payloads per page for package sites: remove `author` and `url` from every `Answer` node, drop the graph node whose `@id` ends `#answer-author`, and let the existing removed-`@id` reference cleanup run. Templates, `schema-mapper.ts`, stored `02-schema/schema.json`, and `client.expert_name`/`expert_title` in the config schema all stay untouched. Existing networks repin to the new renderer version and rebuild. Pooled and pre-strip pinned sites keep shipping the client author until they are rebuilt on the new version; say that in the leaf instead of implying the fix reaches them.

Reason: it is the only option that reaches existing networks without breaking their update replans, and the machinery already exists at that exact point (fill, drop a node, strip references to removed `@id`s). It matches the drift-lock lesson (fix at the consumer) and the jsonld-slot-fill precedent, which shipped the same way and left producer side alone. Cost: one new frozen renderer version with re-recorded expectations and re-captured evidence, the same cost shape as that leaf; stored schema keeps carrying client tokens internally, where the destination does not reach because stored schema is not shipped; `expert_name`/`expert_title` become inert for shipped output but stay in config, mapper, SKILL step 5, and tests.

### Rejected

- Planner stops binding for new networks plus renderer for existing ones. To change stored bytes for new networks only, the planner or mapper needs a fresh-vs-existing branch, and the system then runs two implementations of one rule forever, because old stored payloads never expire and the renderer strip can never be retired. The only gain is cleaner internal files nobody ships. Two owners is exactly how producer and audit ended up enforcing opposite shapes here.
- A drift-check exception letting the planner rewrite these fields. This adds a field-ignoring comparison to a safety lock, with its own test surface and a permanent question about what else may hide inside the excepted nodes. It repairs stored files, which is not the destination, and existing networks still need a rebuild to change shipped output. Highest cost, slowest, and it weakens a lock other charts rely on.

### Evidence

- `[code]` `network-plan.ts` `checkDrift` canonically compares every snapshot page entry in `02-schema/schema.json` and halts `PLAN_DRIFT` on any change, so any template or mapper change breaks update replans and cannot repair stored payloads. Inspected 2026-10-29.
- `[code]` `site-dist.ts` `fillSchemaPayload` already walks each page payload, fills or drops nodes, collects removed `@id`s, and strips references to them, called from `collectSources` on the package path only. `render-sites.ts`: `RENDERER_VERSION` 1.13.2, `PACKAGE_MIN_RENDERER` 1.12.0. Inspected 2026-10-29.
- `[code]` Closed leaf `issues/closed/satellite-content-output/jsonld-slot-fill/` shipped exactly this shape: renderer-side transform in `fillSchemaPayload`, `RENDERER_VERSION` bump, frozen bundle plus expectations, audit refusal on built output, no template, mapper, network-plan, or stored-schema edits.
- `[code]` `grep` over `arch-discover-page-schema/templates/`, 2026-10-29: `{{client.` tokens appear only in the two local_qa templates, so a type-keyed strip has a small, known surface.

### Pitfalls

- P1: Sites pinned below the strip version keep leaking indefinitely after the leaf closes. Removes it: the Q3 audit halt names the site, page, field, and the version to repin to. The outcome is reached per site on rebuild, never globally at merge.
- P2: Producer text still instructs client binding (`arch-discover-page-schema` SKILL step 5), so a future reader believes shipped schema carries an expert author. Removes it: downstream-contract doc lines in the discover and render skills stating the renderer strips author, `Answer.url`, and `#answer-author` from local_qa payloads, following the slot-fill doc pattern. Step 5's stored behavior itself does not change.
- P3: Someone later "cleans up" the now-inert expert fields in config and mapper, changes stored bytes, and breaks every existing network's replan. Removes it: the doc lines in P2 name the fields as retained because stored schema is drift-locked, so the cleanup impulse meets the reason first.

### Not asked

- N1: What signal ever retires the renderer strip and lets the producer stop binding? Without a named trigger (for example, `PACKAGE_MIN_RENDERER` rising past every pre-fix stored schema, which frozen renderers make hard to prove), stored schema carries the client expert forever. My position: accept that and say so; do not promise a cleanup phase nobody can verify.

## Q3. What the network audit checks instead

### Pick

Replace the author-type check inside `networkQAChecks` with three exact refusals on built local_qa pages, all renderer versions, package and pooled alike:

1. An `Answer` node with an `author` or a `url` property.
2. A node whose `@id` ends `#answer-author`, on any local_qa page kind (today's collector reads only `question_detail`, so the about page needs covering).
3. Any `url`, `sameAs`, or `@id` value in a local_qa JSON-LD graph whose host equals the `client.primary_site` host.

One new halt replaces `ANSWER_AUTHOR_SHAPE_INCONSISTENT`, naming site, page, field, offending value, and the strip renderer version as the repair. `checkDilutorProvenance` in the same function is untouched.

Reason: identity leaks travel through authorship claims and URL-bearing fields, not through nouns in prose. Rules 1 and 2 check exactly what Q1 decided, so audit and renderer state the same rule in the same terms. Rule 3 is the recurrence guard: any future template that rebinds the client site into a local_qa graph through any node type halts, while answer text, question text, and descriptions that merely mention the client never false-positive. Reading built `dist` keeps stored-schema state irrelevant, which is what makes the renderer-only pick in Q2 safe. Cost: a host comparison and a walk over URL fields in graphs the audit already parses, plus the collector widening from `question_detail` to all local_qa pages for rule 2 and 3.

### Rejected

- Refuse built JSON-LD carrying the client name or expert name as strings anywhere. `Answer.text` is filled from page body copy `[code]`, and satellite copy legitimately mentions the client; question and description fields are prose too. Names can also be common words. A name scan cannot separate an identity claim from a mention, so it produces false halts on correct sites and trains operators to route around the audit. The only name-bearing identity channel was a Person-shaped author, and rules 1 and 2 already close every place it can sit in local_qa graphs.
- Refuse an answer author that is not the site's publisher. This requires an author to exist, which contradicts Q1, and spends audit logic parsing `@id`-only authors to protect a property with no eligibility value.
- Delete the check only. Then the destination's second half ("the network audit checks the same rule") is unmet, pooled and pinned sites leak with no signal, and a future renderer rewrite that drops the strip re-ships the bug silently. The audit is the only component that sees what actually shipped.

### Evidence

- `[code]` `audit-core.ts` `networkQAChecks` and `answerAuthorTypes`, inspected 2026-10-29: the audit already selects local_qa sites from config, reads built `question_detail` HTML, parses JSON-LD, and walks `QAPage` nodes. The change swaps the expectation inside machinery that exists; the only widening is page-kind coverage.
- `[code]` `fillSchemaPayload`: `acceptedAnswer.text` is filled from the page body text, confirming body prose, client mentions included, lands inside the JSON-LD the string scan would search.
- `[code]` `templates/review-provider.json` legitimately emits a provider `url` from `provider.website`, and the client can be a reviewed provider on review sites. That is a different site type and the reason rule 3 must stay scoped to local_qa, where `[code]` no template has a legitimate client-host carrier left after Q1.
- `[code]` Precedent from jsonld-slot-fill: the audit-side refusal on built output names the repin version, which is the same pressure Q2 P1 needs.

### Pitfalls

- P1: The halt fires network-wide the day the audit changes, including sites that have not rebuilt yet, and reads as a regression. Removes it: that is the intended pressure, but the halt text must name the repin-and-rebuild repair, and the leaf should state that mixed-version networks halt until their local_qa sites are rebuilt. A version gate that skips old pins would remove the pitfall and the point.
- P2: Host matching done as substring or string-prefix compares `client.example.com.evil.com` or misses a `www.` variant. Removes it: parse each candidate as a URL, compare parsed hosts, and treat a value that fails to parse under `url`/`sameAs`/`@id` as its own refusal rather than a pass. `[pract]`
- P3: Rule 3 widened beyond local_qa in implementation enthusiasm halts review sites carrying the client as a reviewed provider. Removes it: the local_qa site selection already in `networkQAChecks` bounds all three rules; keep them inside it.

### Not asked

- N1: Should rule 3's host ban also cover the other satellite site types, since no non-review template binds client tokens today? My position: no. The review carve-out would need an exception list from day one, and a rule with a standing exception is weaker than a narrow rule with none. If another site type ever gains a client token, that template change is the place to refuse it.
