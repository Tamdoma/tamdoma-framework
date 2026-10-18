# Brief: body-links

## What
`bodyLinks` reads body links with the repo's existing Markdown parser, so a link whose URL has balanced parentheses is read whole. Footer links and link order stay as today, and pool URLs are never rewritten.

## Why
The link regex stops a URL at its first `)`, so a dilutor such as `https://en.wikipedia.org/wiki/Eastside_(King_County,_Washington)` is never found, and every page assigned it fails assembly with `dilutor_link_missing` even after a rerun (#289).

## Done-criteria
1. A body with an assigned dilutor link whose URL has balanced parentheses assembles, and the full URL survives through finalization and network verification.
2. Removing that link, or replacing it with a different parenthesized URL, still fails `dilutor_link_missing`.
3. Images are not read as links, and footer links keep their current order relative to body links.
4. A recorded real writer body that passes today still yields the same links in the same order (A,B).
