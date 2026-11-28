# Map, slot A: framework-small-fixes

Written blind before reading map-B.md or map-C.md. Surfaces read at the live repo, which matches origin/main b7b3010176 for every path below (`git log HEAD..origin/main` on those paths is empty).

## #889 motion-coverage scans frontmatter as markup

- Main: not fixed. `motion-vocabulary/index.js` `extractMarkupSourceRecords` pushes the frontmatter as a js record, then runs the `<style|script>` and `style=` regex scans over the whole `record.content`, frontmatter included.
- Cause: the markup scans do not start after the frontmatter. Second cause: `parseJsRecord` parses with `sourceType: 'unambiguous'` and no `allowReturnOutsideFunction`, so Astro frontmatter that returns a Response fails.
- Fix: scan markup only after the frontmatter (keep offsets, for example by blanking the frontmatter span before the scans), and parse with `allowReturnOutsideFunction: true`. A few changed lines, nothing added.
- Breaks or invites: none seen. All three consumers (dev-build-astro verify-motion-coverage.js, dev-create-pitch verify-pitch-motion-coverage.js, design-create-mockup run-mockup-coverage.js) call the same library, so one fix reaches all.
- Proof: a fixture `.astro` with `<script>` inside a frontmatter string and a top-level `return`, red before and green after, in the library's own test.

## #912 mockup coverage misses split "Label: body" items

- Main: not fixed. `matcher.ts` `matchSentence` runs `pairMatches` only when `sentence.pair` is set. Only the render census sets `pair` (`render-paragraph-coverage/scripts/lib/data-extractor.ts` `labelBodyPair`, on both typed and rendered paragraphs). The mockup writer extractor (`writer-extractor.ts` `emitBlock`) never sets it.
- Cause: the split-pair rule lives in the census producer, not in the matcher both checks share.
- Fix (removal): move `labelBodyPair` into the shared `matcher.ts`, derive the pair from `sentence.text` at match time, and delete the `pair` field from `WriterSentence` and the census's two `pair` spreads. The census keeps the same behavior (it already sets `pair` on every paragraph from the same text), and the mockup check gains it. Net lines go down.
- Fork F-912: does deriving the pair at match time for every mockup sentence loosen the mockup check too much? A prose sentence with a short label before ": " would match when label and body appear anywhere on the page. The body must still render, so a deleted body still fails. Same loosening the census already accepts.
- Proof: the mockup library's fixture run with a writer `- Label: body` item and a mockup rendering label and body in separate elements, MISSING before, MATCHED after; a deleted body side stays MISSING.

## #927 bare workspace argument read as prose

- Main: not fixed. `admin-activate-workspace/SKILL.md` uses `$ARGUMENTS` once, inside Process step 1's sentence. Handoff skills carry a standalone `Handoff path: $ARGUMENTS` line. Positional skills mostly say "The command receives `x` as `$ARGUMENTS`."
- Cause: the argument value is substituted inside prose, so a short bare value reads as a word.
- Fix: one standalone line holding the argument (for example `Target: $ARGUMENTS`) and step 1 referring to "the target".
- Fork F-927: fix only activate-workspace, or every positional skill that takes an argument? Fifteen positional fork skills; the satellite ones take multi-token values (`network_id site_id`), less likely misread. No enforcement exists for either line shape (`handoff-schema.ts` skips positional).

## #933 concatenated stream assertions (factory-update tests)

- Main: the cause is removed. `failBoth` writes to stderr only (consumer-path-take). Remaining concat sites are mostly diagnostic text inside thrown errors (harmless). One real assertion: `root-lock.fixtures.ts` asserts `"sharp"` on `result.stdout + result.stderr` for an exit-1 run; it should read stderr. `scale.fixtures.ts` `noE2BIG` is an absence check, where doubling cannot fake a pass.
- Fix: read stderr at that one assertion. Optional: rename `failBoth` to `fail` (name now lies). The lesson line stays: one site does not stop the pattern on every path.
- Fork F-933: chart this as its own leaf, fold it into the #940 leaf (same skill, same test harness), or close it on main naming consumer-path-take plus a one-line fix? Under 3a it shows no wrong product result.

## #940 old updater cannot install its own fix; empty failure message

- Main: the buffer cause is fixed (`GIT_MAX_BUFFER`, 54e4b44). Still open: `gitTry` keeps stdout, stderr and status and drops `error.code`/`message`, so a spawn failure (ENOBUFS, ENOENT) prints an empty reason.
- Fix part 1: `gitTry` returns the error's message when git wrote no stderr. One line.
- Fork F-940: does the updater run the incoming ref's updater (bootstrap) so a future updater bug never blocks its own fix? Cost: a launcher that fetches, extracts and runs another copy, duplicating the fetch step and adding a trust edge. It cannot help installs already stuck on the old updater (their launcher is old). Without it, stuck installs follow the report's workaround (consumer work, signposts 4a), and the next updater bug is diagnosable from its message.
- Proof: a fixture where git fails with no stderr (for example a forced spawn error) prints a non-empty reason.

## #934 headed blepsis windows take focus

- Main: the Maps read requires `blepsis launch --headed` on purpose. issues/chart/fork-tool-boundary/forks/maps-route.md proof p3: headless showed Google's limited view with no review count; p3b headed read all values; operator answer "o1" chose headed. A user-agent override was refused as bot-check circumvention. So headless is not an option.
- Cause: blepsis spawns Chrome with `--new-window` and no identifying window class, and Hyprland maps new windows on the active workspace with focus.
- Owner: blepsis (window class, for example `--class=blepsis`, in `launchBrowser`) plus the operator's desktop config (a Hyprland window rule placing that class on a silent special workspace). Neither is in the framework repo. blepsis has no env hook for extra Chrome flags.
- Recommendation: Off route for this session (hard limit: no writes outside the framework repo); recorded for the operator with the owner and fix. A framework-side `hyprctl` call would be desktop-specific code in a skill step and could catch the operator's own Chrome windows.

## Split proposal

- One issue `framework-small-fixes` with independent parallel leaves, no dependencies: motion frontmatter (#889), mockup split pair (#912), positional argument line (#927), factory-update failure reason (#940, plus #933 if folded).
- #934 off route, recorded.

## Pitfalls

- #912 removal changes the census's input type; the census tests must keep passing unchanged (they prove the same behavior). Removed by keeping the census's existing tests as the regression proof.
- #889 offsets: blanking keeps line and column numbers in error messages right; slicing would shift them.
- #927 recorded prompts: admin skills are not read by paid recordings as far as seen; check before handoff (signposts 7a).
