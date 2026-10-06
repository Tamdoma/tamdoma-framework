# Humanizer and SEO Reconciliation

This library binds `humanizer-contract@2.5.1` and `seo-conversion-blueprint@6.0` for `write-content` draft-time composition. It exists for the narrow places where a humanizer rule can appear to conflict with an SEO conversion requirement.

## Cumulative-signals caveat

> No single rule in this contract is dispositive on its own. Em dashes alone are not proof of AI. Banned vocabulary alone is not proof. The contract works on cumulative signals, which is why thresholds are density-based rather than binary. The kit must store this caveat verbatim so future maintainers do not turn a probabilistic checklist into a brittle banlist.

## Default resolution rule

SEO wins where a keyword-required anchor phrase contains a humanizer-flagged token. Humanizer wins everywhere else. This default applies across every carve-out below unless a carve-out states a narrower rule.

## Carve-outs

### Rule-of-three vs semantic clustering

Conflict definition: Humanizer rule `formulaic-sentences` flags formulaic rule-of-three phrasing when repeated triads make the copy feel generated. SEO blueprint principle 2 requires semantic clustering, so a section may need multiple related entities close together.

Resolution rule: Keep the semantic cluster, but do not force it into a repeated three-item cadence. Use the number of entities the page actually needs, vary sentence shape, and break the cluster across sentences when density starts to sound patterned.

### Significance inflation vs entity anchoring

Conflict definition: Humanizer rules `promotional-tone` and `banned-words` flag inflated importance language and promotional overstatement. SEO blueprint principle 5 requires entity anchoring, which can tempt the writer to overclaim why every entity matters.

Resolution rule: Anchor entities with concrete facts, use cases, locations, products, or audience needs instead of importance language. SEO wins only when a required entity phrase must appear; humanizer wins against inflated claims around that entity.

### Signposting vs conversion-funnel CTAs

Conflict definition: Humanizer rule `filler-substitutions` flags stock filler transitions and obvious signposting for replacement. SEO blueprint principle 10 requires conversion-funnel CTAs and clear movement from informational value to action.

Resolution rule: Keep the CTA path, but make the transition specific to the reader's next decision. Avoid stock signposts such as "in conclusion" or "next, let's explore"; use the page's actual context to move into the action.

### Copula avoidance vs SPO integrity

Conflict definition: Humanizer rule `voice-and-rhythm` discourages repetitive copula-heavy sentences that flatten rhythm. SEO blueprint principle 3 requires subject-predicate-object integrity so the brand, service, and outcome stay semantically clear.

Resolution rule: Preserve clear subject-predicate-object meaning first. Where repeated "is/are" structures accumulate, revise the verb or sentence order without breaking the subject, action, and object relationship.

### Hyphenated word-pair overuse vs keyword-anchor compounds

Conflict definition: Humanizer rule `formatting-tells` flags overuse of hyphenated word pairs because they can become a generated-style tic. SEO requirements sometimes need exact keyword-anchor compounds that include hyphens or fixed modifier pairs.

Resolution rule: SEO wins where an exact keyword-required anchor phrase contains a humanizer-flagged token. Humanizer wins everywhere else: drop ornamental hyphen pairs, use plain modifiers, or rewrite the sentence around the required phrase.

### Em-dash density vs authorial emphasis

Conflict definition: Humanizer rule `em-dash` flags em-dash density as a cumulative signal. SEO blueprint prose allows authorial emphasis when it improves information gain or conversion clarity.

Resolution rule: Keep emphasis only when it changes meaning or reader momentum. Replace repeated em-dash emphasis with sentence breaks, colons, parentheses, or simpler clause order once a section starts to cluster the pattern.

## Composition order

Apply both contracts before brand voice. Pass-1 hard-fail rules from `humanizer-contract` cannot be overridden by SEO requirements or brand voice. Pass-1 density-capped rules are cumulative-signal constraints: brand voice can influence the specific rewrite choice, but it cannot exempt a section from density thresholds. See `_principles/principles-write.md` `## Avoid AI-tells at draft time` for the matching skill-wide writing principle.
