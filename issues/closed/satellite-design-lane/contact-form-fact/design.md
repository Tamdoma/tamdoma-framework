# Design: contact-form-fact

## Binding decisions, verbatim

### Design lane (issues/chart/satellite-design-lane/forks/design-lane.md, `## Taken` and `## Taken (correction, 2026-10-27, leaf review)`; A's autopilot picks, not operator words)

**Q6 (A's pick).** The contact brief carries one fact: the page renders a contact form whose messages are not delivered. page-kind-contact tells the writer not to claim the page has no form, nor that a message is sent, stored, received or answered. When design-prep admits a site's first package cycle, it also admits a narrow repair of that site's contact page units through the existing writer repair lane (body and evidence-draft meta, with its evidence and assembly procedure) using the same in-phase content detour display-copy units already use; consistent copy passes unchanged. The form stays (B-contact). Reason: fixes the contradiction in retained copy, not only future writing (B's rebuttal adopted). Rejected: removing the form, adding an endpoint, a literal no-form sentence blacklist, forward-only fix. Dissent: none.
**Q6 correction (A's pick).** Forward fix only: the contact brief carries the fact (the page renders a contact form whose messages are not delivered) and page-kind-contact forbids claiming no form, sending, storing, receipt or reply. No content-verify or design-prep repair of retained copy: it would need four new mechanisms (review evidence surface, repair-brief fact, a new finding code with its own cap, scope admission) for a one-time migration of consumer data, while the cause is removed at the source. Stated limit: pre-fix copy is repaired once by the consumer (open the site in an update cycle and re-enter content-review, or edit). Standing dissent (B, rebuttal Q6 and check 1): forward-only leaves the reported contradiction on already-written sites.

### Locks carried

- Operator values (INTAKE.md Source: operator 2026-10-27T19:03Z, verbatim): "Always lean towards removing code and removing bloated overengineered subsystems if that helps resolving the problem and making things faster, cheaper and better quality."

From issues/closed/satellite-generated-design/renderer-package-cutover/design.md:

### B-contact: contact-method (operator, 2026-10-26: "In fact, create a normal form and we'll connect it to the email. Just make sure tom create forms, and that have no action for now, and we'll figure it out on a per build basis." then "1b")
Every satellite contact page carries a real designed form with named fields and no `action` for now. The endpoint is connected per build later. The page's no-reply line is removed. A site may go live with the form unconnected; going live does not check the form's action. Accepted cost: messages sent before connection are lost.


Excluded: decisions Q1-Q5; locks B-frozen, B-built.
## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation: proof runs prepare-briefs.ts on a temporary fixture network and reads the written briefs; the writer model is not called (the brief is this leaf's boundary). No machinery.

## Leaf architecture

Owned: `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` (contact brief field; `briefJson`), `page-brief.schema.json` (declares the field; the schema disallows undeclared properties), `subroutines/targeted/page-kind-contact.md` (LLM Template reads the fact and states the rule), tests.

- Consumers of the brief: the writer batch skill reading the page brief, and `verify-network.ts` `repairBrief` which copies stored briefs. Open for the plan: confirm the new field passes through repairBrief unchanged.
- Stated limit: contact copy written before this change is repaired once by the consumer (open the site in an update cycle and re-enter content-review, or edit). No repair route is added.
- Excluded: removing the form, a delivery endpoint, a sentence blacklist.
