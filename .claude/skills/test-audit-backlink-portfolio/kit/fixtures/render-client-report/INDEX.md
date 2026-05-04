# render-client-report Fixtures

Eight fixture cases for client report rendering. Cases 01-03 expect markdown output. Cases 04-08 expect structured RenderError JSON. Resolver mode for this issue is mock because [15]/[16] live kit directories are absent.

| case | expected | notes |
|---|---|---|
| 01-baseline-clean | render | first-run, no prior, zero toxicity |
| 02-populated-second-run | render | populated diff, full toxicity |
| 03-justification-override | render | override status, banner expected |
| 04-citation-miss | error | unknown citation key |
| 05-duplicate-key | error | same key in two kits |
| 06-missing-file | error | index points to missing file |
| 07-string-mismatch | error | file citation string differs from index row |
| 08-missing-caveat | error | required caveat field absent |
