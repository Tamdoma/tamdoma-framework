# Design: contact-vendor-line

## Binding decisions, verbatim

Source: `issues/chart/satellite-content-output/forks/reader-output.md`, section Taken and its Corrections 1 and 2 (A, autopilot, 2026-10-29, round in door pane wA:pMT), quoted verbatim below. Each later correction binds over the earlier lines it names; where lines conflict, the later correction wins. Q1, Q2 and Q5 belong to sibling leaves of issue satellite-content-output and are excluded; Q3 has no leaf.

From Taken (A's pick under autopilot, 2026-10-29, `1a 2a 3a 4a 5a 6a`):

- Q4 = 4a: `page-kind-contact.md` states that the body names no form service or provider and describes no data collection, storage or privacy handling; the contact verify judgment states the same rule (one rule, writer and checker); contact repair removes such sentences rather than keeping them as facts. No new deterministic check. Reason: removes the topic rather than pattern-matching one spelling; no paid run needed. Rejected: 4b single-capital guard (misses lowercase names and privacy lines, false refusals on business details, B-R5); vendor word list; reading `contact-form.json`. Standing dissent: C (C-R6, deterministic backstop).
- Q6 = 6a: one issue, five leaves, no blocked-by. Reason: independent outcomes; shared files are not dependencies. Standing dissent: C (C-R9, three leaves by shared file).

From Correction 1, after the final-shape check (A, autopilot, 2026-10-29):

- Q4 (replaces the checker part of 4a): no checker reads contact body sentences (`copy-evidence.json` holds headings and opening paragraph only, C-F1; the rendered review judges design and function). The rule lives once in `page-kind-contact.md`: the body names no form service or provider and describes no data collection, storage or privacy handling. Repair of a contaminated contact body follows that rule. No new check. Model adherence is unproven without a paid writer run, stated as the cost. Standing dissent: C (deterministic backstop); B-R5 objections (hours such as "Monday", lowercase names, privacy lines with no proper noun) stand against it.
- Q6: one issue, four leaves (#477, #487, #474, #475), no blocked-by; #478 needs none.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation here: the product is writer instruction text, and the cheapest proof that the rule reaches the model in both modes is the deterministic rendered context, not a model run: render the batch writer's injected context (`_shared/scripts/inject-context.ts` with `--render`, the path the batch slots use) for a contact unit in first-write and in repair mode and read the rule from it, in the existing `write-satellite-content/test/contact-no-reply.test.ts` (which already proves the contact no-delivery rule from the same file) run by `bun run test:satellite-content`. Criterion 1 shows the base lacking the rule. Whether a writer obeys it is unproven and needs a paid writer run, which this leaf does not make; no grant is recorded. No new machinery.

## Leaf architecture

Owned surfaces: `write-satellite-content/subroutines/targeted/page-kind-contact.md` (one rule beside the existing no-form and delivery rule, and in its checklist line); `write-satellite-content/test/contact-no-reply.test.ts`.

Changed preconditions and their consumers: the contact writer's instructions gain one rule. Consumers: `write-satellite-batch` first-write and repair units for contact pages, through the injected subroutine. Open for the plan: whether the repair unit's injected context includes `page-kind-contact.md` for a contact page; if it does not, the rule's single home must still reach repair, and the plan names how without copying the rule into a second file (`subroutines/shared/cross-site-copy-rule.md` forbids restating copy rules).

Exclusions: no assembly or verify check; `prepare-briefs.ts` `contact_form_fact` unchanged; no vendor list; no change to `contact-form.json` or form wiring; existing contaminated bodies are repaired only when a network reruns content.
