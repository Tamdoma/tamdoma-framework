# Brief: copy-rules

## What
`write-draft-landing-copy` privacy copy rule requires one line telling visitors that a form submission also records the page it was sent from, the first page of the visit and the campaign tags in its address, and why. Its Step 8 field mapping table lists the seven hidden fields with their GoHighLevel mapping.

## Why
The new hidden fields (leaf source-fields) attach page and campaign data to every lead. Visitors must be told, and whoever wires forms into GoHighLevel must know the fields exist.

## Done-criteria
1. The privacy copy rule in `write-draft-landing-copy` requires a line disclosing that a form submission also records the sending page, the first page of the visit and its campaign tags, with the purpose of knowing which ads bring inquiries.
2. The Step 8 field mapping table lists `page_url`, `landing_url`, `utm_source`, `utm_medium`, `utm_campaign`, `utm_term` and `utm_content` as hidden auto-filled fields, each mapped to a GoHighLevel custom field of the same name.
