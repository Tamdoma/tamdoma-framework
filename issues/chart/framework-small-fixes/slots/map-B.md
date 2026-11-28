# Map B: framework-small-fixes

Slot B, written blind (no other slot map read). Source: live repo at origin/main b7b3010176; `git diff --stat origin/main` is empty for all five surfaces. Read-only: no launches, no paid calls. Paths are relative to `.claude/skills/` unless they start with another root.

## Summary

| Report | Fixed on main? | Owner of the cause | Fix size |
|---|---|---|---|
| #889 | No | `motion-vocabulary/index.js` `extractMarkupSourceRecords` | about -3 lines, 1 fixture file |
| #912 | No | `mockup-paragraph-coverage/scripts/lib/matcher.ts` `matchSentence` | net negative, 2 fixtures |
| #927 | No | `admin-activate-workspace/SKILL.md` Input and Process sections | 2 lines of text |
| #933 | Mostly (f694f3b19f, c9e48edaa0) | `admin-factory-update/test/fixture-harness.ts` `spawnRunner` | net negative |
| #940 | Main cause yes (01ddfdd047, e8364ffcdd) | `admin-factory-update/scripts/run-factory-update.ts` `gitTry` | 1 expression, 1 sentence, 1 fixture |
| #934 | No | Tamdoma/blepsis `open_tab` and `launchBrowser`; framework part is `search-providers.md` step 8 | 2 sentences of text |

## #889 motion-coverage reads Astro frontmatter as markup

**Main:** not fixed. `extractMarkupSourceRecords` is unchanged.

**Root cause:** `extractMarkupSourceRecords` in `_shared/libraries/motion-vocabulary/index.js` matches the frontmatter block, then runs its three markup scans (`<style|script>` elements, `style=` attributes) over the whole `record.content`, frontmatter included. A `<script>` string in frontmatter opens a fake element that runs to the next real `</script>`. Separately, it pushes the frontmatter as a `js` record, and `parseJsRecord` parses it with Babel without `allowReturnOutsideFunction`, so a legal Astro top-level `return` throws `MOTION_JS_PARSE_ERROR`.

**Fix (smallest):** frontmatter leaves the analysis. Delete the frontmatter `js` record and run the three scans over the content after the frontmatter, built with the existing `embeddedRecord` so line and column offsets stay right. Frontmatter is build-time server code and cannot hold a browser reveal driver, so its JS evidence has no use here. This removes both failures and every later "frontmatter is not plain JS" case.

**Breaks or invites:** the `frontmatter` row of the offset table in `scripts/verify-fixtures.ts` (a parse-error location inside frontmatter) tests the removed behavior and is deleted with it. A frontmatter syntax error is no longer reported by this gate; `astro build` already reports it.

**Forks**
- 889-F1: (a, rec) drop frontmatter from analysis. (b) keep parsing it and add `allowReturnOutsideFunction: true` in `parseJsRecord`. (b) keeps a parser for code that cannot affect the result and still needs the scan offset change.
- 889-F2: scan by regex (today) or walk the `node-html-parser` tree the function already builds and discards. Not taken: a `<script>` inside a template comment or expression string is not reported, and the tree walk changes every offset computation.

**Questions**
- 889-Q1: does any consumer rely on a motion finding raised from frontmatter code? The corpus has one frontmatter fixture (`const title = 'fixture'`) and it expects findings only from the `<style>` block.

**Pitfalls**
- 889-P1: line numbers of template findings shift if the offset is dropped. Removed by building the template record through `embeddedRecord`; the existing frontmatter corpus fixture pins the line.
- 889-P2: the frontmatter regex ends at the first line that starts with `---`, so a template string holding such a line cuts the frontmatter early. Pre-existing, not reported, not charted.

**Proof:** one `.astro` file added to the `pass` project of `dev-build-astro/scripts/verify-motion-coverage.js`'s self-test fixtures: frontmatter with a `"<script>"` string constant and a top-level `return`, then a clean template with one real `<script>`. The gate CLI exits 0 on it. Before the fix it exits 1. `motion-vocabulary/scripts/verify-fixtures.ts` stays green.

## #912 mockup coverage misses "Label: body" rendered as two elements

