# Disavow Rules Sources Considered

Retrieval date for web sources: 2026-05-03.

## Adopted Sources

| source_id | source | admissibility | used for |
|---|---|---|---|
| `gsc-disavow-help-2026-05-03` | Google Search Console Help, Disavow links to your site, https://support.google.com/webmasters/answer/2648487?hl=en | Primary. Official upload and file-format source. | File format, line limits, comments, property scope, replacement behavior, caution threshold. |
| `gsc-manual-actions-2026-05-03` | Google Search Console Help, Manual actions report, https://support.google.com/webmasters/answer/9044175?hl=en | Primary. Official manual-action cleanup source. | Good-faith cleanup posture and `domain:` operator convenience during reconsideration. |
| `google-link-attrs-2026-05-03` | Google Search Central, Qualify your outbound links to Google, https://developers.google.com/search/docs/crawling-indexing/qualify-outbound-links | Primary. Official sponsored and UGC relationship source. | Sponsored/UGC override before candidate construction. |
| `johnmu-tld-bsky-2026-03-06` | John Mueller Bluesky post, https://bsky.app/profile/johnmu.com/post/3mgg2cwa7fc2k | Primary social statement from Google Search Advocate. Not part of official help docs. | TLD upload token `domain:abc`; reviewer caution and no carve-out caveat. |
| `ahrefs-no-predefined-metric-2025-10-31` | Ahrefs Help Center article on whether Ahrefs provides a predefined backlink toxicity metric, https://help.ahrefs.com/en/articles/2139339 | Vendor source. | Reject vendor-native direct metric input inside [11]; [15] owns normalized vendor-signal provenance. |
| `ahrefs-disavow-guide-2026-05-03` | Ahrefs blog, Google's Disavow Links Tool: The Complete Guide, https://ahrefs.com/blog/google-disavow-links/ | Third-party operational guide with examples. | Prior-file cumulative caution, suspicious link-pattern examples, domain-vs-URL handling guidance as non-format corroboration. |
| `ahrefs-remove-backlinks-2026-05-03` | Ahrefs blog, How To Remove Backlinks, https://ahrefs.com/blog/remove-backlinks/ | Third-party operational guide with case examples. | Removal-before-disavow discipline and caution against acting on generic third-party labels alone. |
| `ahrefs-toxic-disavow-experiment-2024-08-29` | Ahrefs blog, I Disavowed "Toxic Backlinks": Here's What Happened, https://ahrefs.com/blog/toxic-backlink-disavowal/ | Third-party experiment. | Reject automated broad disavow based only on third-party toxicity labels. |
| `kinsta-negative-seo-case-2026-05-03` | Kinsta, Negative SEO Case Study, https://kinsta.com/blog/negative-seo/ | Third-party case-study-backed source. | Pattern-based negative-SEO cleanup context; supports analyst review, not automatic broad upload. |
| `gsqi-disavow-removal-case-2026-05-03` | G-Squared Interactive, disavow-file removal case study, https://www.gsqi.com/marketing-blog/google-disavow-file-case-study/ | Third-party case-study-backed source. | Reject always-on maintenance disavow and broad historical carryover without analyst review. |
| `seroundtable-tld-2026-03-11` | Search Engine Roundtable, Google Lets You Disavow Links From An Entire Top Level Domain, https://www.seroundtable.com/google-disavow-tld-41061.html | Third-party report. Limited corroboration only. | Corroborates the public TLD-disavow discussion; runtime token authority remains Mueller's Bluesky post. |

## Precise Source Notes

- `gsc-disavow-help-2026-05-03`: Google says the tool is advanced and should be used carefully; the file allows one URL or one `domain:` entry per line; comments begin with `#`; maximum URL length is 2,048 characters; maximum file size is 100,000 lines including blank/comment lines and 2 MB; a newly uploaded list replaces the existing property list.
- `gsc-manual-actions-2026-05-03`: Google's manual-action workflow says to remove artificial links when possible, disavow the links that cannot be removed, document cleanup, and avoid blindly adding all backlinks.
- `google-link-attrs-2026-05-03`: Google identifies `rel="sponsored"` for paid placements and `rel="ugc"` for user-generated content.
- `johnmu-tld-bsky-2026-03-06`: Mueller gave the exact TLD token as `domain:abc` and warned that specific domains cannot be carved out from that TLD rule.
- `ahrefs-no-predefined-metric-2025-10-31`: Ahrefs says it does not provide a single predefined backlink metric for this purpose and recommends lower-quality filters such as DR, organic traffic, and external-link counts instead.
- `seroundtable-tld-2026-03-11`: Search Engine Roundtable reports the public TLD-disavow discussion and cites Mueller's caution; used as corroboration, not as the runtime syntax authority.

## Rejected Or Limited Sources

| source | verdict | reason |
|---|---|---|
| SEO forum and Reddit anecdotes | Rejected for adopted rules. | Useful for context only; not stable enough for framework rule adoption. |
| Agency blog posts with no disclosed example data | Rejected for adopted rules. | Opinion-only or promotional; may be noted in analyst training but not in this kit. |
| TLD-disavow reposts that cite Mueller indirectly | Limited. | Used only to corroborate the public discussion. The runtime token is pinned to Mueller's Bluesky post. |
