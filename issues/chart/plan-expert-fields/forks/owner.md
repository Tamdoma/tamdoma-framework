# Owner of the dropped expert fields

## Question
Who owns the Organization answer author that live-replay's rehearsal hit at network-comparison?

### Carries
- live-replay report blocker #6: "Owner: plan-script (pass expert fields into `renderSiteSchema`; consider `expert_title` → `jobTitle`)."

## Findings
- The recorded dist has Person "Marta Ruiz" with a job title, so this is a regression in the current plan pipe.
- plan-script is merged.

## Taken
Operator 2026-09-28: "whatever needs to be done", after "You are my complete replacement." Watcher decision under that authority: plan-script side owns it as a new leaf, restoring both `expert_name` and `expert_title`, the latter as `jobTitle`, to match recorded output. Foreclosed: loosening the audit, changing fixture config.
