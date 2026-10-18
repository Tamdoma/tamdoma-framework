# Ecommerce capture verdict

- revision: 0cc83248a47e081496346c5ad1ae5ec467304f64
- recorded_at: 2026-10-18T08:36:33.797Z
- command: bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case ecommerce --page-variant omit-fact

Purchase facts per written product page, read from the consumer product record
and matched against the page body before <!-- METADATA -->.

| page | fact | state | verdict |
| --- | --- | --- | --- |
| camp-kit | sale_quantity | not_applicable | n/a |
| camp-kit | storage_handling | not_applicable | n/a |
| camp-kit | bundle_fulfilment | known | present |
| cooler-tote | sale_quantity | not_applicable | n/a |
| cooler-tote | storage_handling | known | absent |
| cooler-tote | bundle_fulfilment | not_applicable | n/a |
| pantry-pack | sale_quantity | known | present |
| pantry-pack | storage_handling | not_applicable | n/a |
| pantry-pack | bundle_fulfilment | not_applicable | n/a |
