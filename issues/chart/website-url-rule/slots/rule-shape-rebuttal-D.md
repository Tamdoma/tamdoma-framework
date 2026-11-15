# Rebuttal: rule-shape (slot D)

Disagreement only. I withdraw my own positions on differing points 1 (Q4 parent requirement), 2 (Q5 feature default) and 4 (Q2 specialised hub children). The operator approved the four Buffalo town pages and the facility pages in that shape, and B's Q5 line keeps the page-or-section decision out of a URL rule.

## Q7 `site-architecture-guide.md`: "Leave it" (A)

I disagree with leaving it. A's reason is that it serves existing-site audits and rule-built sites pass. Two things in the file say otherwise.

- It is read on new builds, not only on audits of existing sites. test-audit-technical-seo `SKILL.md` `context_loading.targets` loads it for `phases/whole-skill-planning`, `phases/whole-skill-validation`, `planning/content-cluster-mapping` and `validation/content-cluster-validation`. The local blueprint dispatches the skill on routes `planning-local` and `validation-local` (`workspaces/website/blueprints/local-business-website.md` phases). `subroutines/phases/whole-skill-validation.md` V3 points to the guide for "URL structure ... site depth".
- Its Site Depth section is a worked example of the old shape with a third counting convention: "Level 2: /services, /about", "Level 3: /services/plumbing", "Level 4: /services/plumbing/drain-cleaning", and the same 3-segment URL appears as the good example in its URL structure table. The merged Q1 line says other files keep no pattern and other examples use the IA's routes. This file breaks that line on a route every new build runs.

Smallest change that removes it: the section says click depth is counted in links from home, path segments are the IA's concern, and the two example URLs lose `/services/`. No threshold changes, so nothing changes in what the audit reports. That keeps A's point that the 5+ flag stays as it is.

## Q2 sub-question, merged line "Specialised child pages ... may sit at `/<category>/<child>/`" (A,B)

Accepted, with one missing consequence the line should carry: a child placed there can never get a nested town page under the cap, so a later town page for it takes the hyphen form. Without that sentence the rule section gives the IA writer no answer for that case, and the Q4 line "the hyphen form only when a business record picks it" would forbid the only shape left.