**Main:** not fixed. `matchSentence` uses the split-pair check only when `sentence.pair` is set, and only `render-paragraph-coverage/scripts/lib/data-extractor.ts` (`toTypedResult`, `toRenderedParagraph`) sets it. `writer-extractor.ts` `emitBlock` never does.

**Root cause:** the rule "a `label: body` value may render as two elements" belongs to the shared matcher, `matchSentence` in `mockup-paragraph-coverage/scripts/lib/matcher.ts`, which both gates call. Today the matcher holds half of it (`pairMatches`) and one caller holds the other half (`labelBodyPair` plus the optional `pair` field in `types.ts`). The mockup gate calls the same matcher without that caller-side half.

**Fix (smallest):** the matcher derives the pair itself from `sentence.normalized` (the `labelBodyPair` rule moves into `matcher.ts`). Delete the `pair` field from `WriterSentence`, `labelBodyPair` and both `pair` spreads from the render `data-extractor.ts`. One home, both gates behave the same, net fewer lines. Update the one sentence in `mockup-paragraph-coverage/INDEX.md` step 10 that says a sentence must be contained whole.

**Breaks or invites:** the mockup gate gets looser for any sentence with exactly one `: ` and a label of 80 characters or fewer with no sentence punctuation: label and body may appear anywhere on the page, in any order. A deleted body still fails. The render census already accepts this. It only turns MISSING into MATCHED, so no passed work is re-judged and no rule-version bump is needed (4a).

**Forks**
- 912-F1: (a, rec) derive the pair in the matcher and delete the field. (b) keep the field and set it in `writer-extractor.ts`. (b) cannot import `labelBodyPair` from the render library (the dependency runs the other way), so it duplicates the rule.
- 912-F2: also move the render-side `wordStream` fallback (`matchParagraph` in `render-paragraph-coverage/scripts/lib/coverage-core.ts`) into the matcher. Not needed for #912: the pair check covers a dropped colon whether or not label and body are adjacent. It would loosen every mockup sentence to letters and digits in order. Rec: leave.

**Questions**
- 912-Q1: the render side derived the pair from raw `text`, the fix derives it from `normalized`. For a value like `**Label:** body` the raw split found no pair and the normalized split does. Is that extra render-side match wanted? I read it as the intended behavior; the render fixtures decide.

**Pitfalls**
- 912-P1: the phone items put other text (an address) between label and number. Only the pair check matches these; word-order matching would not. Removed by choosing 912-F1a.
- 912-P2: a short label such as `Hours` matches inside other words. The body side still has to render, which is the same guarantee the render census gives today.

**Proof:** two fixtures under `mockup-paragraph-coverage/kit/fixtures/`, run by `scripts/verify-fixtures.test.ts` through the `run-coverage.ts` CLI. Pass: writer `- Label: body text`, mockup `<h3>Label</h3><p>other text</p><p>body text</p>`. Fail: same writer, body removed from the mockup, expects MISSING. The render suite `render-paragraph-coverage/scripts/verify-fixtures.ts` stays green, which proves the field deletion changed nothing there.

## #927 bare workspace name read as prose

**Main:** not fixed. `admin-activate-workspace/SKILL.md` uses `$ARGUMENTS` once, inside Process step 1.

**Root cause:** in the Process section the argument is substituted into an instruction sentence ("Validate `website` and resolve the target through ..."), so the fork sees no line that says what was passed. The Input section, which owns "what arrives", never names the argument. The other 13 positional fork skills each state it as an input ("The command receives `network_id` as `$ARGUMENTS`", "The request arrives as `$ARGUMENTS`"), and the four no-argument ones say it is empty. This skill is the only one with the inline-only form.

**Fix (smallest):** move the token. Input section gains "The target arrives as `$ARGUMENTS`." and step 1 becomes "Validate the target and resolve it ...". Same line count, same pattern as the siblings.

**Breaks or invites:** nothing in code. No validator or test reads this body text (`skill-shape-contract.md` only says positional skills read `$ARGUMENTS` in the body).

