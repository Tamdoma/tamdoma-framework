---
name: verify
parent_skill: write-satellite-content
inputs:
  required:
  - key: mode
    type: enum
    values:
    - prep
    - finalize
    - verify
    description: Route selector carried by every handoff.
  - key: network_config_path
    type: path
    description: Path to satellite-network-config.json.
  - key: providers_path
    type: path
    description: Path to `00-network/providers.json`.
  - key: network_id
    type: string
    description: Satellite network id, for example net-2026-09.
  - key: network_root
    type: path
    path_class: workspace-artifact-root
    description: Network artifact root seo/satellite-network/<network_id>.
  - key: gate_handoff_path
    type: path
    description: Path to this verify handoff JSON; the script reads its id as gate_handoff_id.
---

# Verify Phase

## Purpose

Recheck every finalized page of the network's affected sites plus update-cycle findings, judge cross-site copy against the shared rule, write one repair brief per flagged unit, and emit the gate-repairs envelope bound to this handoff's id.

## Procedure

The phase is collect, judge, verdict, rerun. The same command runs collect and the acceptance gate; the judgment and verdict are session work between the two runs.

### 1. Collect

Run from the repo root:

```bash
bun .claude/skills/write-satellite-content/scripts/verify-network.ts <network_id> <gate_handoff_path>
```

The script writes `00-network/copy-evidence.json` — per site, each page's `slug`, `kind`, `body_sha256`, `headings`, `opening_paragraph`, `client_mentions`, `heading_sequence` and `exempt_sentences`, with read-only ledger peers marked `read_only` — plus its top-level `evidence_sha256`. When no `00-network/copy-verdict.json` binds that evidence it exits 1 naming `VERIFY_COPY_VERDICT_MISSING`, `VERIFY_COPY_VERDICT_STALE` or `VERIFY_COPY_VERDICT_INVALID`; those exits open the judgment step and are not a phase halt. Any other non-zero exit or `HALT` line stops the phase; report the printed code verbatim.

### 2. Judge

Read `00-network/copy-evidence.json` and `subroutines/shared/cross-site-copy-rule.md`. The rule and its exemptions:

- Never repeat another network site's authored sentence verbatim.
- No repeated framing: the same claim structured the same way, the same headings, openings or client-mention phrasing as another site.
- Write each page's headings, opening and client-mention passages in the site's own voice and facts.
- When the page quotes a verified source or must carry a required factual passage, record the sentence verbatim in the evidence draft's `quotations` (quotations) or bind it in `topic_bindings`/`claim_bindings` (factual passages).
- Body copy talks to the reader about the topic; it never narrates the writer's drafting inputs, missing sources or drafting constraints. Source attribution, a ranking or review method the reader needs, and the about page's research coverage stay allowed.
- A point the facts do not back is left out rather than explained.
- A sentence matching a `supplied_facts` value.
- A verbatim verified quotation recorded in the page evidence's `quotations`.
- A required factual passage bound in `topic_bindings[].passage` or `claim_bindings[].claim`.
- A markdown heading or section-root display title (conventional interface labels).
- A sentence is never exempt only because it names a topic term or provider.
- A heading or framing shape repeated across sites is a cross_site_copy_review finding, including the same heading text or a heading sequence or opening-framing pattern that recurs.
- Headings that narrate the page's drafting inputs, missing sources or drafting constraints are cross_site_copy_review findings on every site that carries them.
- A unique, reader-useful heading about a ranking or review method or the site's sources.

The mechanical floor already emits its verbatim repeats as `cross_site_sentence_repeat` and `cross_site_heading_repeat` findings; the judgment is for what the floor missed — repeated framing across sites and token synonyms of another site's copy, plus repeated heading or framing shapes and headings narrating drafting inputs, missing sources or drafting constraints. A judgment finding is a `cross_site_copy_review`.

### 3. Verdict

Write `00-network/copy-verdict.json`:

```json
{
  "_schema_version": "1.0.0",
  "verdict": "pass",
  "bound_evidence_sha256": "<the evidence file's evidence_sha256>",
  "provenance": "verify-session",
  "findings": [{ "finding": "<what repeats and why>", "pages": [{ "site_id": "<site>", "slug": "<page>", "passage": "<the colliding text>", "direction": "<structure to use and shapes to avoid for this page>" }] }]
}
```

`verdict` is `pass` with an empty `findings` array or `findings` with every judgment finding. `bound_evidence_sha256` equals the `evidence_sha256` of the evidence file just judged, so a changed or repaired page stales the verdict. Each `pages` entry names one colliding page and its passage verbatim. Each page the finding routes a repair to — every affected-site member, peers excluded — also carries a `direction`: this page's concrete structure to use and the shapes it must avoid, written against the current passages so each routed page gets a distinct target. Members that receive no repair need none.

### 4. Rerun

Run the same command again. A `findings` verdict routes `paragraphs` repairs to each named affected page, naming each colliding passage and site; peers named in a finding only inform the repair text and never get a repair. A missing, stale or invalid verdict exits 1 naming `VERIFY_COPY_VERDICT_MISSING`, `VERIFY_COPY_VERDICT_STALE` or `VERIFY_COPY_VERDICT_INVALID` and never writes `repairs.json`; a verdict that leaves a routed page's `direction` absent or empty is invalid and the halt names the page. Repeated copy repair rounds on the same page follow the shared HALT Protocol round bound in `/.claude/skills/_shared/common-boilerplate.md#halt-protocol`; there is no per-page mechanical cap. Any other non-zero exit or `HALT` line stops the phase; report the printed code verbatim.
