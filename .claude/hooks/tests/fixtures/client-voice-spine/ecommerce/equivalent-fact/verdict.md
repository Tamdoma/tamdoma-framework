# Ecommerce capture verdict

- revision: c1897ca5b792bcc22305afab2a7a1d8ee0a596f7
- recorded_at: 2026-11-25T23:19:57.867Z
- command: bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case ecommerce --page-variant equivalent-fact

Purchase facts per written product page, read from the consumer product record
and matched against the page body before <!-- METADATA -->.

| page | fact | state | verdict |
| --- | --- | --- | --- |
| camp-kit | sale_quantity | known | present |
| camp-kit | storage_handling | not_applicable | n/a |
| camp-kit | bundle_fulfilment | known | present |
| cooler-tote | sale_quantity | known | present |
| cooler-tote | storage_handling | known | present |
| cooler-tote | bundle_fulfilment | not_applicable | n/a |
| pantry-pack | sale_quantity | known | absent |
| pantry-pack | storage_handling | not_applicable | n/a |
| pantry-pack | bundle_fulfilment | not_applicable | n/a |
