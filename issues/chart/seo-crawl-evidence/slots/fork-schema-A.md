# Schema capture, Slot A notes

Inspected main 92b9f3131, 2026-10-13.

## Facts
- The pull hardcodes `structured_data_extraction: 'not_captured'` (`integrations/seo-spider/shared.ts:690`). The `--config` profile is passed by name from the remote config dir (:480-493). Only the `full` tier exports `Structured Data:All` (:144). No profile file lives in the repo. `docs/spider-config.md:37` tells the operator to save profiles in the GUI.
- Screaming Frog user guide, configuration, checked 2026-10-13 (https://www.screamingfrog.co.uk/seo-spider/user-guide/configuration/#structured-data): extraction is off by default and enabled per format (JSON-LD, Microdata, RDFa). Schema.org and Google rich-result validation are available only with a format on.
- Screaming Frog user guide, general, command line section, checked 2026-10-13 (https://www.screamingfrog.co.uk/seo-spider/user-guide/general/): no CLI flag sets crawl settings. "You will need to use the user interface to set the exact configuration you wish." `--config` supplies a saved file. `--export-tabs` and `--bulk-export` take comma lists.
- On the callbullseye crawl the `Structured Data:All` export had 156 rows and 0 types. From that output alone, "extraction off" and "site has no schema" look the same.

## Options
- O1. Approved SF profile. An operator saves one profile in the GUI with JSON-LD, Microdata, RDFa, Schema.org validation and Google rich-result validation on. The binary is versioned in the repo with its sha256. The pull uploads it, or checks that the remote file's hash matches, and passes it with `--config`. The manifest says `enabled` only when the approved hash was used, otherwise `not_captured`. Exports add the structured-data detail tabs or bulk exports. Uses the crawl the audit already runs, including JS rendering, so JSON-LD injected by scripts is seen. Breaks later: a new SF version may rewrite or reject the profile (hash drift), only a GUI session can change it, and a combined profile couples schema to other crawl settings.
- O2. Separate collector. A script fetches each crawled HTML URL and parses JSON-LD, Microdata and RDFa. Versioned as code, with no GUI. Breaks later: script-injected JSON-LD is missed unless we render pages, we'd own Google rich-result rules ourselves, it makes a second request pass on client sites, and its pages can drift from the crawl's.
- O3. Label fix only (derive `enabled` from config name). Rejected: it invents evidence.

## Recommendation
O1. The validation rules are SF's and Google-aligned, the crawl already renders JS, and the hash binds the manifest claim to a proven file. Proof: one crawl with the approved profile on a page with known JSON-LD shows its types, and one crawl without it shows `not_captured`.

## Human-only prerequisite
The operator saves the profile in the GUI over RDP and hands the file over. Owner: operator, pending.

## Pitfalls
- Don't infer `enabled` from row counts.
- SF version upgrades can invalidate the profile. Record the SF version with the hash and fail loudly on a mismatch.
- The profile also carries crawl settings (JS rendering). Make it the existing js-rendered profile plus structured data, or decide that in a fork.
