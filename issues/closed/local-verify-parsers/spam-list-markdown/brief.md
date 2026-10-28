# Brief: spam-list-markdown

## What

`build-disavow.ts` `loadSpamSignals` reads each kit file's detection list from the `text` fence inside its `## Detection list` section using installed markdown-it, instead of a regex. Comma phrase and token semantics stay the same. A missing or empty list raises `RebuildRefusal("KIT_RESOLUTION_MISS", <file>)` instead of reading as no phrases. Spam classification and disavow output are the same whether the kit files have LF or CRLF line endings.

## Why

On a working tree whose kit markdown has CRLF endings (this machine has 1764 such files that git reports clean), the regex's `\n` after ```` ```text ```` meets `\r`, the list silently reads empty, spam rows fall to Tier 0 and disavow output is empty; four `framework:verify:cheap` backlink checks go red (#420, reproduced 2026-10-27).

## Done-criteria

1. On a tree whose spam-signal kit files have CRLF endings, `test:backlink-toxicity-spam-kits`, `test:backlink-disavow-build`, `test:backlink-disavow-tail-build` and `test:backlink-audit-spine` pass, and classification and disavow output equal those built from the same files in LF. (A,B)
2. A spam-signal kit file whose `## Detection list` section has no `text` fence, or an empty one, makes the build refuse with `KIT_RESOLUTION_MISS` naming that file.
3. A `text` fence in another section of a kit file is not read as its detection list.
