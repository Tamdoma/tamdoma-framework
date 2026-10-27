# Design: contact-form-copy

## Binding decisions, verbatim

### B-contact: contact-method (operator, 2026-10-26: "In fact, create a normal form and we'll connect it to the email. Just make sure tom create forms, and that have no action for now, and we'll figure it out on a per build basis." then "1b")
Every satellite contact page carries a real designed form with named fields and no `action` for now. The endpoint is connected per build later. The page's no-reply line is removed. A site may go live with the form unconnected; going live does not check the form's action. Accepted cost: messages sent before connection are lost.

Not carried: every other decision in `issues/chart/satellite-generated-design/forks/` belongs to another leaf of this issue.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation: one script-boundary proof: prepare the fixture network's contact briefs and read them. No model run.

## Leaf architecture

Owned surfaces: `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-contact.md` (the no-reply note part and its validation line), the contact part list in `write-satellite-content/scripts/prepare-briefs.ts` if it names the part, and the comment in `write-satellite-content/test/content-weaver-contract.test.ts`.

Exclusions: the form markup (renderer-package-cutover); about and contact outlines (#409 outline part, off route for this chart).
