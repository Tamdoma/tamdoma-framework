# Final-shape check: blocks (slot D)

W1 [C], W2 [C], W3 [C], W5 [C]: no objection.

W4 [C]: one objection, to the same-source exemption.

- Line: "bindings naming the same source ... are one owner and pass."
- Problem: under build-routes Taken Q1 every member of a family is emitted by one file, `src/pages/[...<param>].astro`. Two different members of one family that share a route therefore name the same source, and W4 passes them. The exemption was meant for one page bound twice (a status page override bound by batch and finalize), but as written it also covers two pages from one rest file.
- Why it matters: W4's stated promise is "covers members". For same-family members it then rests entirely on `DUPLICATE_ROUTE`. If the operator says no to W2, a slash-variant pair inside one family passes both checks.
- Evidence: forks/build-routes.md Taken Q1 (one root rest route file per family). `dev-build-astro/subroutines/finalize/page-assembly-finalize.md`, binding fields `{route, data_file, template, sources, unit_id}`.
- Fix with no extra part: one owner means the same source and the same `data_file`. A status page bound twice has one data file or none, and two family members have two.

Minor, not an objection: W2, W3 and W4 each say "trailing slashes stripped". The leaf should use one shared helper for all three so they cannot drift apart.
