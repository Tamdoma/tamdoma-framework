# URL Rules

## Slug Format

- Lowercase ASCII letters and digits.
- Hyphens separate words.
- No leading hyphen, trailing hyphen, underscores, spaces, or trailing slash.
- Maximum slug length is 50 characters excluding parent path.
- url_path is / for home or slash-prefixed path segments without a trailing slash.

## Reserved Slugs

Reserved slugs are home, index, admin, wp-admin, api, sitemap, robots, feed, and rss.

## Depth

Depth starts at 0 for home. Generated pages must not exceed depth 3.

## Identity

url_path is the canonical per-page identity for downstream leaves. Downstream code must not key pages by display_title or array index.
