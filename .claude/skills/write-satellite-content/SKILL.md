---
name: write-satellite-content
aliases:
  - write-pbn-content
version: "0.1.0"
_schema_version: "3.0.1"
description: Satellite content weaver covering the network-wide prep, finalize and verify phases of the batch content lane. Session-written bodies are assembled, link-injected and evidence-checked by scripts; refusals and audit manifests are recorded. Never invents business identity.
model: claude-sonnet-5-5
effort: high
tools: Read, Write, Glob, Grep, Bash
output-type: artifact
workspace: writing
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
inputs:
  required:
    - key: mode
      type: enum
      values: [prep, finalize, verify, display-copy]
      description: "Batch lane phase selector: prep, finalize or verify."
    - key: network_config_path
      type: path
      description: "Path to satellite-network-config.json."
    - key: providers_path
      type: path
      description: "Path to `00-network/providers.json`."
  optional:
    - key: drift_acceptances
      type: array
      description: "Structured per-axis drift acceptance records."
  variants:
    - when:
        mode: [prep, finalize, verify]
      required:
        - key: network_id
          type: string
          description: "Satellite network id, for example net-2026-09."
        - key: network_root
          type: path
          path_class: workspace-artifact-root
          description: "Network artifact root seo/satellite-network/<network_id>."
    - when:
        mode: [verify]
      required:
        - key: gate_handoff_path
          type: path
          description: "Path to this verify handoff JSON; the script reads its id as gate_handoff_id."
kit:
  quickref: kit/quickref.md
  contracts: subroutines/shared/cross-site-copy-rule.md
routes:
  default: []
  prep:
    - phases/prep
  finalize:
    - phases/finalize
  verify:
    - phases/verify
  display-copy: [targeted/display-copy]
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-satellite-content "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-satellite-content "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-satellite-content "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-satellite-content "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-satellite-content "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-satellite-content "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-satellite-content "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-satellite-content "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-satellite-content "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-satellite-content "$ARGUMENTS" --page 10`


