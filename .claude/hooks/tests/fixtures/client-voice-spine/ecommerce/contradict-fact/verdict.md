# Ecommerce capture verdict

- revision: b30fbb0c0aa8b68b902ba0b311996f8381010e45
- recorded_at: 2026-10-18T10:36:16.620Z
- command: bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case ecommerce --page-variant contradict-fact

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
| pantry-pack | sale_quantity | known | present |
| pantry-pack | storage_handling | not_applicable | n/a |
| pantry-pack | bundle_fulfilment | not_applicable | n/a |
