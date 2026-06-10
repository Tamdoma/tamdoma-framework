# Ahrefs Signal Reference Index

## Citation string format

`<publisher>, <source title>, retrieved <date ISO>`

- Preserve the publisher and source title byte-for-byte across frontmatter, entry body, and this index.
- Use `retrieved 2026-05-04` for the implementation research snapshot inherited from issue [15].

## Signals

| citation_key | signal | citation_string | file | binds_to_subroutines |
|---|---|---|---|---|
| ahrefs-domain-rating | domain_rating_source | Ahrefs, Domain Rating, retrieved 2026-05-04 | ahrefs-domain-rating.md | analysis/ahrefs-spam-signals |
| ahrefs-is-spam-field | is_spam | Ahrefs, All backlinks API is_spam field, retrieved 2026-05-04 | ahrefs-is-spam-field.md | analysis/ahrefs-spam-signals |
| ahrefs-link-attributes | link_type and rel attributes | Ahrefs, All backlinks API link attributes, retrieved 2026-05-04 | ahrefs-link-attributes.md | analysis/ahrefs-spam-signals |
| ahrefs-no-spam-score-note | anti-folklore guard | Ahrefs, No predefined numeric spam score note, retrieved 2026-05-04 | ahrefs-no-spam-score-note.md | analysis/ahrefs-spam-signals |
| ahrefs-pricing | API v3 unit consumption | Ahrefs, API v3 unit consumption, retrieved 2026-06-10 | ahrefs-pricing.md | phases/whole-skill-setup; prep/ahrefs-credentials-doctor; data/ahrefs-backlinks-pull; data/ahrefs-anchors-pull; data/ahrefs-referring-domains-pull; data/ahrefs-competitor-pull |
| ahrefs-traffic | traffic | Ahrefs, Organic traffic metrics, retrieved 2026-05-04 | ahrefs-traffic.md | analysis/ahrefs-spam-signals |
| ahrefs-url-rating | url_rating_source | Ahrefs, URL Rating, retrieved 2026-05-04 | ahrefs-url-rating.md | analysis/ahrefs-spam-signals |
| google-link-attributes | sponsored and ugc rel values | Google Search Central, Qualify outbound links, retrieved 2026-05-04 | google-link-attributes.md | analysis/ahrefs-spam-signals |

## Runtime lookup contract

Validators and renderers resolve Ahrefs signal citation keys against this index. A missing key is a hard fail: the validator must refuse the report.
