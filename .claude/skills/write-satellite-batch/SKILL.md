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

- Page unit (any `unit_type` that is not `dilutor_choice`): compose the body per its injected subroutine and the brief at `spec_path` — new prose for create, edit the existing page body at `path` applying every `update`-block idea for review, or resolve every string in `repair.items` for repair. When the brief's `client_link.position` is `body`, emit exactly one `[[BODY_LINK_HOST]]` sentinel at the injected subroutine's host spot. When the injected subroutine says the kind never hosts a body link, record a refusal in the evidence draft instead of omitting silently, matching the `write-satellite-content` per-site rule (subroutines/phases/per-site.md step 3) — then Write it to `<site>/04-content/bodies/<slug>.body.md`, where `<site>/04-content` is the ancestor directory of the brief's `briefs/` and `<slug>` is the brief basename without `.json`. Write the evidence draft to the unit's `evidence_path`: `meta_description`, `applied_ideas`, `session_id`, `tool_use_id`, one anchor judgment for every link the final body will carry — an injected client link when the brief carries a body `client_link`, plus the writer's dilutor links — `claim_bindings` covering every printed dossier number (each `{claim, provider, dossier_ref: {kind, key}, source_url, observed_at}`; `dossier_ref.key` is the fact claim text for `kind: "fact"`, the literal kind string for `google_rating`, `google_review_count`, or the ranking criterion name for `ranking_evidence` — assembly fails `claim_binding_unknown_fact` on any other key), and `anchor_judgments_body_sha256`, the sha256 of that final body. The final body is the assembled form: run this with the unit's `evidence_path` as the third argument — the draft must exist at that point, carrying `client_anchor_text` when you rephrased a `partial_match` link:

```bash
ROOT=$(git rev-parse --show-toplevel) bun -e 'const m=await import(process.env.ROOT+"/.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts");const{readFileSync}=await import("node:fs");const b=JSON.parse(readFileSync(process.argv[1],"utf8"));const body=readFileSync(process.argv[2],"utf8");const d=JSON.parse(readFileSync(process.argv[3],"utf8"));const cl=b.client_link?{...b.client_link,anchor_text:m.effectiveClientAnchor(b.client_link,d.client_anchor_text)}:undefined;const p={slug:b.slug,page_kind:b.page_kind,cross_links:[],...(cl?{client_link:cl}:{})};const l=m.injectClientLink(body,p);const fin=m.parseMarkdownDocument(m.serializeMarkdownDocument({slug:b.slug},l.body)).body;process.stdout.write(JSON.stringify({final_body:fin,hash:m.sha256(fin)}))' <spec_path> <body_path> <evidence_path>
```

  A brief without `client_link` injects nothing — no crash, no client link in `final_body`. Swap repair units — a `repair` whose items carry `dilutor_swap_pending` — work on the published body and inject nothing: hash that body as-is with this variant instead. The command above re-injects a brief's body client link and miscounts dilutor placeholders on an already-linked page, so it crashes on `DILUTOR_COUNT_MISMATCH`.

```bash
ROOT=$(git rev-parse --show-toplevel) bun -e 'const m=await import(process.env.ROOT+"/.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts");const{readFileSync}=await import("node:fs");const b=JSON.parse(readFileSync(process.argv[1],"utf8"));const fin=m.parseMarkdownDocument(m.serializeMarkdownDocument({slug:b.slug},readFileSync(process.argv[2],"utf8"))).body;process.stdout.write(JSON.stringify({final_body:fin,hash:m.sha256(fin)}))' <spec_path> <body_path>
```

  Then run assembly from the repo root:

```bash
bun .claude/skills/write-satellite-content/scripts/assemble-page.ts <spec_path> <body_path>
```

  Assembly stamps `generation` (source, session_id, tool_use_id, body_sha256) into the assembled `evidence/<slug>.json` and `finalize-network` fails `FINALIZE_MANIFEST_SCHEMA_INVALID` on any evidence without it. Never rewrite `evidence/` or `pages/` output after `ASSEMBLY_OK`: change the body or draft and rerun `assemble-page.ts`.

  `ASSEMBLY_OK` writes the page and final evidence. `ASSEMBLY_FINDING` lines name the kind and paragraph: rewrite the flagged paragraph or evidence draft in-session and rerun until clean. A `body_h1` finding is resolved by deleting the named heading line — the hero prints the planned title — then rerunning assembly. A genuinely unfixable finding is recorded as a refusal entry in the evidence draft and rerun once; if it still fails, log the unit failed and continue. Assembly and this loop never touch `link-plan.json` or `dilutors.json`.

  A repair unit whose brief carries `topic_facts` and `topic_bindings` re-judges each fact the body states against its `topic_facts` excerpt record and writes the evidence draft's `topic_bindings` so it matches the repaired body.

- `chrome` repair unit: rewrite only the named site's `chrome.json` per its injected subroutine; run no assembly and write no page body or evidence draft.
- `display` repair unit: rewrite only the named `home-display.json` per its injected subroutine; run no assembly and write no page body or evidence draft.
- `dilutor_choice` unit: read the brief at `spec_path` for the idea, `candidate_urls`, and source bodies with their hashes. Choose one candidate URL that fits every source page, or `null`. Write the choice file to `output_path` as `{ cycle_id, idea_id, candidate_urls, judged_sources, dilutor_url, session_id, tool_use_id }`, copying `judged_sources` from the brief. Edit no page; do not run assembly. A `dilutor_choice` repair unit re-judges against the current bodies in its refreshed repair brief.

Never read or write the manifest, batch assignments, business folder, IA, directives or library files unless a `work.items` field names them. Bash is only for `assemble-page.ts` and hashing. If a Write or Bash is blocked by a hook, stop and report `HALT` with the exact hook message. A unit whose `unit_type` has no injected subroutine is failed; log it and continue.

Log: write it to the handoff's `outputs.log_path` per the injected `## Log facts` section; every `work.items` unit appears exactly once in the log frontmatter `units[]` list with `result: done | failed | not_run`, its `outputs`, and `findings` where it carries any.

Reply with exactly:

```
DONE | PARTIAL | FAILED
Log: [outputs.log_path]
Coverage: <complete | residue: <obligation>[; <obligation>]>
```

