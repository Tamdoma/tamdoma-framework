# Provenance rebuttal, Slot B

Date: 2026-10-08. Disagreements only.

## M9: withdraw my two-path recommendation

I do not hold my original position. Prefer A's single per-client `/.spec/shared/business/integrations/formspark.yaml`, replacing both old intake paths without compatibility copies. My original objection targeted a new canonical file plus duplicate receipts (`issues/chart/formspark-api/slots/provenance-B.md:80`), which A does not propose. Keeping old filenames saves path edits but does not avoid the required parser, readiness and caller changes. The existing intake has no fixed parseable shape (`.claude/skills/_shared/subroutines/forms/formspark.md:131-135`, inspected 2026-10-08).

One file must still preserve explicit offer/form selection. Current assembly binds each offer to its own intake and forbids shared fallback (`.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md:92-104`, inspected 2026-10-08). Replacing those paths requires selecting the exact logical entry and verifying its owner, form ID, recorded workspace and readiness, rather than selecting any ready entry in the client registry. Retain the isolation guarantee while changing its mechanism. Offer reservation records `forms_source_ref` (`.claude/skills/dev-build-astro/subroutines/prep/offer-reservation.md:77,87-89`), and declaration provenance currently checks an existing file (`.claude/skills/_shared/schemas/forms-config.md:43`, both inspected 2026-10-08). Update those consumers and validation together so the shared path proves the selected entry's binding. Exact logical identity remains with the later form-identity fork.
