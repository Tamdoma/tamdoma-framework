# blocks notes, slot A

Written before reading blocks-B.md, -C.md or -D.md.

## Q1 Audit pack URL Depth

- Pick (a): the rule points to arch-create-ia `kit/contracts.md` URL Rule (non-empty segments, at most 2, rows marked kept in the IA's decisions exempt); the combo exception and "count forward slashes" go; severity High unchanged. N4 late item, recommendation yes. Reason: the pack restates the old rule (`test-audit-deliverable/libraries/rules/architecture.md` URL Depth), which rule-shape Q1 forbids, and the slash count over-counts a trailing slash. Cost: stricter for 3-segment combo routes, so a no keeps the old text and the rule leaf leaves this file alone. Holds no handoff: the rule leaf drops this one file on a no.
- Rejected (b) remove: the audit runs when an operator asks for it, so its URL check is a function, not redundancy. (c) leave: a second, contradicting copy of the rule.

## Q2 IA script refusals

- Pick (a) add nothing. Reason: signpost 4 (fix the producer before adding checks): the URL Rule with one worked example per scope and the IA's uniqueness step are new producer text, and exact duplicate routes are already refused downstream by `family-membership.ts` `DUPLICATE_ROUTE` before page assembly. No N4 item.
- Rejected (b): four new refusals on a rule whose producer text has not run once; if IAs still break the rule after the leaf lands, that evidence opens new intake.

## Q3 `DUPLICATE_ROUTE` gaps

- Pick: one N4 late item, recommendation yes: the compare strips a trailing slash before grouping, so `/about` and `/about/` refuse like exact duplicates. Finalize-generated routes (404, thank-you, form error) and offer routes stay out: no record shows a collision, and offers run in their own mode. Holds no chart: a yes becomes new intake. Reason: Astro drops one page silently on a collision (measured), and the IA writes routes with trailing slashes while kit config spells them without.

## Q4 `TEMPLATE_NO_ROUTE`

- Pick: one N4 late item, recommendation yes: the finding's condition becomes "a template whose family has no page-map member". Holds the EmDash leaf's handoff only; a no cuts the EmDash leaf and rule-built sites stay unconvertible. The build leaf hands off without waiting: a conversion of a new rule-built site before the EmDash leaf lands stops loudly with `TEMPLATE_NO_ROUTE` (measured by B), no silent damage, and already converted sites are untouched.
