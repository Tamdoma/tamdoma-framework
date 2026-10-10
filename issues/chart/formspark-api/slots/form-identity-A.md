# Form identity notes, Slot A
Date: 2026-10-08.
- Today an offer has one form shared by all its variants; variant travels in `_redirect` only (page-assembly.md:92-108, formspark.md:73-75). Keep that: key `offer:<slug>`.
- Websites have no ID source today. Pages render forms per section from conversion.md form fields (local-business-website.md:624). Proposal: one form per purpose, key `site:<form-key>` with form-key derived from form_name the way formspark.md:68 already does. Two pages showing the same "Contact" form share one Formspark form. Different purposes (contact vs quote) get separate forms so notifications and spam settings can differ.
- Reject per page: burns the 100 slots, one dashboard paste per page, renamed routes create new forms.
- Reject one form for the whole site: mixes purposes in one inbox; also not how offers work today.
- Risk: renaming form_name creates a new form on rerun. Accept and report; the old form stays.
