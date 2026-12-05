# Usefulness check: lean-tests merge-gate (slot B)

The operator asks (2026-12-05): "how many times has the whole test caught something without being timed out? How useful is it actually?" and "Is there a way to remove the whole framework test while catching the mistake somewhere else?"

Using your episode data from merge-gate-B.md (255 red merge episodes since 2026-11-01: 127 green with patch unchanged, 106 green after the leaf changed, 22 never green), classify, with counts and up to 8 named examples each:

1. Of the 106 "green after the leaf changed": how many fixes changed product code (anything that is not a test file, test fixture, recording or expected value) vs only tests, fixtures or expected values (a stale pin, the test was wrong)? Compare the leaf's patch at first red and at next green (`patch_id`, `git diff` of the two tips).
2. How many red runs are timeouts, killed (exit 137) or setup failures rather than a test assertion? Exclude them.
3. Of the product-code fixes: how many failing tests sat in a folder the leaf did not touch (true cross-area catches), and how many would the 22-second `framework:verify:cheap` have caught had it run the failing test?
4. For the true cross-area product catches, name where else the break would have surfaced if the merge run did not exist: a later leaf's merge, the leaf's own review, a consumer run, nowhere. Your best reading, labelled.
5. The 22 never green: what happened to them (abandoned, superseded, still open)?

One table plus short notes, under 500 words. State method limits (title-to-file matching, rebases). Write `/home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-tests/slots/merge-gate-usefulness-B.md`, then run `hc send t4vv "done B: <absolute return path>"`.

Reading rule: read process text by named section; batch independent reads; read held content at most once per session; name sections, never line ranges.
