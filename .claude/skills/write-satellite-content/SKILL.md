---
name: write-satellite-content
aliases:
  - write-pbn-content
version: "0.1.0"
_schema_version: "3.0.1"
description: Satellite content weaver covering per-site client page bodies, dry-run feasibility checks, and the network-wide prep, finalize and verify phases of the batch content lane. Session-written bodies are assembled, link-injected and evidence-checked by scripts; refusals and audit manifests are recorded. Never invents business identity.
model: claude-opus-5-5
effort: low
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
      values: [per-site, dry-run-feasibility, prep, finalize, verify]
      description: "Route selector: per-site or dry-run-feasibility for the legacy site routes; prep, finalize or verify for the network batch lane."
    - key: network_config_path
      type: path
      description: "Path to satellite-network-config.json."
    - key: banned_token_path
      type: path
      description: "Path to the site or audit banned-token list."
    - key: universal_voice_bans_path
      type: path
      description: "Path to universal voice bans."
    - key: providers_path
      type: path
      description: "Path to `00-network/providers.json`."
  optional:
    - key: drift_acceptances
      type: array
      description: "Structured per-axis drift acceptance records."
  variants:
    - when:
        mode: [per-site, dry-run-feasibility]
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
        - key: output_dir
          type: path
          path_class: workspace-artifact-root
          description: "Path to the active site's 04-content directory."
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
routes:
  default:
    - phases/per-site
  dry-run-feasibility:
    - phases/dry-run-feasibility
  prep:
    - phases/prep
  finalize:
    - phases/finalize
  verify:
    - phases/verify
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-satellite-content "$ARGUMENTS"`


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
| `targeted/page-kind-topn_list` | Generate ranked list body Markdown with client-entry host support. | page_kind is `topn_list`. | yes | page, persona fragment, anatomy, provider context | body Markdown with sentinels |
| `targeted/page-kind-provider_review` | Generate provider review body Markdown. | page_kind is `provider_review`. | yes | page, persona fragment, anatomy, provider context | body Markdown with sentinels |
| `targeted/page-kind-comparison` | Generate comparison body Markdown with verdict host support. | page_kind is `comparison`. | yes | page, persona fragment, anatomy, provider context | body Markdown with sentinels |
| `targeted/page-kind-article` | Generate long-form article body Markdown. | page_kind is `article`. | yes | page, persona fragment, anatomy | body Markdown with sentinels |
| `targeted/page-kind-topic_hub` | Generate topic hub body Markdown with subtopic-list host support. | page_kind is `topic_hub`. | yes | page, persona fragment, anatomy | body Markdown with sentinels |
| `targeted/page-kind-question_detail` | Generate local QA question detail body Markdown. | page_kind is `question_detail`. | yes | page, persona fragment, anatomy | body Markdown with sentinels |
| `targeted/page-kind-topic_cluster` | Generate local QA topic cluster body Markdown. | page_kind is `topic_cluster`. | yes | page, persona fragment, anatomy | body Markdown without body sentinel |
| `targeted/page-kind-geo_cluster` | Generate local QA geography cluster body Markdown. | page_kind is `geo_cluster`. | yes | page, persona fragment, anatomy | body Markdown without body sentinel |
| `targeted/repair-paragraphs` | Resolve a paragraphs repair entry: rewrite flagged paragraphs, re-judge every anchor. | A repair item of kind `paragraphs`. | yes | path, spec_path, repair.items | repaired body, evidence draft, rerun assembly |
| `targeted/repair-links` | Resolve a links repair entry: restore link placement, apply dilutor swaps or re-choice, re-judge every anchor. | A repair item of kind `links`. | yes | path, spec_path, repair.items | repaired body or choice file, evidence draft, rerun assembly |
| `targeted/repair-review` | Resolve a review repair entry: meta description, methodology note, provider context. | A repair item of kind `review`. | yes | path, spec_path, repair.items | repaired body, evidence draft, rerun assembly |
| `units/dilutor-choice` | Choose one replacement URL (or none) for a dilutor_refresh idea against its source bodies. | A `dilutor_choice` unit. | yes | spec_path | choice file |
| `phases/per-site` | Run the legacy one-site weave on the zero-API loop. | Production weave is requested. | ordered-only | all handoff inputs | pages, manifest, refusals |
| `phases/dry-run-feasibility` | Run feasibility checks without prose generation. | Orchestrator preflight is requested. | ordered-only | inputs, anatomy, ledger | dry-run report |
| `phases/prep` | Write per-page briefs, the cumulative manifest and batch assignments, then emit batch handoffs. | Content phase prep for a network run. | ordered-only | network_id, network_root | briefs, manifest, batch handoffs |
| `phases/finalize` | Sync batch statuses and write per-site weave manifests and refusal files from page evidence. | Content phase close after batch writing. | ordered-only | network_id, network_root | weave-manifest, refusals |
| `phases/verify` | Recheck finalized pages and write the gate-repairs envelope. | Content verify gate for a network run. | ordered-only | network_id, network_root, gate_handoff_path | repairs envelope |
| `prep/persona-prompt-fragment` | Convert persona fields and voice_seed to stable system-prompt text. | Before any page generation. | ordered-only | persona.json | persona prompt fragment |
| `prep/banned-word-system-prompt` | Convert banned-token inputs to stable system-prompt text. | Before any LLM call. | ordered-only | banned-token paths | banned-word fragment |
| `validation/preflight` | Validate inputs, hashes, drift, page kinds, and unsupported cross-links. | Start of both modes. | ordered-only | handoff inputs | preflight record or halt |
| `validation/anchor-text-probe` | Judge every body anchor in-session and write verdicts to evidence. | Body link judgments are needed. | yes | final body links | anchor judgments and body hash |
| `validation/banned-word-paragraph-scan` | Script-side token detection with in-session paragraph rewrites. | After page body writing. | yes | paragraphs, bans | clean paragraphs |
| `validation/post-weave` | Validate pages, manifest, refusals, bans, and dilutor uniqueness. | Before successful completion. | ordered-only | output_dir, inputs | validation report or halt |
| `finalize/link-plan-injection` | Place footer links, replace body sentinel, or record refusals. | After body generation. | yes | body, link-plan page | injected body and refusal records |
| `finalize/dilutor-injection` | Replace dilutor placeholders and check ledger collisions. | After client-link injection. | yes | body, dilutors, ledger | injected body and placed URLs |

When the resolved route carries no entries, use `handoff.inputs.mode`. `per-site` runs `validation/preflight`, a one-time `prepare-briefs.ts` for the network, session-written bodies plus evidence with `assemble-page.ts` per page (fixing flagged paragraphs in-session), a one-time `finalize-network.ts`, then `validation/post-weave`. `dry-run-feasibility` runs `validation/preflight`, body-link feasibility, dilutor count checks, ledger collision checks, and writes `04-content/dry-run-report.json`. The `prep`, `finalize` and `verify` routes are the script-backed network phases of the batch lane; the batch worker skill is `write-satellite-batch`.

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