# Write Satellite Content

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `targeted/page-kind-home` | Generate home page body Markdown with an about-snippet body-link host. | page_kind is `home`. | yes | page, editorial_identity | body Markdown with sentinels |
| `targeted/page-kind-service` | Generate service page body Markdown with recommendation host support. | page_kind is `service`. | yes | page, editorial_identity | body Markdown with sentinels |
| `targeted/page-kind-service_city` | Generate city-aware service page body Markdown. | page_kind is `service_city`. | yes | page, editorial_identity | body Markdown with sentinels |
| `targeted/page-kind-about` | Generate about page body Markdown with community host support. | page_kind is `about`. | yes | page, editorial_identity | body Markdown with sentinels |
| `targeted/page-kind-contact` | Generate contact page body Markdown without a body-link host. | page_kind is `contact`. | yes | page, editorial_identity | body Markdown without body sentinel |
| `targeted/page-kind-blog_post` | Generate medium-form blog post body Markdown. | page_kind is `blog_post`. | yes | page, editorial_identity | body Markdown with sentinels |
| `targeted/page-kind-topn_list` | Generate ranked list body Markdown with client-entry host support. | page_kind is `topn_list`. | yes | page, editorial_identity, provider context | body Markdown with sentinels |
| `targeted/page-kind-provider_review` | Generate provider review body Markdown. | page_kind is `provider_review`. | yes | page, editorial_identity, provider context | body Markdown with sentinels |
| `targeted/page-kind-comparison` | Generate comparison body Markdown with verdict host support. | page_kind is `comparison`. | yes | page, editorial_identity, provider context | body Markdown with sentinels |
| `targeted/page-kind-article` | Generate long-form article body Markdown. | page_kind is `article`. | yes | page, editorial_identity | body Markdown with sentinels |
| `targeted/page-kind-topic_hub` | Generate topic hub body Markdown with subtopic-list host support. | page_kind is `topic_hub`. | yes | page, editorial_identity | body Markdown with sentinels |
| `targeted/page-kind-question_detail` | Generate local QA question detail body Markdown. | page_kind is `question_detail`. | yes | page, editorial_identity | body Markdown with sentinels |
| `targeted/page-kind-topic_cluster` | Generate local QA topic cluster body Markdown. | page_kind is `topic_cluster`. | yes | page, editorial_identity | body Markdown without body sentinel |
| `targeted/page-kind-geo_cluster` | Generate local QA geography cluster body Markdown. | page_kind is `geo_cluster`. | yes | page, editorial_identity | body Markdown without body sentinel |
| `targeted/page-kind-thank_you` | Generate thank-you page body Markdown without a body-link host. | page_kind is `thank_you`. | yes | page, editorial_identity | body Markdown without body sentinel |
| `targeted/display-copy` | Write 04-content/home-display.json: headline and up to three display lines under the field claim rule. | The display-copy route writes one site's home display copy. | yes | site_id, network_root | 04-content/home-display.json |
| `targeted/repair-paragraphs` | Resolve a paragraphs repair entry: rewrite flagged paragraphs, re-judge every anchor. | A repair item of kind `paragraphs`. | yes | path, spec_path, repair.items | repaired body, evidence draft, rerun assembly |
| `targeted/repair-links` | Resolve a links repair entry: restore link placement, apply dilutor swaps or re-choice, re-judge every anchor. | A repair item of kind `links`. | yes | path, spec_path, repair.items | repaired body or choice file, evidence draft, rerun assembly |
| `targeted/repair-review` | Resolve a review repair entry: meta description, provider context. | A repair item of kind `review`. | yes | path, spec_path, repair.items | repaired body, evidence draft, rerun assembly |
| `targeted/repair-chrome` | Resolve a chrome repair entry: rewrite only the site's `chrome.json`. | A repair item of kind `chrome`. | yes | path, spec_path, repair.items | repaired `chrome.json` |
| `targeted/repair-display` | Resolve a display repair entry: rewrite only the site's home-display.json. | A repair item of kind `display`. | yes | path, spec_path, repair.items | repaired home-display.json |
| `units/dilutor-choice` | Choose one replacement URL (or none) for a dilutor_refresh idea against its source bodies. | A `dilutor_choice` unit. | yes | spec_path | choice file |
| `phases/prep` | Remove per-slug content outside the sitemap plus pending new_article keep-set, write per-page briefs, the cumulative manifest and batch assignments, then emit batch handoffs. | Content phase prep for a network run. | ordered-only | network_id, network_root | briefs, manifest, batch handoffs |
| `phases/finalize` | Sync batch statuses and write per-site weave manifests and refusal files from page evidence. | Content phase close after batch writing. | ordered-only | network_id, network_root | weave-manifest, refusals |
| `phases/verify` | Recheck finalized pages and write the gate-repairs envelope. | Content verify gate for a network run. | ordered-only | network_id, network_root, gate_handoff_path | repairs envelope |
| `shared/disclaimer-instruction` | State the disclaimer rule every page writer follows. | Any page may carry a disclaimer. | yes | editorial_identity, supplied_facts | marked disclaimer sentences, verbatim in the body |
| `shared/chrome-copy-instruction` | State the chrome copy rule for the per-site `chrome.json` file. | The prep step or a chrome repair unit writes `chrome.json`. | yes | editorial_identity, section-root display titles | valid `04-content/chrome.json` |
| `shared/cross-site-copy-rule` | Single source of the cross-site copy rule and exemptions. | Writer guidance, the verify judgment step, and paragraph copy repairs. | yes | evidence draft | none — instruction file |
| `shared/citation-rule` | Single source of the citation rule for ranked, comparison and review pages. | The context builder includes it once for those page-kind writers and the page repair writers; the subroutines point here. | yes | provider_context | none — instruction file |
| `shared/display-copy-rule` | Single source of the home display copy rule. | The context builder includes it once for the display create and display repair dispatches; the targeted subroutines point here. | yes | none | none — instruction file |
| `shared/repair-page-procedure` | Single source of the shared repair mechanics for `paragraphs`, `links` and `review` repairs. | The context builder includes it once for a batch carrying a page-repair unit; the targeted repair docs point here. | yes | none | none — instruction file |