**Forks**
- 927-F1: (a, rec) label it in Input as the siblings do. (b) delete `$ARGUMENTS` from the body and rely on Claude Code appending `ARGUMENTS: <value>`. (b) is fewer characters but breaks the shape contract sentence and depends on harness behavior the repo does not pin.
- 927-F2: add a shape check that every positional skill labels its argument. Rec: no. The class has one member and the check would test wording.

**Questions**
- 927-Q1: `orchestrator/blueprint-call.md` step 5 and `startup.md` step 2 show two call forms (`<package>/<blueprint>` and `<name>`). Both stay valid after the fix; no orchestrator text changes.

**Pitfalls**
- 927-P1: a prose-matching test would pass on wording and prove nothing. Removed by using a live fork run as the proof.

**Proof:** no script owns this boundary, the reader is a model. One fork run in a scratch project, `Skill(admin-activate-workspace, "website")` with another workspace active, done when `/.spec/orchestrator/state.md` holds `workspace: website`. It is a small paid run under the standing 3b answer. Record it once in the leaf; do not add a recording to CI.

## #933 concatenated stream assertions

**Main:** the defect the report describes is gone. `failBoth` in `run-factory-update.ts` writes one stderr line (f694f3b19f), and `genesis.fixtures.ts` reads `result.stderr` alone (c9e48edaa0). What remains in `admin-factory-update/test/`:
- One assertion on the concatenation: `root-lock.fixtures.ts`, the lock-keep staged-failure case, `combined.includes("sharp")` on an exit 1.
- One recorded value from the concatenation: `replay-consumer.ts` refusal cases, `detail` is the first line of `stdout + stderr`.
- Eleven uses inside thrown error messages (diagnostics, not assertions) and one absence check (`scale.fixtures.ts`, E2BIG), where reading both streams is correct.
- `run-fixtures-proof.test.ts` asserts on the concatenated output of `run-fixtures.ts`, the fixture runner, which has no stated stream contract. Out of the report's rule.

**Root cause:** the contract "a non-zero exit writes nothing to stdout" has no single owner in the tests. Eight fixtures each re-assert `stdout !== ""` (`consumer-path`, `install`, `install-scripts`, `root-check`, `release-runner` four times) and the rest do not, so a fixture can still concatenate and pass by accident. The owner is `spawnRunner` in `test/fixture-harness.ts`, the one function every current-generation updater run goes through.

**Fix (smallest):** `spawnRunner` throws when the exit is non-zero and stdout is not empty. Delete the eight per-fixture copies it replaces. Point the `root-lock` assertion and the `replay-consumer` detail at `stderr`. Net fewer lines, and concatenation can no longer hide anything because stdout is proven empty on every failing run.

