# Needs sheet

Checked 2026-10-13. Values are never written here.

## N1. Google API key for PageSpeed Insights and CrUX
- Purpose: lab speed (PSI API) and field data (CrUX API) for every eligible page (forks page-speed-source 4a, speed-quota 5a, field-origin 6a).
- Consumers: the page speed leaf.
- Permissions: one Google Cloud project with "PageSpeed Insights API" and "Chrome UX Report API" enabled. One API key restricted to those two APIs.
- Steps: 1) Open https://console.cloud.google.com/ and pick or create a project. 2) APIs & Services > Library: enable "PageSpeed Insights API" and "Chrome UX Report API". 3) APIs & Services > Credentials > Create credentials > API key. 4) Edit the key: API restrictions > Restrict key, tick both APIs, save. 5) Add one line `PAGESPEED_API_KEY=<key>` to `/home/ivan/Work/infra/tamdoma/framework/.env`.
- Sources: https://developers.google.com/speed/docs/insights/v5/get-started (updated 2025-08-28), https://developer.chrome.com/docs/crux/api, both checked 2026-10-13.
- Done: the name is present in `.env`, and one PSI and one CrUX call succeed with it (door proof).
- Status: done 2026-10-13. Proof in [page-speed-source](forks/page-speed-source.md).

## N2. Approved Screaming Frog audit profile
- Purpose: schema capture and stored page source in the same crawl (forks schema-capture 1a, schema-values 2a).
- Consumers: the schema capture leaf and the schema values leaf.
- Steps: 1) RDP to the crawl VPS and open Screaming Frog. 2) Config > Profiles > Load: `js-rendered`. 3) Config > Spider > Extraction: tick JSON-LD, Microdata, RDFa, Schema.org Validation and Google Rich Result Feature Validation. Leave Case-Sensitive off. Tick Store HTML and Store Rendered HTML. 4) Config > Profiles > Save As: `technical-audit-v1`. 5) Change nothing else. Tell the door when it's saved.
- Destination: `C:/Users/<ssh-user>/.ScreamingFrogSEOSpider/technical-audit-v1.seospiderconfig` on the VPS. The door then copies it to `integrations/seo-spider/profiles/` for the digest and inspection.
- Sources: https://www.screamingfrog.co.uk/seo-spider/user-guide/configuration/ and https://www.screamingfrog.co.uk/seo-spider/user-guide/general/, checked 2026-10-13.
- Done: the file exists on the VPS, and a test crawl with it shows schema types, the validation report and page source (door proof).
- Status: done 2026-10-13. `js-rendered` lives in `C:/Users/adwinistrator/.ScreamingFrogSEOSpider/`. Proof in [schema-capture](forks/schema-capture.md#proof-2026-10-13) and [schema-values](forks/schema-values.md#proof-2026-10-13).
