# Leaf draft review, slot C (disagreements only)

Picks read: forks/hygiene.md Taken. Drafts reviewed as implementer. Evidence: `[measured]` = run in scratch (map-C measurements, 2026-10-28, plus two checks today noted inline). `[code]` = read at HEAD `867f672f9`, 2026-10-28. Picks themselves contradict no evidence I hold; disagreements below are wording and one probe gap.

## site-design-suite/brief.md

- S1, criterion 3 cannot pass as worded: it says "A synthetic valid package passing the save CLI is still proven by the named cover". The named cover is not synthetic. `[code]` `design-instructions.test.ts` line 123 "published generic, list and chrome bindings pass the real save check" stages the whole seeded site root (`seed/sites/site-1`) plus the committed site-1 package, and its own comment says "not a synthetic sitemap". Location and wiring check out: the file sits in `.claude/skills/design-satellite-homepage/test/`, reached by the `test:homepage-design` directory invocation `[code]`. The function (a valid package exits 0 through the real CLI) is covered; only the word "synthetic" is false. Drop it, or a checker can fail a correct implementation on wording.
- S2, small guess left: the What section and criterion 1 call both files "library test files" and give only the first file's path. `check-site-design.test.ts` lives at `.claude/skills/_shared/scripts/`, not under `_shared/libraries/`. `[measured]` (ran it from that path, 10/10). Name the full path once.

## site-design-suite/design.md

- S3, guess left: the ratchet has no stated roots or file-name scope for "test file". As implementer I must invent both, and wrong choices bite: walking the repo root hits `node_modules/` and `issues/`, and the existing `isTestFileName` helper also counts Playwright `.spec` files, so every future spec needs an allowed-orphans line. `[code]` Measured scope to state instead: tracked test files outside `issues/` live only under `.claude` (727) and `integrations` (23) `[measured]`. It takes one design line: those two roots, the existing name helper, specs included by design.
- S4, stale open item, already settled: "whether `check-site-design.test.ts`'s committed-packages case needs any setup when run from `test:homepage-design`'s cwd". None. Adding file arguments does not change the invocation cwd (repo root, same as every script), and the file already passes 10/10 run from the repo root. `[measured]` The plan can cross this off with no setup work.

## site-design-suite/readiness.yaml

none.

## receipt-pin-portable/brief.md

- R1, missing failure case across criteria 1 and 2: they split the world into "repo without the `source_revision` commit" and "repo holding the commit". A third shape exists: commit present, blob absent (blobless or otherwise partial clone, offline). The probe passes, then `git show <rev>:.claude/skills/test-verify/SKILL.md` still exits 128 and `hooks:verify` is red again, which is #460's exact symptom. `[code]` the test reads the blob, not the commit; commit presence does not guarantee blob presence under partial clone. Low probability, one-word fix at pick level: probe the object the test actually reads, `git cat-file -e "<source_revision>:.claude/skills/test-verify/SKILL.md"`, so the skip condition and the read can never disagree. If the door keeps the commit probe verbatim, this residual should at least be named in the brief as accepted.

## receipt-pin-portable/design.md

Same R1: the design repeats the `^{commit}` probe as the owned mechanism. No other disagreement. (Checked today, not a disagreement: `test.skipIf` works on this host's bun 1.4.4 and reports `(skip)` plus a skip count, so the visible-skip requirement is implementable as written. `[measured]` scratch, 2026-10-28.)

## receipt-pin-portable/readiness.yaml

none.

## release-strays/brief.md

none.

## release-strays/design.md

none.

## release-strays/readiness.yaml

none.
