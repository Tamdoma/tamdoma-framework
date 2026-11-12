# Brief: supplied-url-inventory

## What

`.claude/skills/test-audit-technical-seo/scripts/build-redirect-inventory.ts` builds the existing-URL inventory from the sources the run names:

- `--target-url <origin>` runs or binds a crawl exactly as today.
- `--url-list <label>=<path>`, repeatable: a plain text file, one absolute URL or root-relative path per line; blank lines are skipped. Labels match `[a-z0-9-]+` and are split from the path at the first `=`; `crawl` and `prior-map` are reserved. (A,C)
- `--origin <origin>` names the old origin when no crawl runs, normalized with `URL.origin`, a path or query refused; with a crawl it must equal the crawl's origin. (A,C)
- `--prior-map <path>`: an approved redirect map from an earlier run; its `redirect`, `merged` and `external` sources enter as source `prior-map`.

A run names at least one crawl or list (the prior map does not count), and the result has at least one entry. List rows: `http`/`https` and the www/apex twin of the origin host (the host with a leading `www.` added or removed, nothing else) fold into the origin; a row on any other host, or a line that is neither an absolute http(s) URL nor a root-relative path, stops the run naming every such line; the pathname is taken as written after scheme and host, with repeated slashes collapsed by the same rule `normalizeRedirectPath` applies; query variants and repeated-slash variants collapse to one path and the summary lists each collapsed original; fragments drop and `#!` rows are listed as client routes, as the crawl path does; case and percent-encoding stay as given. Crawl rows keep today's rules, including the query-collision error. (A,C,D)

The inventory records each source (kind, label, path, sha256 for file-backed sources, run id and crawl end for the crawl, kept, collapsed and refused counts) and each entry's source path with the labels that listed it; the crawl-only entry fields nothing reads (`original_url`, `normalized_path`, `status`, `final_status`, `final_canonical_url`) and the top-level `crawl_timestamp` leave the inventory. (A,C)

The extension's inventory phase passes lists, origin and prior map: the phase uses its own `scope` value `redirect-inventory` (today `crawl`, whose variant in `SKILL.md` requires `target_url`), with optional `target_url`, `old_origin` (operator-supplied, like `target_url` today), `url_lists_root` (`/.spec/workspaces/[workspace]/deliverables/testing/redirect-continuity/[project]/url-lists/`, each `<label>.txt` one list) and `approved_redirect_map_path` (the review phase's path); the phase agent passes one `--url-list` per file in the folder and `--prior-map` only when the map file exists. `prep/redirect-inventory.md`, the `SKILL.md` variant and row, `.claude/extensions/redirect-continuity/extension.yaml` and `extension.md` declare and describe them. (A,B,C,D)

Observable outcome: a site whose old domain is offline gets a complete inventory from a Wayback or Search Console export reduced to lines, and a second run of the extension keeps the first run's redirects.

## Why

Report #598: the inventory step only crawls a still-live old site (`createRedirectInventory`), and `prep/redirect-inventory.md` forbids any other source, so a rebuild whose old site is already gone (Buffalo Exterminators, a 267-path Wayback list on hand) gets no redirects at all. And because `emit-map.ts` rewrites `_redirects` from the current inventory and verify refuses map sources missing from it, a later run of the extension silently drops every earlier redirect.

## Done-criteria

1. A run with `--url-list wayback=<file>` and `--origin https://example.com` and no crawl writes an inventory whose entries are the file's distinct paths, each listing `wayback`, and whose source record holds the label, the file path, its sha256 and the kept, collapsed and refused counts; no crawl runs.
2. In one list, `http://example.com/a`, `https://www.example.com/a` and `/a` give one entry `/a`; a list holding `https://other.com/b` or a line `not a url` stops the run naming that line, and no inventory file is written.
3. `/p?id=1`, `/p?id=2` and `/p` in one list give one entry `/p`, and `/a//b` and `/a/b` give one entry `/a/b`; the printed summary lists `/p?id=1`, `/p?id=2` and `/a//b` as collapsed originals. (D)
4. A run naming no crawl and no list, a list run without `--origin`, an `--origin` with a path, and a run whose only list file is empty each fail with a message naming the cause, and write no inventory.
5. A crawl and a list together give the union of their paths, and a path found by both lists both labels; the existing recorded-crawl fixture cases keep their own expected entry sources, and the crawl's query-variant collision still fails. (D)
6. With `--prior-map`, every `redirect`, `merged` and `external` source of that map is an entry listing `prior-map`, its `live-route` and `excluded` sources are not added by it, and a prior map whose origin differs from the run's stops the run naming both origins.
7. An inventory built from a list alone goes through the existing proposal, freeze, emission and continuity verify commands on a small fixture project and verify reports PASS; a second run from a new list plus `--prior-map` of the first run's approved map, with the first run's decisions file kept, emits every first-run rule plus the new ones and verify reports PASS. (C)
8. The extension's inventory phase handoff is accepted with `old_origin` and `url_lists_root` and no `target_url`, and with `target_url` alone, both on a first run where neither the lists folder nor the approved map exists and on a rerun where both exist. (B,C,D)
