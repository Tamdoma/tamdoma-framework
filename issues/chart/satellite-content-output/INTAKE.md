# Intake: satellite-content-output

## Scope

framework, autopilot pass of 2026-10-29 over the 26 open reports, split at the opening map (A's pick 1a). This chart: #474 #475 #477 #478 #487; recorded only: #434. #434 already appears in the handed-off satellite-design-lane intake, recorded off route there; the operator named all 26 open reports, so it is taken again here, recorded only, and never placed in leaf sources.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#474
- GitHub: Tamdoma/tamdoma-framework#475
- GitHub: Tamdoma/tamdoma-framework#477
- GitHub: Tamdoma/tamdoma-framework#478
- GitHub: Tamdoma/tamdoma-framework#487
- GitHub: Tamdoma/tamdoma-framework#434
- Operator: door pane wA:pMT, 2026-10-29T07:14Z

## Source: Tamdoma/tamdoma-framework#474

# Every satellite contact page names the "Formspark form service" in its copy, one repeated idea that names the form vendor

Source: Tamdoma/tamdoma-framework#474
URL: https://github.com/Tamdoma/tamdoma-framework/issues/474

Origin repo: MDConsultingNY/see-beyond-beauty

Unverified intake.

## Observation

All five sbb-scarsdale-ny-2026-q4 contact pages carry a sentence telling the reader that the form sends their text to the editors "through the Formspark form service" and collects nothing else, for example site-5: "The form passes your typed text to the editors through the Formspark form service. It collects nothing else." The operator asked for it to be removed everywhere: it does not belong on the page, and the same idea on every site is a fingerprint.

## Location

Satellite content writing (write-satellite-batch / write-satellite-content) for contact pages. `04-content/contact-form.json` holds `{"provider":"formspark",…}`. The contact bodies are `04-content/bodies/<contact-slug>.body.md` on each site.

## Reproduction

Write content for a satellite network with Formspark contact forms and read the contact bodies. Frequency: 5 of 5 sites in this network.

## Expected behavior

Contact copy does not name the form provider and does not repeat a privacy line across sites.

## Urgency

It shows on every site. Workaround: delete the sentence by hand and rebind the body hashes through content-review and the photo gate.

## Suspected cause

No supported hypothesis. The provider name reaches the writers somewhere (contact-form.json, the brief or a kit rule). A grep of the write-satellite-* skills found no "Formspark" text. Evidence needed next: the contact brief/spec inputs the writer saw.
Whose view: both.
Files read: consumer copies installed by the snapshot updater (not the destination source): the 5 contact bodies, contact-form.json, grep of .claude/skills/write-satellite-*.
Not inspected: the contact brief files under 04-content/briefs.
Related reports: none found. Searched "Formspark form service", state all, limit 5.

## Source: Tamdoma/tamdoma-framework#475

# Every satellite site labels its about page "About" because the chrome label rule exempts short conventional labels from the cross-site repeat check

Source: Tamdoma/tamdoma-framework#475
URL: https://github.com/Tamdoma/tamdoma-framework/issues/475

Origin repo: MDConsultingNY/see-beyond-beauty

Unverified intake.

## Observation

All five sbb-scarsdale-ny-2026-q4 sites label the about page "About" in the header nav (`04-content/chrome.json` nav_labels), and each package footer repeats "About". The operator wants these labels to differ ("About us", etc.) so the fingerprint is harder to spot.

## Location

`.claude/skills/write-satellite-content/subroutines/shared/chrome-copy-instruction.md`, Label rules: "No string of 4 or more words may repeat across any site pair; short conventional labels under 4 words are exempt."

## Reproduction

Write chrome copy for any satellite network and compare the about labels. Frequency: 5 of 5 sites.

## Expected behavior

Short labels such as the about, contact and menu labels vary across a network's sites.

## Urgency

Low on its own. Combined with the identical "Menu" toggle it adds to the visible footprint. Workaround: hand-edit nav_labels and the package footers.

## Suspected cause

Supported hypothesis: the exemption lets every writer pick the conventional "About", and no network-level check compares short chrome labels.
Whose view: both.
Files read: consumer copies installed by the snapshot updater (not the destination source): chrome.json for site-1..site-5, chrome-copy-instruction.md.
Not inspected: the chrome verify script.
Related reports: #79 (closed, identical boilerplate chrome strings across the network). Searched "nav label About", state all, limit 5.

## Source: Tamdoma/tamdoma-framework#477

# Satellite bodies keep template part names as headings ("Short answer", "Diagnostic context", "Verdict") because the assemble-page part-label check only matches headings that start with "The"

Source: Tamdoma/tamdoma-framework#477
URL: https://github.com/Tamdoma/tamdoma-framework/issues/477

Origin repo: MDConsultingNY/dr-v-wellness

Unverified intake.

## Observation

Linux, blueprint `satellite-network-v2`, network `dr-v-wellness-2026-q4`, 10 sites, 219 pages, step `content-verify`. Every page had already passed `assemble-page.ts`, yet 388 body headings on 173 pages exactly matched a page-kind part label once a leading "the" was dropped. Most common: "Next steps" 72, "Short answer" 64, "Expert note" 60, "Diagnostic context" 38, "Verdict" 35, "Conclusion" 35, "Pros and cons" 21, "Methodology note" 12, "Expert guidance" 12, plus "Intro", "Ranked list", "Entry blurbs", "Comparison table", "Row commentary", "Pricing note", "Service area context" and "Local proof". Another 34 were near-labels ("Next step" 27, "Footer" 7 on home pages). Every site was affected. The verify judgment pass flagged only the most obvious ones ("Geo intro", "Topic intro"). It accepted the rest as conventional labels.

A direct probe of the check's normalizer, which is `normalizeLabel` copied from `assemble-page.ts:246`:

```
Diagnostic context     => matches "the diagnostic context"? false
The diagnostic context => true
Short answer           => false
```

**Fix applied on our end (operator workaround):**
- We renamed all 422 headings to page-specific reader headings and ran `assemble-page.ts` on all 173 pages. All returned ASSEMBLY_OK.
- That rename exposed a second conflict. Renaming "Methodology note" to "How we ranked testosterone test clinics" failed assembly with `methodology_note_missing` on 10 topn_list/comparison pages. `assertMethodologyNote` (`content-weaver-contract.ts:1221-1225`) requires the literal word "methodology" somewhere in the body. On those pages the part-label heading was the only place it appeared.
- We put the word back into page-specific headings ("Testosterone test clinic methodology"), and all 10 then assembled OK.

## Location

- `.claude/skills/write-satellite-content/scripts/assemble-page.ts:243-248` (`normalizeLabel`) and `:389-399` (part_label_heading check)
- `.claude/skills/write-satellite-content/scripts/page-kind-parts.ts` (`PART_LABELS`, every label stored as "the …")
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts:1221-1225` (`assertMethodologyNote`)
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-*.md` ("Every `##` heading you write is written for the reader… never placeholder or field names")

## Reproduction

1. Write a question_detail body with `## Short answer` / `## Diagnostic context` / `## Next steps` / `## Expert note`.
2. Run `bun .claude/skills/write-satellite-content/scripts/assemble-page.ts <brief> <body>`. It returns ASSEMBLY_OK.
3. Change one heading to `## The short answer` and it reports `part_label_heading`.

This was seen on 173 of 219 pages in one network.

## Expected behavior

A heading equal to a part label is refused whether or not it starts with "The". Assembly does not require text that only a part-label heading naturally supplies.

## Urgency

Every satellite site ships template part names as headings, and identical headings repeat across all sites of a network. That leaves a cross-site fingerprint, and the writer rule is broken without detection. The workaround is to hand-rename the headings after writing, as above, which took 422 edits in this network. Rewriting is lost on any later re-write.

## Suspected cause

**Main condition:**
- `PART_LABELS` stores labels with a leading article ("the short answer").
- `normalizeLabel` lowercases and strips punctuation but keeps "the".
- So the set lookup at `assemble-page.ts:396` only matches headings that also start with "The". Writers almost always drop the article.
- The code comment at `:245` ("'## The Verdict' and 'the verdict' are the same internal part name") shows that only the article-present form was considered.
- Labels without an article ("what the site offers", "who writes it") are unaffected.

**Contributing condition:** `assertMethodologyNote` needs the word "methodology" in the body. That rewards writing the part label "Methodology note" as a heading, so a stricter heading check would refuse the same text this check relies on.

**Pattern:**
- The page-kind templates list "the short answer (heading plus prose)" and so on.
- Writers turn each part label into the heading, and the only deterministic guard misses that form.

Whose view: agent, confirmed by the operator's decision to rename.

Files read: the installed copies (release 7427df845) of `assemble-page.ts`, `page-kind-parts.ts`, `content-weaver-contract.ts`, `page-kind-question_detail.md`, `page-kind-geo_cluster.md`, `page-kind-contact.md` and `page-kind-topn_list.md`, plus `_shared/libraries/ranked-list.ts`. These are installed copies, not the destination source.

Not inspected: whether `verify-network.ts` or the audit has its own heading-label check, and the upstream test that keeps `PART_LABELS` in sync with the templates.

Related reports:
- Tamdoma/tamdoma-framework#408: closed. Topic_hub part-name headings. Its fix appears to be this check, so this is a gap in that fix and a different defect.
- Tamdoma/tamdoma-framework#400: audit does not flag repeated headings. Related symptom, different mechanism.

Searched Tamdoma/tamdoma-framework, all states, queries "part_label_heading", "placeholder headings", "part label heading" and "normalizeLabel assemble-page", limit 10, plus @me reports since 2026-10-26.

## Source: Tamdoma/tamdoma-framework#478

# Satellite sitemap titles a hyphenless pool slug as one word ("contactus" becomes "Contactus"), and the title reaches the rendered contact page h1 and <title>

Source: Tamdoma/tamdoma-framework#478
URL: https://github.com/Tamdoma/tamdoma-framework/issues/478

Origin repo: MDConsultingNY/sun-aesthetic-clinic

Unverified intake.

## Observation

In network `sun-aesthetic-2026-q4`, site-4's contact page shows the title "Contactus" in its h1 and `<title>`. The `network-review-verify` gate (round r9) halted `PAGE_CONTENT_REPAIR_REQUIRED` on site-4 `/contactus` because of it.

The slug `contactus` came from the contact slug pool at `seo/satellite-network/sun-aesthetic-2026-q4/00-network/pools/slug-pools/contact/default.json:9`, which took it from `https://www.utahfacialplastics.com/contactus/`. The same "Contactus" value appears in:
- `site-4/03-ia/sitemap.json` `display_title` (line 197)
- `site-4/02-schema/schema.json` `name`
- `site-4/04-content/briefs/contactus.json` `title`
- `site-4/04-content/pages/contactus.md` front matter `title`

## Location

satellite-network-v2 blueprint, network-plan sitemap generation: `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts`. The bad title surfaced at `network-review-verify`.

## Reproduction

1. A contact slug pool holds a real-world slug with no hyphen, such as `contactus`.
2. A site draws that slug, and the page has no picked record title, question or topic name.
3. Run network-plan, then build and render the site. The page title shows as "Contactus".

Seen once, on site-4 of this network.

## Expected behavior

The contact page gets a readable title such as "Contact Us", or the bad title is caught at a phase the workflow can still repair.

## Urgency

The network is blocked at network-review-verify, before the human gate. The only workaround is for the operator to hand-edit the planned sitemap, schema and page title outside the phase that owns those files.

## Suspected cause

- `generate-sitemap.ts:651-657` sets `display_title` to `pickedRecord?.title ?? questionRecord?.question ?? topicName ?? titleize(rawSlug)` for every page kind except provider_review, service_city and geo_cluster.
- `titleize` at `:211` splits only on `-` and capitalizes each part. A hyphenless compound slug from a real-world pool therefore becomes one capitalized non-word.
- Contributing condition: the sitemap belongs to network-plan, which is not a declared entry phase of satellite-network-v2. Once rendered review finds the title, the workflow has no route to repair it.
- Whose view: agent.
- Files read: `generate-sitemap.ts:205-215` and `:645-660`, the pool file above, and the five site-4 artifacts listed in Observation.
- Not inspected: whether other page kinds in other networks already carry hyphenless pool slugs, and whether any check before rendered review looks at whether `display_title` is a real word.
- Related reports: Tamdoma/tamdoma-framework#327 (closed). It reports provider_review titles built from slugs, which is a different page kind, and its fix did not cover this fallback. Searches run on Tamdoma/tamdoma-framework, all states: "titleize display_title" (limit 10), "generate-sitemap title slug" (limit 10), and the filing account's reports since 2026-10-26 (limit 20). No covering report found.

## Source: Tamdoma/tamdoma-framework#487

# Satellite pages ship JSON-LD with unresolved content-weaver slot markers (e.g. "description":{"$ref":"content-weaver:contact_body"}) on almost every page, and network-build audit passes

Source: Tamdoma/tamdoma-framework#487
URL: https://github.com/Tamdoma/tamdoma-framework/issues/487

Origin repo: MDConsultingNY/sun-aesthetic-clinic

Unverified intake.

## Observation

Network `sun-aesthetic-2026-q4` had a passing network-build (handoff `20261029T120000__network-build`): all 10 sites passed their audit and the network comparison passed. The JSON-LD in the rendered pages still holds unresolved schema slot markers.

Example: `seo/satellite-network/sun-aesthetic-2026-q4/site-4/07-build/dist/contactus/index.html` contains `"description":{"$ref":"content-weaver:contact_body"}`.

Pages carrying a `content-weaver:` marker, per site (marked/total HTML):

| Site | Marked/total |
|---|---|
| site-1 | 14/16 |
| site-2 | 13/15 |
| site-3 | 13/15 |
| site-4 | 18/20 |
| site-5 | 13/15 |
| site-6 | 12/14 |
| site-7 | 16/18 |
| site-8 | 34/36 |
| site-9 | 42/44 |
| site-10 | 38/40 |

The dist from the previous commit had the same markers. site-1 and site-8 render on renderer 1.12.1, and the other 8 sites on 1.11.2.

## Location

satellite-network-v2 blueprint. The schema comes from `arch-discover-page-schema`, the content phases run `write-satellite-content`, and `network-build` runs `dev-render-satellite` and its per-site audit.

## Reproduction

1. Plan a satellite network so that `02-schema/schema.json` page payloads carry `{"$ref":"content-weaver:<slot>"}` markers.
2. Run the content phases and `network-build`.
3. Read the `application/ld+json` block in any built page under `07-build/dist/`.

Seen on every site of one network, and on both renderer versions.

## Expected behavior

Every `content-weaver:<slot>` marker is replaced with page text before render, as `.claude/skills/arch-discover-page-schema/process.md:55` states. A page that still carries a marker should fail a gate before deploy.

## Urgency

Every satellite page would deploy with JSON-LD fields whose values are objects instead of text, which search engines read as invalid structured data. The network is paused before review-prep until this is fixed. There is no workaround in the workflow, and hand-filling about 200 page payloads is not practical.

## Suspected cause

- The slot resolution step the contract gives to `write-satellite-content` appears to be missing:
  - `.claude/skills/arch-discover-page-schema/process.md:26` preserves every `{"$ref": "content-weaver:<slot>"}` marker verbatim.
  - `:55` (Downstream Contracts 1) says `write-satellite-content` resolves every marker listed in `slots.md`, which lists 18 slots.
  - A search of `.claude/skills/write-satellite-content/scripts` found no code that reads or replaces a `"$ref"` slot marker.
- Contributing condition, the renderer emits the payload verbatim:
  - `.claude/skills/dev-render-satellite/scripts/site-dist.ts:201-227` and `:358-365` read `02-schema/schema.json` `pages[slug].payload` and pass it on.
  - `.claude/skills/dev-render-satellite/scripts/render-page.ts:288-291` (`jsonLdBlock`) serializes the graph as it is.
- Contributing condition, no gate checks for markers: `process.md:55` Downstream Contracts 2 says `test-audit-satellite-network` validates slot membership, but a search of `.claude/skills/test-audit-satellite-network/scripts` found no `content-weaver` or slot check.
- Whose view: agent.
- Files read: `arch-discover-page-schema/process.md`, `arch-discover-page-schema/slots.md`, `dev-render-satellite/scripts/site-dist.ts`, `dev-render-satellite/scripts/render-page.ts`, and the site-4 contactus dist page.
- Not inspected: whether a resolver exists outside the three script folders searched, such as in a library under `_shared` or a subroutine run by an agent, and whether older networks shipped resolved JSON-LD. A resolver found elsewhere that writes into `schema.json` would disprove the missing-step part of this report.
- Related reports: none found. Searches run on Tamdoma/tamdoma-framework, all states: "content-weaver slot", "JSON-LD placeholder", "schema payload ref", "unresolved $ref" and "schema.json payload" (limit 8 each), and the filing account's reports since 2026-10-27 (limit 30). Tamdoma/tamdoma-framework#448 is a different unresolved-ref check in `check-extracted-entries`.

## Source: Tamdoma/tamdoma-framework#434

# Parallel design-satellite-homepage forks share the parent session scratchpad, and the orchestrator's scratch folder disappeared while they ran

Source: Tamdoma/tamdoma-framework#434
URL: https://github.com/Tamdoma/tamdoma-framework/issues/434

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

During `network-homepage-design` for network cvva-pbn-2026-q4, the orchestrator session kept a folder `o10/` in its Claude Code session scratchpad. It held backups of local renderer bundles, moved-aside site builds, old design logs and test output files. Five `design-satellite-homepage` site handoffs were then dispatched in parallel, as `context: fork`, `background: true` skills. When they returned, `o10/` and everything in it was gone. The scratchpad held only files the forks had written: `base.json`, `b.json`, `fonts.json`, `h.json`, `j.json`, `render.ts`, `s4-bodoni.json`, `s4-jost.json`, `shot-*.png` and a `shots/` folder of page screenshots. Which fork removed `o10/`, and with what command, was not captured.

## Location

Skill `design-satellite-homepage` (`context: fork`, `allowed-tools: [Read, Write, Bash]`), site-design route, dispatched 5 at a time from the network-homepage-design phase lane. The scratchpad is the per-session directory Claude Code gives the parent session. The forks wrote their own scratch files into it.

## Reproduction

1. Put files in the parent session's scratchpad.
2. Dispatch several design-satellite-homepage site handoffs in parallel.
3. After they return, list the scratchpad.

Seen once. A second batch of 5 forks ran afterwards, but nothing of the parent's was left in the scratchpad to lose.

## Expected behavior

Not provided.

## Urgency

The parent session's working files can be deleted without warning while forks run. Here it lost backups of local work: frozen renderer bundles that weren't needed in the end, plus old design logs. Workaround: keep nothing in the scratchpad while design forks run.

## Suspected cause

No supported hypothesis. The forks clearly share the parent's scratchpad, because their scratch files landed there. Neither the skill's subroutines nor `_shared/subroutines` contain scratch cleanup instructions. A grep for "scratch", "tmpdir" and "rm -rf" under design-satellite-homepage found none. The deletion may come from a fork's own end-of-task cleanup choice, or from harness behaviour. To decide, we'd need the fork transcripts for the 5 site-1 to site-5 dispatches, searched for a removal command on the scratchpad path.
Whose view: agent.
Files read: design-satellite-homepage SKILL.md and subroutines (grep only).
Not inspected: the fork transcripts.
Related reports: none found (Tamdoma/tamdoma-framework, query "scratchpad deleted fork", state all, limit 6).

## Source: operator 2026-10-29T07:14Z

"Ok, let's chart these all out. Be a systems thinker: see if there are redundant parts of the system that will reduce the amount of code, and not just stack new code so that the complexity is increased. Look at inputs and outputs and all types of feedback loops that make these issues continue happening and being reported. Use slot b and c consultants (active in this tab now in herdr), and use autopilot."

## Agent findings

Shared opening map (A, B, C, 2026-10-29, HEAD 4561e7959c): issues/chart/hook-budget/slots/map-merged.md, with map-A.md, map-B.md, map-C.md and the rebuttals map-rebuttal-B.md, map-rebuttal-C.md beside it.

Loops: planning metadata crosses an unfinished or incorrect conversion boundary (label normalization, missing schema resolution, slug-derived titles; B-R6); sameness safe harbors where writers converge (C). #478 live on the update path through recorded contact_slug (B-R1, X1). #474 vendor input not yet located; trace it before any rule (B-R3). #434 recorded only: no deleting actor identified, Write/Edit fork scratch already private (validate-fork-scratch.ts, 30eb2e894c), Bash is the stated gap.
