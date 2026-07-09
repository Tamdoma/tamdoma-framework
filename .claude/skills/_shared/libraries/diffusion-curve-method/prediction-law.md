---
version: "1.0.0"
type: method
title: Diffusion Curve — Prediction Law
description: How the at-maturity predicted-query baseline is built — analog-category taxonomy transfer plus LLM JTBD generation, with per-keyword source labels.
tags: [diffusion, prediction, analog-transfer, jtbd]
timestamp: 2026-07-09
---

# Prediction Law

The prediction law builds the baseline the demand-gap signal compares against: the set of queries people **would** type per awareness stage once the category has crossed the chasm. It is a hybrid of two generators, and every predicted keyword carries a label naming which generator produced it.

## Generator A — analog-category taxonomy transfer

1. **Select the analog.** Choose a crossed-the-chasm category whose adoption story matches the client category on all three of: buyer type (consumer vs business), purchase consideration weight (impulse vs considered), and delivery-mechanism novelty at its own launch. Record the selection rationale in the recorded artifact — the analog choice is reviewable evidence, not silent judgment.
2. **Extract the mature taxonomy.** From the analog category's live query surface, extract its query taxonomy per Schwartz awareness stage: unaware → problem-aware → solution-aware → product-aware → most-aware.
3. **Transfer.** Re-express each taxonomy slot in the client category's vocabulary (client mechanism, client offer, client market language). The transfer preserves the slot structure (what kinds of queries exist at maturity), never the analog's literal keywords.

## Generator B — LLM JTBD ideal queries

Fill taxonomy slots the analog transfer leaves empty with LLM-generated ideal queries derived from the substrate's Jobs-To-Be-Done evidence: for each job ("when… I want… so I can…"), the queries a most-aware and a problem-aware searcher would type. Generation is grounded in the verified substrate's JTBD rows, never in invented jobs.

## Per-keyword source labels

Every predicted keyword is recorded with `source: "analog-transfer"` or `source: "llm-jtbd"`. The recorded predicted-query set is a deterministic-boundary artifact (see `INDEX.md`): it is carried in the verification bundle and is an input to the scorer's demand-gap coverage ratio, so the label survives into what the operator approves.

## Scope notes

- Locale projection is NOT mandated: the predicted set is built per market in that market's language, not translated from a master list.
- Prediction volume expectations (the at-maturity denominator) come from the analog category's measured volumes scaled to the client market size, recorded per keyword in the artifact so the scorer's ratio is replayable.
