---
name: write-satellite-batch
description: Forked batch writer for write-satellite-content. Handles every unit named in a satellite content batch handoff, one page or dilutor choice per unit, with the parent's kit and only the unit and repair subroutines the batch actually carries. Runs assemble-page.ts over each page unit and fixes flagged paragraphs in-session. Invoke with the handoff path as the argument.
context: fork
agent: general-purpose
background: true
model: claude-sonnet-5-5
effort: high
allowed-tools: [Read, Write, Bash]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
output-type: log
batch:
  parent: write-satellite-content
  units:
    home: targeted/page-kind-home
    service: targeted/page-kind-service
    service_city: targeted/page-kind-service_city
    about: targeted/page-kind-about
    contact: targeted/page-kind-contact
    blog_post: targeted/page-kind-blog_post
    topn_list: targeted/page-kind-topn_list
    provider_review: targeted/page-kind-provider_review
    comparison: targeted/page-kind-comparison
    article: targeted/page-kind-article
    topic_hub: targeted/page-kind-topic_hub
    question_detail: targeted/page-kind-question_detail
    topic_cluster: targeted/page-kind-topic_cluster
    geo_cluster: targeted/page-kind-geo_cluster
    thank_you: targeted/page-kind-thank_you
    dilutor_choice: units/dilutor-choice
  repairs:
    paragraphs: targeted/repair-paragraphs
    links: targeted/repair-links
    review: targeted/repair-review
    chrome: targeted/repair-chrome
    display: targeted/repair-display
  reads:
    create: [spec_path]
    review: [spec_path, path]
    repair: [path, spec_path]
---

# Write Satellite Batch (forked)

Handoff path: $ARGUMENTS

## Handoff

```json
```


!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-satellite-batch "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-satellite-batch "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-satellite-batch "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-satellite-batch "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-satellite-batch "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-satellite-batch "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-satellite-batch "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-satellite-batch "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-satellite-batch "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-satellite-batch "$ARGUMENTS" --page 10`


## Work

Everything you need is above. The injected context carries the parent's quickref and one `## Subroutine:` section per distinct `unit_type` and `repair.kind` present in `work.items`. Do not read any file other than the paths named in `work.items`.

**Turn 1.** Read every path named by the `batch.reads` keys for each unit's mode in one message (one Read call per path, all in parallel). Mode per item: `repair` field present -> repair; `review_only: true` -> review; else create. Read string fields and every entry of list fields, skipping `null`. `path` is read only for review and repair units; for create units it is the future output, not an input.

**Then per unit**, until every unit is resolved:

- Page unit (not `dilutor_choice`, `chrome`, or `display`): write new prose for create, start from the published body at `path` and apply every idea in the brief's `update` block for review, or resolve every item in `repair.items` for repair. Follow the injected page subroutine and the brief at `spec_path`.

  In draft form, when the brief's `client_link.position` is `body`, place exactly one `[[BODY_LINK_HOST]]` sentinel where the writing brief's client-link rule allows it. If the injected subroutine says this kind never hosts a body link, record a refusal. Leave no sentinel for a refused link. For swap repairs, edit the already-published Markdown body without conversion or sentinels.

  Write the working body to `<site>/04-content/bodies/<slug>.body.md`, using the brief's `slug` and its `04-content` ancestor. Use that file as `body_path` for both commands below, not the published page at `path`.

  Write or update the draft at the unit's `evidence_path` per the injected `## Evidence draft fields` section. Include any revised `client_anchor_text` or refusal before hashing. The draft can omit the judgments and their hash until the command returns.

  A repair unit whose brief carries `topic_facts` and `topic_bindings` re-judges each fact the body states against its `topic_facts` excerpt record and writes the evidence draft's `topic_bindings` so it matches the repaired body.

  From the repo root, run:

  ```bash
  bun .claude/skills/write-satellite-content/scripts/assemble-page.ts hash-final-body <spec_path> <body_path> <evidence_path>
  ```

  The command uses the brief to select draft or swap mode. It injects a body client link only for a draft that calls for one and has not refused it. Judge every link in the returned `final_body`. Write those judgments and the returned `hash` (as `anchor_judgments_body_sha256`) to complete the draft before running assembly:

  ```bash
  bun .claude/skills/write-satellite-content/scripts/assemble-page.ts <spec_path> <body_path>
  ```

  `ASSEMBLY_OK` writes the page and stamps the final evidence. Never edit the final `evidence/` or `pages/` output directly after `ASSEMBLY_OK`. To make a change, revise the working body or evidence draft and rerun this loop.

  `ASSEMBLY_FINDING` lines name the kind and paragraph. Rewrite the flagged paragraph or evidence draft in-session and rerun until clean. For `body_h1`, delete the named heading line because the hero prints the planned title. If a finding is genuinely unfixable, record a refusal in the draft and retry once. If it still fails, log the unit failed and continue. After any body edit or change to a link input, including a new refusal, rerun the hash command and refresh the judgments and hash before retrying assembly. Assembly and this loop never touch `link-plan.json` or `dilutors.json`.

- `chrome` repair unit: rewrite only the named site's `chrome.json` per its injected subroutine; run no assembly and write no page body or evidence draft.
- `display` repair unit: rewrite only the named `home-display.json` per its injected subroutine; run no assembly and write no page body or evidence draft.
- `dilutor_choice` unit: read the brief at `spec_path` for the idea, `candidate_urls`, and source bodies with their hashes. Choose one candidate URL that fits every source page, or `null`. Write the choice file to `output_path` as `{ cycle_id, idea_id, candidate_urls, judged_sources, dilutor_url }`, copying `judged_sources` from the brief. Edit no page; do not run assembly. A `dilutor_choice` repair unit re-judges against the current bodies in its refreshed repair brief.

Never read or write the manifest, batch assignments, business folder, IA, directives or library files unless a `work.items` field names them. Bash is only for `assemble-page.ts` and hashing. If a Write or Bash is blocked by a hook, stop and report `HALT` with the exact hook message. A unit whose `unit_type` has no injected subroutine is failed; log it and continue.

Log: write it to the handoff's `outputs.log_path` per the injected `## Log facts` section; every `work.items` unit appears exactly once in the log frontmatter `units[]` list with `result: done | failed | not_run`, its `outputs`, and `findings` where it carries any.

Reply with exactly:

```
DONE | PARTIAL | FAILED
Log: [outputs.log_path]
Coverage: <complete | residue: <obligation>[; <obligation>]>
```

