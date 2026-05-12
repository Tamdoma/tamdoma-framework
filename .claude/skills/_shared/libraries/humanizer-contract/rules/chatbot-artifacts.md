---
rule_id: chatbot-artifacts
category: chatbot-leakage
severity: hard-fail
binds_to_pass: 1
threshold:
  state: not_applicable
exceptions: []
failure_output:
  blocks_phase: true
  emits_suggested_rewrite: false
  references_caveat: false
---

# Chatbot Artifacts Rule

## Rule statement

Hard-fail any pasted chatbot correspondence, tutorial signposting, or persuasive authority trope that has no place in an audit report.

## Why this rule exists

These phrases are not ordinary analyst voice in a finished backlink-audit report. They are leakage from the assistant conversation or tutorial framing.

## Detection list

Authority: parent-seed lines 185-194 and `blader/humanizer` sections 20, 22, 27, and 28.

```text
I hope this helps, let me know if you'd like, of course, certainly, here is a,
great question, you're absolutely right, that's an excellent point, let's dive in,
without further ado, here's what you need to know, in today's fast-paced, in the
dynamic world of, what if I told you, have you ever wondered, are you struggling
with, but here's the truth, but here's what nobody's saying, at its core, the real
question is, what really matters, fundamentally
```

Also hard-fail close variants such as `let's explore`, `let's break this down`, `now let's look at`, `as an AI language model`, and servile agreement phrases.

## Threshold derivation

state: not_applicable

Source block: parent-seed lines 185-194 assign hard-fail behavior. Any match blocks pass 1.

## Failure mode

The deliverable contains visible assistant residue or sales-script framing.
