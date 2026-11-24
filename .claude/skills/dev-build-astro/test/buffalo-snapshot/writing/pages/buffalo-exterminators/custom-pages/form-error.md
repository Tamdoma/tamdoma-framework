---
created: 2026-11-19
skill: write-content
status: draft
business: "Buffalo Exterminators"
page_type: custom
slug: "form-error"
route: "/form-error"
---

<!-- section: hero-minimal -->
# Your Form Did Not Send

Your request didn't reach us, and you didn't do anything wrong.

Try the form again, or call us and we'll take care of it over the phone. We're open 24/7.

[Try the form again](/contact)

<!-- section: location-details -->
## Call Us

- Buffalo and Sanborn: [716-800-2847](tel:+17168002847)
- Niagara Falls: [716-247-4090](tel:+17162474090)

<!-- METADATA -->

## Handoff Notes

- Completed: hero-minimal and location-details, written from `status-pages-draft.md` under the #718 status-page standard. About 60 words. No hook, value proposition or CTA button line, by design.
- Decisions: H1 kept from the draft and matches meta-mapping.md. It states the form did not send. The page is noindex, out of navigation and out of the sitemap, and is the Formspark error redirect target (integrations/formspark.yaml, goals/conversion.md). Title tag: "Form Error, Please Call Us - Buffalo Exterminators". Meta description: "Your form did not go through. Please try again or call Buffalo Exterminators at 716-800-2847. We are open 24/7 for pest problems across the Buffalo Metro Area." Title tag and description are SEO fields, not page copy. 24/7 and both phone numbers (716-800-2847 for Buffalo and Sanborn, 716-247-4090 for Niagara Falls) come from business/info.md. The number shared by two offices is written once. The retry link goes to `/contact`, as in the draft. The "Call Us" H2 is added so the location-details section has a heading, as every section does.
- Open: This page has no unit spec and no manifest entry yet. Local prep cannot map SECONDARY pages until the framework update that carries #718. Prep was not run. Once that update is applied, prep must create the spec and manifest entry for `/form-error`.
