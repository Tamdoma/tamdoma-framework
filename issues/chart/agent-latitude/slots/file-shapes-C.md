# File shapes, blind notes slot C

Code at main 1f2201dea, read 2026-10-16.

# Q1 How a program checks a shared file

## Pick

Merged X1, made concrete on `04-content/link-plan.json` — the pilot segment's spine. Writers: `arch-plan-satellite-network/scripts/network-plan.ts:287,1141` today, plus the legacy skill-body writer `write-network-link-plan/process.md:13-17`. Readers in the pilot: `write-satellite-content/scripts/prepare-briefs.ts:242`, `finalize-network.ts:385`, `verify-network.ts:299`, all `JSON.parse(...) as <hand type>` today.

The writer skill publishes one module, `arch-plan-satellite-network/scripts/lib/link-plan-shape.ts` (the arch skill is the live writer; the legacy skill is a second writer of the same file and imports the same module for its writes, or its remaining write path is retired — one module either way). It exports exactly three things:

1. `linkPlanSchema`, re-exported from the existing `arch-plan-satellite-network/schemas/link-plan.schema.json` (the 0.2.0 copy; the duplicate in `write-network-link-plan/link-plan.schema.json` is deleted in the same change). Compile once with `Ajv2020` + `ajv-formats`, the repo pattern (`_shared/libraries/atomic-write/index.ts:3-8`), selecting nothing by hand: one schema, one draft.
2. `parseLinkPlan(text, path)` returning the typed document or throwing one named error carrying path, the ajv errors, and the schema's identity. Readers do not get the raw document; they get the queries below. This is what makes the wrong-field read unrepresentable rather than checked-for: there is no `doc.urls` to write against a file whose type has no `urls`.
3. The queries the current readers actually make, e.g. `pagesForSite(plan, siteId, { requireNonEmpty })` and `dilutorUrlsForPage(plan, page)`. A query whose caller declares it needs items throws `EMPTY_WHEN_EXPECTED` (name for the plan) when the filtered set is empty.

"Expected items, found none" therefore fails without any format rule: it is not a schema property (an empty `pages[]` is a structurally valid plan), it is the reader's own stated need at its call site. `prepare-briefs` cannot write briefs for a site with no pages, so it asks with `requireNonEmpty` and the load throws before any brief is written; a reader that can legitimately proceed with zero (a reporting count) does not pass the flag and gets `[]`. The #184 mechanism dies twice over: the hand-written `DilutorManifest { urls }` type cannot be expressed against the writer's type, and had it been, the empty result would have thrown instead of filtering to a silent pass (`test-audit-satellite-network/scripts/audit-core.ts:1091-1092` is the pattern being made impossible: `(dilutors.urls || []).filter(...)`).

Versioning follows the tolerant-reader half of the merged evidence, not the strict half: the allocator already lives with two plan versions (`link-allocator.ts:54,85` types 0.1.0 and 0.2.0), so the loader accepts every `schema_version` the writer has shipped and normalizes to the current type, and writers only ever emit current. Both live schemas are `additionalProperties: false` throughout (checked today), which is correct at the writer's own validation and wrong as a reader posture across versions: the loader validates against the version the file declares, not against today's.

What happens to declaration pairing for this file: it is deleted, not satisfied. No `reads:` entry in the three reader subroutines, no `outputs_written` `schema:` entry to pair with, no contracts-verify seed row. The pairing is replaced by an import edge the typechecker already verifies (`skills:typecheck` enumerates files, `package.json:180`; the new module is added to that list, which is the entire static check). If the writer changes the shape, readers fail to compile or fail at load with the schema named — both are the defect surfacing at the right address.

