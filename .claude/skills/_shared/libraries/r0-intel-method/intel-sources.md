---
type: methodology
title: Intel Sources
description: Build a provenance-bearing marketing-health snapshot by probing available intelligence sources, governed by the Ahrefs non-substitution doctrine and breaker-vs-doctrine split.
tags: [r0, intel-sources, snapshot, ahrefs, provenance, methodology]
timestamp: 2026-06-18
---

# Intel Sources

Build a provenance-bearing **marketing-health-snapshot** by probing the available intelligence sources and gathering direct and indirect indicators, each carrying source and date provenance. The governing tension here is how to behave when a source is missing — captured below as the **breaker-vs-doctrine split**.

## Capability reasoning (probe first)

Before gathering, resolve which sources are available and record the resolved set at the top of the snapshot as a `## Capabilities` line. The reasoning, not any registry implementation, is what matters here:

| Capability | Available signal | When present | When absent |
|---|---|---|---|
| **Ahrefs** | authority data | organic keywords, referring domains, Domain Rating, traffic value | estimate authority from native SERP + visible backlinks; mark `estimate` |
| **GSC** | first-party performance | impressions, clicks, CTR, average position, top queries / pages | infer demand from SERP / keyword reading; mark `estimate` |
| **Web** | native search / fetch | SERP, competitors, reviews | halt only if there is **no source at all** |

## Direct vs indirect indicators

- **Direct (only when the source exists):**
  - Ahrefs — organic keywords count, referring domains, Domain Rating, estimated traffic value.
  - GSC — impressions, clicks, CTR, average position, top queries, top pages.
- **Indirect (inferred, always available via native web):**
  - SERP landscape for core terms (who ranks, what intent).
  - Content gap vs top competitors.
  - Visible competitor backlinks / PR coverage.
  - Reviews & forums (VOC signal for R2).
  - Brand-search presence.
  - NAP / citation consistency (for local).

  Treat an indirect indicator as signal only when at least two independent surfaces agree (triangulation; Denzin, *The Research Act*, 1978); a single-surface read stays a labelled hypothesis.

## The Ahrefs non-substitution doctrine

**Never pass a web estimate off as an Ahrefs metric.** Domain Rating, referring domains, and organic-keyword counts are authoritative measures — and Domain Rating specifically measures backlink-profile strength, not traffic or content quality (Ahrefs, Domain Rating documentation); a native-web guess is a different kind of claim. Degradation is allowed, but only *labelled*:

- **Ahrefs absent** → estimate authority from the native SERP + visible backlinks, and mark every such line `estimate`.
- **GSC absent** → infer demand from SERP / keyword reading, and mark it `estimate`.
- **Halt only on total source absence** — when no source (Ahrefs, GSC, *or* web) is reachable, there is nothing to snapshot.

A labelled estimate that states its uncertainty is a legitimate measurement in its own right (Hubbard, *How to Measure Anything*, 2007); an unlabelled estimate dressed as a measured Ahrefs number is a silent error.

## The breaker-vs-doctrine split

The source runtime and this portable method deliberately diverge on absent Ahrefs, and the divergence is recorded on purpose:

- **Source runtime (breaker):** the live intel-sweep / intel-keywords skills treat Ahrefs as a hard requirement — a missing key **hard-blocks** the phase and it cannot proceed on estimates.
- **Portable method (doctrine):** this method does **not** hard-block. Ahrefs absence degrades to a clearly-labelled estimate (the non-substitution doctrine above), halting only when *no* source at all is present.
- **Operator source gate (deliberate choice):** the Journey Strategy audit's R0 runs behind an operator source gate — the orchestrator probes key presence, the operator records `ahrefs` or `web-search` in `source-choice.json` before the first R0 producer runs, and producers fail closed on a missing record instead of guessing. Ahrefs mode pulls direct data through the skill's pull leaf; web-search mode follows the labelled-estimate doctrine above. Degradation still happens, but as a recorded up-front decision, never a silent fallback (normative gate contract: `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md`, R0 Source Gate).

Each is valid in its context: the runtime enforces a paid-data quality bar; the portable method preserves the analyst's ability to produce a labelled-estimate snapshot anywhere; the gate makes the degradation an operator decision recorded with provenance. (The runtime's enforcement mechanics are out of scope for this method; only the behavioral split is recorded.)

## Snapshot structure (per-row provenance)

```markdown
# Marketing Health Snapshot — <client>
## Capabilities
- ahrefs: present|absent · gsc: present|absent · web: present
## Indicators
| indicator | value | kind (direct/indirect) | source | date |
|---|---|---|---|---|
| organic keywords | 1,240 | direct | ahrefs | 2026-06-03 |
| serp leader (core term) | competitor-x.com | indirect | web-estimate | 2026-06-03 |
## Gaps & Hypotheses
- <labelled hypothesis for anything thin>
```

**Every indicator row must carry `kind`, `source`, and `date`.** Estimates are labelled `estimate` in the source column; thin areas are labelled hypotheses, never fabricated metrics. This provenance is what lets later deliverable-verification gate on the snapshot.
