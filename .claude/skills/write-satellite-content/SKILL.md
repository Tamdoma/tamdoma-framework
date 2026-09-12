---
name: write-satellite-content
aliases:
  - write-pbn-content
version: "0.1.0"
_schema_version: "3.0.1"
description: Per-site client satellite content weaver that consumes persona, sitemap, link-plan, outbound-authority citations, layout, and banned-token inputs, generates deterministic Markdown page bodies for every canonical page_kind, injects planned primary-client and authority links through sentinels only, records refusals, writes audit manifests, and supports dry-run feasibility checks without prose generation. Never invents business identity.
model: claude-fable-5-1
effort: medium
tools: Read, Write, Glob, Grep, Bash
output-type: artifact
workspace: writing
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
argument-hint: "[handoff-json-path]"
inputs:
  required:
    - key: persona_path
      type: path
      description: "Path to 01-persona/persona.json."
    - key: sitemap_path
      type: path
      description: "Path to the per-site sitemap.json."
    - key: link_plan_path
      type: path
      description: "Path to 04-content/link-plan.json."
    - key: dilutors_path
      type: path
      description: "Path to 04-content/dilutors.json."
    - key: layout_plan_path
      type: path
      description: "Path to the design-system layout plan."
    - key: output_dir
      type: path
      path_class: workspace-artifact-root
      description: "Path to the active site's 04-content directory."
    - key: network_config_path
      type: path
      description: "Path to satellite-network-config.json."
    - key: banned_token_path
      type: path
      description: "Path to the site or audit banned-token list."
    - key: universal_voice_bans_path
      type: path
      description: "Path to universal voice bans."
  optional:
    - key: mode
      type: enum
      values: [per-site, dry-run-feasibility]
      description: "Defaults to per-site."
    - key: drift_acceptances
      type: array
      description: "Structured per-axis drift acceptance records."
    - key: llm_provider
      type: enum
      values: [anthropic, replay]
      description: "Defaults to anthropic for production and replay for tests."
kit:
  quickref: kit/quickref.md
routes:
  default:
    - phases/per-site
  dry-run-feasibility:
    - phases/dry-run-feasibility
---

!`cat "$(git rev-parse --show-toplevel)/${ARGUMENTS#/}"`

