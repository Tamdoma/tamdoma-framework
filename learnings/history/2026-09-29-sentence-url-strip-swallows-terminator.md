# 2026-09-29 about-sentence-urls: a removal regex bounded only by `\S+` swallows the delimiter that follows it

## Case

`aboutSentences` (`write-satellite-content/scripts/verify-network.ts`) strips bare URLs before splitting prose into sentences on `[.!?…]+`. The strip pattern `https?:\/\/\S+` is greedy, so a URL at end of sentence consumes its terminating period: `"Notes at https://x.com/a. We file weekly."` yields the single fragment `"Notes at   We file weekly"`. The url's sentence terminator disappears along with the URL, merging two sentences into one.

## Evidence

Recorded as Nit N1 in `review-A.md` for leaf `about-sentence-urls` (head `9c14150ce`). Probed directly: the bare-URL body above produces one merged fragment while the same sentence carrying an inline link (`[guide](https://x/a)`) splits correctly, because the link pattern is bounded by `[^)]*\)` instead of `\S+`. Autolinks share the merged-fragment class (`"See https://a.example."` → `["See"]`). Not a false positive — the merged fragment still flags a real shared span — but the reported sentence text names neither real sentence.

## Learning

When a strip regex removes a token out of prose that will be split on punctuation afterwards, do not bound the removal with `\S+` or `.+` alone — the token's sentence delimiter lives in that run and is deleted with it, quietly merging the fragments on either side. Bound the token at sentence punctuation (`[^\s.,!?…]+` or a post-strip of trailing `[.,;:!?]+$` on the match) so the delimiter survives to split on, or accept and document the merge where the input shape cannot occur.

Applied 2026-12-01 by commit ce049ec255: the \S+ URL strip was removed and sentences come from markdown-it tokens (.claude/skills/_shared/libraries/network-text/index.ts:442)
