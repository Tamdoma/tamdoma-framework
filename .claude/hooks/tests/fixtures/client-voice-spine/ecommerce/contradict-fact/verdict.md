# Ecommerce capture verdict

- revision: 439b0360e37fc4f03858a8fb0351d56827ec0a45
- recorded_at: 2026-10-18T09:51:47.470Z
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