<!-- BEGIN INJECTED LIBRARIES -->

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-satellite-content "$ARGUMENTS"`

<!-- END INJECTED LIBRARIES -->

# Write Satellite Content

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `targeted/page-kind-home` | Generate home page body Markdown with an about-snippet body-link host. | page_kind is `home`. | yes | page, persona fragment, anatomy | body Markdown with sentinels |
| `targeted/page-kind-service` | Generate service page body Markdown with recommendation host support. | page_kind is `service`. | yes | page, persona fragment, anatomy | body Markdown with sentinels |
| `targeted/page-kind-service_city` | Generate city-aware service page body Markdown. | page_kind is `service_city`. | yes | page, persona fragment, anatomy | body Markdown with sentinels |
| `targeted/page-kind-about` | Generate about page body Markdown with community host support. | page_kind is `about`. | yes | page, persona fragment, anatomy | body Markdown with sentinels |
| `targeted/page-kind-contact` | Generate contact page body Markdown without a body-link host. | page_kind is `contact`. | yes | page, persona fragment, anatomy | body Markdown without body sentinel |
| `targeted/page-kind-blog_post` | Generate medium-form blog post body Markdown. | page_kind is `blog_post`. | yes | page, persona fragment, anatomy | body Markdown with sentinels |
| `targeted/page-kind-topn_list` | Generate ranked list body Markdown with client-entry host support. | page_kind is `topn_list`. | yes | page, persona fragment, anatomy | body Markdown with sentinels |
| `targeted/page-kind-provider_review` | Generate provider review body Markdown. | page_kind is `provider_review`. | yes | page, persona fragment, anatomy | body Markdown with sentinels |
| `targeted/page-kind-comparison` | Generate comparison body Markdown with verdict host support. | page_kind is `comparison`. | yes | page, persona fragment, anatomy | body Markdown with sentinels |
| `targeted/page-kind-article` | Generate long-form article body Markdown. | page_kind is `article`. | yes | page, persona fragment, anatomy | body Markdown with sentinels |
| `targeted/page-kind-topic_hub` | Generate topic hub body Markdown with subtopic-list host support. | page_kind is `topic_hub`. | yes | page, persona fragment, anatomy | body Markdown with sentinels |
| `targeted/page-kind-question_detail` | Generate local QA question detail body Markdown. | page_kind is `question_detail`. | yes | page, persona fragment, anatomy | body Markdown with sentinels |
| `targeted/page-kind-topic_cluster` | Generate local QA topic cluster body Markdown. | page_kind is `topic_cluster`. | yes | page, persona fragment, anatomy | body Markdown without body sentinel |
| `targeted/page-kind-geo_cluster` | Generate local QA geography cluster body Markdown. | page_kind is `geo_cluster`. | yes | page, persona fragment, anatomy | body Markdown without body sentinel |
| `phases/per-site` | Run the full weave for one site. | Production weave is requested. | ordered-only | all handoff inputs | pages, manifest, refusals |
| `phases/dry-run-feasibility` | Run feasibility checks without prose generation. | Orchestrator preflight is requested. | ordered-only | inputs, anatomy, ledger | dry-run report |
| `prep/persona-prompt-fragment` | Convert persona fields and voice_seed to stable system-prompt text. | Before any page generation. | ordered-only | persona.json | persona prompt fragment |
| `prep/banned-word-system-prompt` | Convert banned-token inputs to stable system-prompt text. | Before any LLM call. | ordered-only | banned-token paths | banned-word fragment |
| `validation/preflight` | Validate inputs, hashes, drift, page kinds, and unsupported cross-links. | Start of both modes. | ordered-only | handoff inputs | preflight record or halt |
| `validation/anchor-text-probe` | Run deterministic YES/NO topic compatibility probe for body anchors. | Body link host exists and probe is enabled. | yes | host paragraph, anchor text | probe decision |
| `validation/banned-word-paragraph-scan` | Scan generated paragraphs and drive deterministic rerolls. | After page body generation. | yes | paragraphs, bans, budgets | clean paragraphs or halt |
| `validation/post-weave` | Validate pages, manifest, refusals, bans, and dilutor uniqueness. | Before successful completion. | ordered-only | output_dir, inputs | validation report or halt |
| `finalize/link-plan-injection` | Place footer links, replace body sentinel, or record refusals. | After body generation. | yes | body, link-plan page | injected body and refusal records |
| `finalize/dilutor-injection` | Replace dilutor placeholders and check ledger collisions. | After client-link injection. | yes | body, dilutors, ledger | injected body and placed URLs |

When `handoff.subroutines` is omitted or empty, use `handoff.inputs.mode`. `per-site` runs `validation/preflight`, prep fragments, page-kind generators in sitemap order, banned-word scan, link injection, dilutor injection, front-matter wrapping, manifest/refusal rendering, then `validation/post-weave`. `dry-run-feasibility` runs `validation/preflight`, body-link feasibility, dilutor count checks, ledger collision checks, and writes `04-content/dry-run-report.json`.

## Startup

Read the handoff JSON from `$ARGUMENTS` before any other file. Validate `$schema: handoff-v1`, resolve all input paths and `output_dir`, and halt with `MISSING_INPUT: <list>` when required inputs are absent. Missing-input reporting lists every missing key at once.

For page kinds that can name people or providers (`home`, `about`, `service`, `provider_review`), the native proper-noun evidence surface is `persona_path`. The persona must carry any approved provider names, aliases, credentials, and affiliations before prose generation. HALT with `MISSING_PERSONA_PROPER_NOUN_EVIDENCE` when an in-scope page would need named-person evidence and the persona is silent.

## Contracts

- Canonical page_kind values come from `.claude/skills/arch-differentiate-satellite-anatomy/data/sitemap.schema.json`; aliases halt with `PAGE_KIND_ALIAS_REJECTED`.
- Non-empty `cross_links[]` halts preflight with `CROSS_LINKS_NOT_SUPPORTED_V1`.
- `body_link_target_unsatisfied_policy` is the only refusal policy knob.
- Body links are placed only through `[[BODY_LINK_HOST]]`; no prose is patched in after generation.
- Dilutors are placed only through `[[DILUTOR_PLACEHOLDER_<N>]]`.
- `refusals.json` is canonical; `refusals-explained.md` is a deterministic rendering.
- The weaver reads the network dilutor ledger and records local placements in the manifest; it does not mutate the network ledger.
- Front-matter is written by the weaver, not the LLM. Read paths use structured YAML parsing; write paths use deterministic YAML serialization.
- Halt handling is limited to the active site's `04-content/` directory.

## Outputs

- `04-content/pages/<slug>.md`
- `04-content/weave-manifest.json`
- `04-content/refusals.json`
- `04-content/refusals-explained.md`
- `04-content/dry-run-report.json` when mode is `dry-run-feasibility`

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
