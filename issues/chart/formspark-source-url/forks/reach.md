# Where the change reaches

## Question
Q1. Does the privacy copy rule gain a required line about the new fields?
Q2. Do sites already shipped get the fields in this chart?
Q3. Does the landing-copy field mapping table list the seven new fields?

### Carries
- forks/capture.md Taken (1a, 2b).

## Findings
- better-than-training · `.claude/skills/write-draft-landing-copy/SKILL.md:216-218`: privacy copy rule is "Standard privacy language / Form service data handling mention". Nothing about page address or campaign tags.
- better-than-training · same file Step 8: field mapping table documents form fields for GHL (name, email, phone).
- better-than-training · `dev-build-astro/subroutines/phases/page-assembly.md:110-118`: per-offer privacy split compares vendor names and purposes only, so a copy line does not change the split.
- Shipped sites live in client repos (e.g. clinique-la-roya registered in akrogon). Retrofitting means edits and redeploys per client repo, outside the framework destination.

## Taken
Operator 2026-10-11: "1a, 2a, 3a,"

Binding:
- Q1 1a: `write-draft-landing-copy` privacy copy rule requires one line stating that a form submission also records the page it was sent from, the first page of the visit and the campaign tags in its address, to know which ads bring inquiries. Shared rule, not per-site text. Research: Matomo GDPR notice https://matomo.org/faq/how-to/how-to-write-a-gdpr-compliant-privacy-notice/ and Terminus https://www.terminusapp.com/marketing-taxonomy-guide/privacy/ (2026-10-11): UTMs joined to contact data become personal data and the notice lists what is collected.
- Q2 2a: future builds only. Live client sites get the fields at their next rebuild or through their own chart in their own repo.
- Q3 3a: the Step 8 field mapping table lists `page_url`, `landing_url`, `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content` as hidden auto-filled fields, each mapped to a GoHighLevel custom field of the same name. GHL built-in attribution fields were not checked.
Foreclosed: 1b (undisclosed collection), 2b (per-client retrofit with live deploys), 3b (fields never wired into the CRM).
