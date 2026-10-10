# Form identity merged view
Date: 2026-10-08. Sources: form-identity-A.md, form-identity-B.md.
- M1 One Formspark form per purpose within a scope: site or one offer. Repeated placements, pages and variants of the same purpose reuse one ID. (A,B)
- M2 Offers: one form per offer, shared by all its variants, as today (page-assembly.md:92-104, two-offer fixture). Offers never share an entry. (A,B)
- M3 Websites: separate forms only for purposes the build actually declares (e.g. contact vs quote), never a pre-made list. No-form builds make no calls. (A,B)
- M4 Key: explicit key like `site/contact` or `offer/<slug>/lead`, chosen once in prep and saved in formspark.yaml. A first proposed deriving it from form_name; B: name/route edits must not create a new form. A accepts B. (B)
- M5 Rejected: one form per client (breaks offer isolation, mixes inboxes); one per page or variant (burns slots and pastes); deriving identity from name, route or (action, source). (A,B)
- M6 Follow-on for the leaf: forms-config schema and validator expect one declaration per action, but several pages can share one form. Matching must use route + action and check the selected entry (forms-config.md:68-71, form-integration.md:70-76). (B)
- M7 Renamed route leaves a stale declaration; offer slug rename needs explicit rebinding. Settle the retirement contract in the leaf, no auto-detection. (B)
