# Slot B rebuttal

## R1 — Title still needs a rule for existing customization

The title option says it replaces the default heading and adds “no new name,” but an upload form may already carry `_email.template.title`. That control is already supported by `.claude/skills/_shared/libraries/formspark/INDEX.md:89-90`. Emitting another input creates duplicate controls, while replacing the existing value silently removes the site's title.

Before recommending this option, specify one title input whose value preserves any existing title and adds the retention sentence, or explicitly choose to replace custom titles too. Form-integration must check uniqueness and the chosen behavior. The last live submission should test the final composed title and email read-back. I still prefer the ordinary notice field because its email mechanism is already proven and it does not take over existing email customization.

Evidence: **better-than-training**, repository control-field contract cited above, read 2026-10-15; Formspark's [notification-email documentation](https://documentation.formspark.io/customization/notification-email.html), read 2026-10-15, documents the title as customizable text. **Operator evidence:** P5 email read-back in `issues/chart/form-uploads/forks/botpoison-csp.md:27`, 2026-10-15, proves ordinary submitted fields appear in the notification.