The `prep`, `finalize` and `verify` routes are the script-backed network phases of the batch lane; the batch worker skill is `write-satellite-batch`.

The `prep` route has two blocking gates in `verification-gates.json`: `chrome-copy-complete` runs `scripts/check-chrome-set.ts`, which resolves each affected site's renderer and parses its `chrome.json` with `parseChromeJson` — sites at >=1.12.0 must carry the ordered `nav_routes` selection, pinned sites keep section-root labels — and prints one `CHROME_SET_INVALID` line per failure. `editorial-direction-complete` runs `scripts/check-editorial-direction.ts`, which checks direction-file schema, page-kind coverage and cross-site intent sequences, printing `DIRECTION_MISSING` or `DIRECTION_INVALID` lines naming the affected site and field.

## Startup

Read the handoff JSON from `$ARGUMENTS` before any other file. Validate `$schema: handoff-v1`, resolve all input paths, and halt with `MISSING_INPUT: <list>` when required handoff inputs are absent. Missing-input reporting lists every missing key at once. `MISSING_INPUT` is only for absent handoff inputs. A sitemap, persona, link plan or dilutors loader stop (`<X>_MISSING`, `<X>_UNREADABLE`, `<X>_INVALID`) is a failed step that reports its code, file and field, with no operator question.

For page kinds that can name people or providers (`home`, `about`, `service`, `provider_review`), the proper-noun evidence surface is the brief's `proper_noun_allowlist`, built in `prepare-briefs.ts` from the dossier geography, `supplied_facts.author_name`, and any persona credentials or affiliations, plus the page's own subject entities (proper nouns from its sitemap title and its sitemap `city`/`geo_scope`) and the publishers of the brief's `topic_facts`, plus capitalized runs in the brief's `dilutors` titles, the recorded publishers of citations whose URL is a page dilutor, and the site's region and network service-area names. Names carried by the brief's `provider_context` — capitalized runs in each provider's fact claims and in the ranking label — are also allowed; assembly unions them over `provider_context`, so a brief baked without them still passes. The persona's `editorial_identity` grounds the site's purpose, coverage, and voice; it never names people. Headcount and background claims come only from the brief's `supplied_facts`. Assembly rejects unknown proper nouns; there is no persona-proper-noun halt.

## Contracts

- Canonical page_kind values come from `.claude/skills/arch-differentiate-satellite-anatomy/data/sitemap.schema.json`; aliases halt with `PAGE_KIND_ALIAS_REJECTED`.
- Non-empty `cross_links[]` halts with `CROSS_LINKS_NOT_SUPPORTED_V1`.
- `body_link_target_unsatisfied_policy` is the only refusal policy knob.
- Body links are placed only through `[[BODY_LINK_HOST]]`; no prose is patched in after generation.
- Dilutors are written directly as Markdown links: one `[worded anchor](url)` per `dilutors[]` entry; assembly validates them.
- `refusals.json` is canonical; `refusals-explained.md` is a deterministic rendering.
- The weaver reads the network dilutor ledger and records local placements in the manifest; it does not mutate the network ledger.
- Front-matter is written by the weaver, not the LLM. Read paths use structured YAML parsing; write paths use deterministic YAML serialization.
- Halt handling is limited to the active site's `04-content/` directory.

## Outputs

- `04-content/chrome.json`
- `04-content/home-display.json`
- `04-content/pages/<slug>.md`
- `04-content/weave-manifest.json`
- `04-content/refusals.json`
- `04-content/refusals-explained.md`

## Verification

Run the skill-local tests first:

```bash
bun .claude/skills/write-satellite-content/test/content-weaver-contract.test.ts
```

Then run:

```bash
bun run skills:scan --json
bun run hooks:typecheck
bun run framework:verify
```

Last step, run gates: `bun .claude/hooks/scripts/run-verification-gates.ts --handoff $ARGUMENTS`; repeat until it reports the complete set.
