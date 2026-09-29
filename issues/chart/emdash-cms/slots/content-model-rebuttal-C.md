# Rebuttal C: content-model

Conceded: the settings correction stands. `guides/site-settings.mdx:12-16` lists fixed General, Social and SEO keys, and custom keys exist only for plugin settings (`plugins/creating-plugins/settings.mdx`). Contact details belong in the `site` entry.

Two disagreements.

## 1. A `hidden` collection hides the entry clients must edit (2a, line 25)
`themes/seed-files.mdx:196` (collection properties): `hidden` "hides the generated sidebar link, command palette link, and dashboard quick action; the collection stays reachable by URL and API." A client changing phone, hours or footer text has no way to find the `site` entry from the admin. That defeats the lock that all content is editable from the dashboard.

Replace line 25 with: "Header, footer text and structured contact details (phone, address, hours) go in one `site` entry in a visible `site` collection with `admin.quickCreate: false` and `routable: false` (no public URL, no sitemap entry, `seed-files.mdx:194-196`). The template fetches the first entry. Per-page meta becomes each entry's SEO panel."

`routable: false` matters on its own: without it the entry needs a slug and gets a URL under `/{collection}/{slug}` (`guides/seo.mdx:131`).

## 2. 3b misstates C's trigger (line 38)
C's round (content-model-C.md:33) flips a section to one block per item when an item "carries markup beyond a single link", meaning bold, a list, or two or more links. The merge says "more than one link", which lets a bulleted answer land in a plain text box where the Markdown pass renders it as a paragraph.

Replace "If any item has more than one link" with "If any item carries markup beyond a single link (bold, a list, or several links)".

The rest of the merge matches C's round, including 3a as the recommended path and the "two shapes" cost of 3b.