Defect prevented: silent wrong-shape reads (the #184 class). Valid variation it must accept: a 0.1.0 plan written by the legacy skill, read after the arch writer moved to 0.2.0 (the two-type precedent in `link-allocator.ts`), and unknown extra keys inside a declared version's tolerance — normalization, not rejection, for anything the queries do not use (consumer-driven contracts' actual lesson, Robinson/Pact as merged). Removal: if in the pilot window the loader's queries keep needing escape hatches back to the raw document (say two or more pilot readers cannot express their need as a query), the module is the wrong abstraction; fall back to parse-only (typed document, no query layer) and keep the empty-check at call sites — still no declarations.

## Rejected options

- Keep 1a pairing and add the loader underneath it: two contracts for one file (frontmatter pairing plus import), so the next drift is between the import and the declaration instead of between writer and reader. The stock grows; the failure mode stays.
- A shared validate command as the script-reader mechanism (reads-coverage 2a's command, kept for prose): a subprocess per load, JSON in and out, and the reader still hand-types the result on its side of the boundary — the exact seam where `urls` was invented. Commands are for agents; linked code is for programs.
- Generate the declarations from the module so pairing still works: keeps the paperwork synchronized by machine. If a machine can derive the declaration, the declaration carries no information the import does not; it is a mirror maintained for a checker, and mirrors are how we got 61 vendored schema copies (reads-coverage Count).
- Schema-only validation at write time (writer validates, readers trust): the writer in the pilot is not the last writer — `finalize-network.ts` modifies the sibling file, hand edits and older writers exist — and trust-on-write is precisely what let a decade of wrong-shape files reach a reader that filtered to empty.

## Evidence

- practitioner (repo code) · `write-satellite-content/scripts/prepare-briefs.ts:241-244` reads sitemap, link-plan and persona as three unchecked casts (`readJson<LinkPlanDoc>` etc.) in consecutive lines; `verify-network.ts:299,939` and `finalize-network.ts:385` repeat the pattern for the same file. Hand-typing at every reader is the current system, not an aberration in the audit skill.
- practitioner (repo code) · `arch-plan-satellite-network/scripts/link-allocator.ts:12-13,117` already compiles both link-plan schemas with Ajv2020 and loads the writer-side dilutors schema from the other skill's directory (`dilutorSkillDir`). Cross-skill schema import and load-time validation are working precedents inside the pilot chain today; the pick generalizes them and removes the second copy.
- practitioner (repo code) · `write-satellite-content/scripts/finalize-network.ts:60` and `assemble-page.ts:69-70` already ajv-validate `weave-manifest.json` against the writer skill's own schema at load — the pilot's second file proves the pattern inside the same workflow, intra-skill. Q1 extends it across the boundary.
- operator (seed) · #184 · the reader's filter over an absent key returned empty and the gate passed on all ten sites. Both halves (wrong field, empty-is-pass) are addressed structurally above, not by a rule about emptiness.

## Pitfalls and what removes each

P1. The loader becomes a back-door registry: writers start exporting parse functions for files nobody else reads, just in case. Removed by the admission rule in Q3 — a shape module is created only when a second skill's code actually loads the file (the pilot file list), never speculatively.
P2. Cross-skill import cycles (reader imports writer's lib, writer imports a shared lib that imports reader types). Removed by the module's contents being schema + types + pure queries only — no imports from the writer's runtime code — the same discipline `contracts.ts` already lives under in deploy.
P3. The loader grows a second career as a business-logic library (allocation rules creeping into queries). Removed by the boundary in the pick: queries select and project, they never decide; allocation stays in `link-allocator.ts`.

## Question I would ask

When the writer is an agent following prose (the legacy write-network-link-plan has no scripts at all — `scripts/` is empty, the write is process step 13), who runs the writer-side half of this — does the shape module need a writer-side validate entry the prose can call (a real script the skill gains), or is reader-side load validation alone the contract for agent-written files?

# Q2 Markdown and HTML read by an agent

## Pick

Distinguish records wearing markdown from prose, because the count's 18 "markdown or other" files are mostly the first kind in disguise.

- **Structured records in a markdown file** get the Q1 treatment at the only moment it is free: the writer validates its own output with a script it owns, before the step completes. `voc/research.md` is the working example and it already works this way: the file is YAML-structured records (scope, built, sources_tried, entries with fixed fields), `write-research-voc/scripts/check-voc-research.ts:1-12` validates it in `save-research` before save, with exit 0 distinguishing `usable` (≥1 entry) from `empty` (no entries, every source tried carries a reason) — the "expected items, found none" semantics, already shipped, at write time. Downstream agents (`write-draft-landing-copy` synthesis reads it as evidence) need nothing added: no reads declaration, no schema, no re-validation. What they need is already in the file: scope, built date, and per-entry source URLs, so a reading agent can judge freshness and provenance itself. Rule: an agent-read file that carries records must carry its scope and date at the top and be validated by its writer; that header is a writer convention, not a checked format.
- **True prose and HTML deliverables** (briefs, research narrative, rendered pages an agent reviews): nothing mechanical beyond what admission already gives (exists, non-empty, the path the handoff named). Quality is the reviewing agent's job with the text in front of it; a heading or section checklist is format-checking of exactly the kind the operator's Function-over-form principle excludes, and it has a known failure mode already in the lessons: checks keyed to specific sentences going stale while the content is fine (`learnings/LESSONS.md` 2026-09-26 doc-gate entry).
- **Machine-consumed fragments inside markdown** (frontmatter a script parses, an embedded JSON block) are data files for Q1 purposes: the fragment gets the writer's parser/validator, the surrounding prose gets nothing.

Defect prevented: an agent building copy on a research file with zero entries or invented quotes. The writer-side checker already refuses invented quotes by construction (it validates fields exist; truth of a quote stays judgment — no mechanism in any option changes that, and pretending otherwise is how format checks oversell). Valid variation it must accept: an honestly empty research file (`empty` exit) and any narrative structure the writer chose. Removal: the writer-side checker is one script owned by one skill; if the file becomes program-read later, it graduates to Q1's loader and the checker folds into it.

## Rejected options

- A schema (JSON or heading grammar) for markdown deliverables, checked at read: taxes every prose variation, ratifies today's headings as law, and still cannot tell whether the research is *good* — the only question that matters downstream. The voc file shows the line precisely: its records are checked, its narrative is not, and both live in one file.
- The shared validate command for agent readers (reads-coverage 2a's prose mechanism): right tool for data files, wrong ritual for prose; an agent that has the text in context gains nothing from a subprocess restating that the text parses, and the merged notes already concede the body scan only proves a call is written, not run.
- Provenance frontmatter as a checked format (required keys, date formats): the header earns its keep by being read, not validated; the moment a date *format* blocks a delivery we have rebuilt the disease on the file class least able to bear it.

## Evidence

- practitioner (repo code) · `write-research-voc/scripts/check-voc-research.ts:1-50` and `subroutines/finalize/save-research.md:12-15` · the writer validates structure before save, exit codes distinguish usable from legitimately empty, and the subroutine forbids inventing a quote or URL to pass — writer-side, once, no reader ceremony. This is the strongest existing pattern for agent-read structured files and it predates the chart.
- practitioner (repo code) · readers of `voc/research.md` span 11 skills by the count (e.g. `write-draft-landing-copy/subroutines/prep/voc-research-synthesis.md`, `write-content/kit/contracts.md`), all agent-prose consumptions: synthesis, phrase extraction, evidence. None parses it in a script today (grep over reader scripts, 2026-10-16), so no reader-side machine check has a surface to attach to.
- lock · operator standing principle 2 (Function over form, in the brief) · strict format only where text runs literally as written. Prose a model reads for meaning is the canonical negative case.

## Pitfalls and what removes each

P1. "Structured in disguise" becomes a loophole: a writer calls records prose to dodge the writer-side check. Removed by the test being mechanical — if entries repeat with named fields, it is records, whichever extension the file carries — and by the pilot's outcome set including one such file judged in review.
P2. Writer-side checks multiply bespoke validators per skill. Bounded by keeping them where they already are (the voc pattern is one script in the owning skill, run by its own finalize subroutine); a second skill wanting the same shape imports the writer's checker or links its save step to it rather than copying rules.

## Question I would ask

Does any markdown file in the 18 get *parsed by a script* today (frontmatter keys read by code, tables scraped)? Those fragments belong to Q1 and the count did not separate them; one grep over the named files' readers settles the size of the gray zone before the rule is written.

# Q3 Which files move first, and the undeclared 28

## Pick

Move in reader-count order inside the pilot boundary first, then by the Count's confirmed list; the undeclared files enter by the same door as everything else, with no separate first pass and no grace:

1. **Pilot files first** (with the pilot): link-plan.json, dilutors.json (coordinated with satellite-deploy-truth per pilot Taken 2a — shape module and loader here, probing behavior there; if that chart lands its reader fix first, the pilot adopts its reader as the loader's first consumer instead of writing a second), then weave-manifest.json. Weave-manifest is intra-skill today but its schema is parsed in three places inside one skill (`finalize-network.ts:60`, `assemble-page.ts:69`, `verify-network.ts:92`) — consolidating it is the cheapest possible proof that the loader pattern pays before any cross-skill argument.
2. **Then the Count's confirmed cross-skill JSON/YAML files, in reader-count order** (persona.json, sitemap.json, chrome.json and peers), each as one writer-module-plus-readers leaf at its owning chart's pace, not as one migration sweep. A file graduates when a reader in another skill actually loads it with code; the 25-file confirmed list is the queue.
3. **The ~28 neither-side-declares files** get no amnesty and no archaeology project: they are simply the tail of the same queue, ordered by the reader counts the Count already produced (persona/sitemap/chrome/tokens/weave-manifest at 3–7 satellite readers each head it). "Neither side declares" stops mattering once declarations are not the mechanism: a file enters scope the day a reader imports its writer's loader, and the writer publishes the loader when its file reaches the top of the queue. Until then those files are exactly as checked as they are today — by behavior tests at their owning charts — which is the honest status quo, not a new hole.
4. **Everything else waits for the pilot result.** Remaining declared-but-unread outputs never get schemas. Markdown/other files: only the records-in-markdown rule from Q2, applied when a writer next touches the file. The standing catch for a *new* cross-skill file is not a scan; it is that the reader's author must import something to parse it, and code review (slot B, with the pilot's examples in front of it) is where "use the writer's loader" is a one-line finding. If the pilot fails, none of this queue moves and reads-coverage's taken scan is what we fall back to discussing — not a parallel mechanism kept warm.

Defect prevented by the order: the pilot's files are the only ones with a proven silent escape and a live second writer, so the mechanism is tested against both complications (multi-writer, duplicated schema) before it is asked to generalize. Valid variation: a counted file whose only readers are agents never enters the queue at all. Removal: the queue itself dies when the pilot gate says stop; nothing built before that point (three loaders) becomes harmful.

## Rejected options

- Big-bang migration of all 43 confirmed files before the pilot reports: spends the migration budget at the moment of maximum ignorance and makes the pilot's before/after unreadable — every later number is contaminated by simultaneous change.
- Undeclared files first because they are "riskiest": unknown readership is not the same as unguarded readership; several (persona, sitemap) are read by many skills precisely because they are stable, boring, and shaped by their writers' own code paths. Risk ranking by confirmed silent failures puts dilutors first and it is not close.
- A standing completeness rule ("every shared file must have a loader by date X") with findings for the rest: recreates the declaration stock under a new name, which is the loop the systems review was called to break.

## Evidence

- practitioner (counts, reads-coverage Count at 1f2201dea) · 43 confirmed cross-skill files (25 JSON/YAML, 18 markdown/other), ~36 writing units to promote, 9 multi-writer files, both-sides-silent ≈28 names with persona/sitemap/chrome/tokens/weave-manifest read by 3–7 satellite skills each. The queue order above is that list read by reader count within the pilot boundary first.
- lock · pilot Taken 2a/3a · the pilot is frozen-input, paired, and explicitly stops before photo gate, build and deploy; dilutors shape changes are agreed with satellite-deploy-truth first. Any sequencing that needs a live network run to learn anything contradicts the taken pilot design, which is why the file order must be decidable from records alone.
- lock · systems-review 2a · the Count "stays as the migration list" — a list, not a deadline. Treating it as the queue respects the lock; treating it as a first-pass obligation re-litigates reads-coverage 3a's sizing choice under a new name.

## Pitfalls and what removes each

P1. The pilot files are also satellite-deploy-truth's live fix surface, so two charts edit `audit-core.ts`'s reading shape in the same season. Removed by the coordination the pilot Taken already requires, made concrete: satellite-deploy-truth lands its reader fix against the writer's existing schema file first (it needs no loader to read `pages[].dilutors[]`), and the pilot's loader then replaces that hand-rolled parse as a refactor with its behavior tests unchanged — sequence stated in the pilot leaf, not discovered in a merge conflict.
P2. Queue order by reader count rewards satellite files forever (the same four skills read everything). Removed by capping the queue work at the pilot boundary until the gate: after widening, ordering is by *new* cross-skill reads as they appear in review, not by re-sorting the whole Count annually.

## Question I would ask

The Count's 47 script-read names with no seed (the both-silent pool) were found by mention, not by confirmed load. Before any of them is queued, who confirms a name is a real cross-skill load rather than a fixture or a same-skill path — the pilot's outcome-set run, or a one-off human pass over the 47 — and is that confirmation allowed to use the same scan the taken work refuses to keep standing?