**Breaks or invites:** `spawnUpdater` in `replay-consumer.ts` also runs old-generation runners that write both streams, so the check must stay in `spawnRunner` only. Any non-zero path that still writes stdout fails the whole suite at once; I found none (`ensureInstall` failure writes bun's stdout to stderr, `runReleaseRunner` filters the child).

**Forks**
- 933-F1: (a, rec) harness owns the contract and the copies go. (b) repoint the two sites only. (c) close as fixed on main naming f694f3b19f and c9e48edaa0, repointing nothing.
- 933-F2: a grep test banning `stdout + stderr`. Rec: no. It tests form and would flag the correct diagnostic and absence uses.

**Questions**
- 933-Q1: does exit 0 have a contract for stderr (bun install warnings pass through today)? If not, the harness check covers non-zero exits only, which is all the report asks.

**Pitfalls**
- 933-P1: the harness check silently skipped for a spawn path. Removed by proving it in `fixture-harness-proof.test.ts` with a stub runner that exits 1 after writing stdout.

**Proof:** the stub-runner case above in `fixture-harness-proof.test.ts` (it must throw), plus the full suite through `test/run-fixtures.ts` green.

## #940 old updater fails with an empty message

**Main:**
- Main cause fixed: `GIT_MAX_BUFFER` (64 MiB) on every `gitTry` call since 01ddfdd047 (2026-09-26).
- Contributing condition 1 fixed: `runReleaseRunner` hands off to the release's own updater when its scripts differ (e8364ffcdd, 2026-10-09). It runs right after `readTree(incoming)` in `runUpdateWithGenesis`.
- Contributing condition 2 not fixed: `gitTry` still drops the error.
- Installs older than 01ddfdd047 stay stuck. No release can change code that is already installed.

**Root cause (what is left):** `gitTry` in `run-factory-update.ts` returns only the child's `stdout`, `stderr` and `status`. When `execFileSync` fails without git writing stderr (ENOBUFS, git missing, a signal), `stderr` is empty and all of the roughly 40 callers print "Failed to ...: " with nothing after it.

**Fix (smallest):** in the `gitTry` catch, an empty child stderr falls back to the thrown error's own message (`errText || failure.message`). One expression at the layer every caller goes through; no caller changes. For stuck installs, one sentence in the SKILL.md Transition section: an updater from before 2026-09-26 cannot update itself, extract the release's `scripts/` folder with `git show` and run that copy once.

**Breaks or invites:** Node's message for a failed command includes the full git argument list, so a failure line gets longer. Callers already cut to 2000 characters.

**Forks**
- 940-F1: (a, rec) fall back to the error message in `gitTry`. (b) add a `code` field to `GitTryResult` and print it at call sites. (b) touches every caller for the same information.
- 940-F2: document the manual step in Transition (rec: yes, one sentence, it is the only thing that reaches a stuck install) or record it only in the issue close (4a: repairing an install is consumer work).
- 940-F3: shrink what runs before the handoff, so `runReleaseRunner` lists only the runner folder instead of waiting on the full `readTree(incoming)`. Rec: no. It adds a git call for a failure that does not exist on main.

**Questions**
- 940-Q1: which consumer installs still carry a pre-01ddfdd047 updater? Only tamdoma-website is named. Recorded only (4a).

**Pitfalls**
- 940-P1: a proof that needs a 64 MiB tree is slow. Removed by using a missing git binary, which takes the same code path.
- 940-P2: the new fixture must read stderr alone (#933).

**Proof:** one fixture: run the updater through `runRunner` with a `PATH` that holds `bun` but no `git`. Exit is 1, stdout is empty, and stderr names `ENOENT` after the failing step's prefix. Today the line ends at the colon.

## #934 headed blepsis windows take focus

**Main:** not fixed.

**Root cause:** two parts, neither in the framework's code.
- blepsis `open_tab` (`/home/ivan/Work/infra/blepsis/scripts/cdp-core.mjs`) calls `Target.createTarget` with `newWindow: true`. `search-providers.md` step 8 runs one `open_tab` per provider, so a headed run maps one new window per provider, and Hyprland focuses each one. This matches the operator's words "the windows keep being opened".
- blepsis `launchBrowser` passes no window class. On this machine the operator's own Chrome is class `google-chrome` (`hyprctl clients -j`), the same binary, so a Hyprland rule cannot tell the blepsis window apart.

Headless is not an option: the 2026-11-08 proofs in `issues/chart/fork-tool-boundary/forks/maps-route.md` show the hidden runtime gets Google's limited view with no review count, and the operator chose headed with no user-agent override (O1). I would not reopen the user-agent option.

**Fix (smallest, framework side):** step 8 of `arch-discover-providers/subroutines/discovery/search-providers.md` uses one tab for the whole batch: the first read opens it, each later provider is a `blepsis navigate <target> <url>`, and `blepsis stop` runs once after the last read. Windows drop from one per provider to one or two for the step, so focus is taken at the start only.

**Outside the repo (recorded, not a leaf here):** a distinct window class on blepsis launch (Tamdoma/blepsis), then one Hyprland rule on the operator's machine that sends that class to a special workspace silently. The hard limit forbids writes outside the framework repo, so this goes to the blepsis repo as a seed and to the operator as a need.

**Breaks or invites:** a reused tab can show the previous provider's panel if a read runs before the new page draws. `navigate` is a full page load and step 8 already confirms the panel name and city before reading.

**Forks**
- 934-F1: (a, rec) chart the framework part (one tab) and hand the rest to blepsis. (b) not chart under 3a, on the ground that the cause is outside the framework. 3a names #934 as charted, and the per-provider `open_tab` is the framework's choice, so (a).
- 934-F2: reuse the launch window's own `about:blank` tab through `list_tabs` (one window in total) or open one tab (two windows). Decided by 934-Q1.
- 934-F3: wrap the launch in `hyprctl dispatch exec [workspace special silent]`. Rec: no. It ties framework text to one compositor, loses the launch output that step 5 uses as its status check, and Chrome detaches from the process the rule tracks.

**Questions**
- 934-Q1: does `blepsis list_tabs` return the launch window's `about:blank` target, and does `navigate` on it report a drawing page? One hidden local run answers it (`launch`, `list_tabs`, `navigate`, `quit`). I did not run it: the default profile may be in use and the brief is read-only.
- 934-Q2: `.claude/hooks/tests/satellite-live-replay-cases.test.ts` names `discovery/search-providers`. Does any recording pin this subroutine's text (7a)? I saw only the subroutine name in a handoff and an objective check, not the body.

**Pitfalls**
- 934-P1: stale panel after `navigate`. Removed by the existing name and city confirmation and by the full load.
- 934-P2: a failed read must still leave no browser behind. Step 8's "on a read failure run `blepsis quit`" stays unchanged.

**Proof:** the step is model-run prose, so no script boundary exists and a wording test proves nothing. Done-criterion: one recorded two-provider headed read on a Hyprland machine where the count of blepsis windows in `hyprctl clients -j` stays the same between the first and second read. That run opens a window on the operator's screen once, so it needs the operator's yes (5a).

## Split

- L1 `motion-frontmatter-out` closes #889. Independent.
- L2 `matcher-owns-label-pair` closes #912. Independent. Touches the render library, so both fixture suites are its gates.
- L3 `activate-workspace-names-its-target` closes #927. Independent, text only.
- L4 `harness-owns-empty-stdout` closes #933. Independent.
- L5 `git-failure-names-its-cause` closes #940. Independent of L4 in files (`scripts/` and SKILL.md against `test/`). Its new fixture follows the #933 rule, and if L4 lands first the harness checks its stdout for free. No hard order.
- L6 `maps-reads-one-tab` closes the framework part of #934. Independent. Its proof needs the operator's yes.

No two reports share a cause. #933 and #940 share a skill and a proof suite only, so they can run in one batch but stay two leaves.

Not charted, or reduced:
- #933 is the closest to the 3a line: it reports no wrong result and no manual step, and its named defect is fixed on main. I keep it charted because the fix removes eight duplicated checks and one assertion that still passes by accident. If A prefers the strict reading, close it naming f694f3b19f and c9e48edaa0 and fold the one `root-lock` line into L5.
- #934's blepsis class and the Hyprland rule are not charted here (outside the repo). Needs: a seed to Tamdoma/blepsis, and the operator's yes for the L6 proof run.
- #940's stuck installs are not repaired (4a). The Transition sentence is the whole reach.

## Inputs read and skipped

Read: INTAKE.md, signposts (`## Question`, `## Taken`, `## Needs`), `motion-vocabulary/index.js` (extraction, parse, source walk), all eight `mockup-paragraph-coverage/scripts/lib/*.ts` except `skip-marker.ts`, render `data-extractor.ts` and `coverage-core.ts` (pair and word-stream parts), `admin-activate-workspace/SKILL.md`, the `$ARGUMENTS` lines of all 14 positional fork skills, `run-factory-update.ts` (`failBoth`, `gitTry`, `readTree`, `ensureInstall`, `runReleaseRunner`, start of `runUpdateWithGenesis`), `fixture-harness.ts` `spawnRunner`, every `stdout + stderr` site under `test/`, SKILL.md Command to Transition, the lesson file, `search-providers.md`, blepsis `launchBrowser` args and `open_tab`, the headed decision lines in `maps-route.md`.

Skipped: the snapshot copy (the live tree has no diff against origin/main on these paths), `motion-vocabulary` analysis code past extraction, `replay-consumer.ts` beyond its spawn and refusal parts, the 51 single-stream assertion sites, `connectors/browser-automation` (no such folder under `.claude/skills/`; only docs and hooks name it), GitHub issue threads.

Low confidence: 934-Q1 and 934-Q2 (not run, not traced), and the claim in #933 that no non-zero path writes stdout (read from code, not run).
