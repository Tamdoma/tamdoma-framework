# Map Rebuttal, Slot C: framework-small-fixes

Disagreement-only rebuttal against `slots/map-merged.md` (checked against `origin/main` `b7b3010176` and `issues/chart/fork-tool-boundary/forks/maps-route.md`).

## Main status

- **Line `#933` (`diagnostics inside thrown errors and the noE2BIG absence check are harmless (A,B); C would also split them`):** Minor misstatement of C's map. `map-C.md` already noted `noE2BIG` is low-risk and explicitly separated thrown-error diagnostics from assertions. I accept leaving `noE2BIG` and thrown-error diagnostics untouched; note only that five `markerless-*.fixtures.ts` files (`markerless-consumer-authored.fixtures.ts`, `markerless-adopted-then-retired.fixtures.ts`, `markerless-execbit.fixtures.ts`, `markerless-failed-adoption.fixtures.ts`, `markerless-pre-adoption-untouched.fixtures.ts`) still log `.stdout.split(NL)[0]` (now always empty) on non-zero exits.
- **Line `#940` (`release-runner handoff to the incoming updater exists (runReleaseRunner, e8364ffcdd) (B)`):** Attribution misstatement — `map-C.md` also reported `runReleaseRunner` (`e8364ffcdd`) in `.claude/skills/admin-factory-update/scripts/run-factory-update.ts`.
- **Line `#934` (`headed is required on purpose; maps-route.md p3/p3b, operator "o1"`):** No disagreement. Verified in `issues/chart/fork-tool-boundary/forks/maps-route.md` (`## Taken`, `## Proofs` `p3` and `p3b`, 2026-11-08).

## F-889 frontmatter in motion coverage

- **No disagreement on `(a)`** (reversing C's earlier preference for `(b)`). With A's evidence from commit `c43d15259d` (2026-07-11) that `offset/frontmatter` in `.claude/skills/_shared/libraries/motion-vocabulary/scripts/verify-fixtures.ts` is the sole test of frontmatter JS parsing, dropping frontmatter from analysis in `extractMarkupSourceRecords` (`.claude/skills/_shared/libraries/motion-vocabulary/index.js`) is simpler and removes dead server-code parsing. Keep two small details under `(a)`: pass only the post-frontmatter template slice to `parseHtml` as well as both `matchAll` loops in `extractMarkupSourceRecords`, and anchor the closing `---` fence to its own line with optional body so empty frontmatter (`---\n---`) is skipped cleanly.

## F-912 split "Label: body"

- **No disagreement on `(a)`** and keeping `wordStream` out of the mockup matcher.
- **Disagree with A on `sentence.text` vs `sentence.normalized`:** Keep `sentence.normalized` (B, C). In `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/writer-extractor.ts` (`emitBlock`), `sentence.text` holds raw markdown where `- **Label:** body` contains `:** ` (no `': '` separator) and markdown links carry `https://`. `sentence.normalized` has already passed through `normalizeText` (`normalizer.ts`), turning `**Label:** body` into `label: body` so `labelBodyPair` splits it cleanly without false link-colon hits.

## F-927 bare argument read as prose

- **Disagree with B on Form (`"The target arrives as \`$ARGUMENTS\`."`):** Keep a dedicated labeled data line (`Target: \`$ARGUMENTS\``) in `## Input` (A, C). Substituting a bare word or empty string into a prose sentence still yields prose (`"The target arrives as \`website\`."` / `"The target arrives as \`\`."`). A key-value line is shorter and separates caller data from prose unconditionally.
- **Disagree with B on Scope (`activate-workspace` only):** `.claude/skills/admin-activate-partner/SKILL.md` (`## Input`) has the exact same bare-slug-reads-as-example hazard — immediately after `(for example \`mdc\`, not \`MDConsultingNY\`)`, the next bullet reads `- The value may be supplied as \`$ARGUMENTS\` with the invocation;`, so passing `mdc` renders `- The value may be supplied as \`mdc\` with the invocation;`. The other 8 argument-taking `admin-satellite-*` skills (`approve`, `decommission`, `decommission-abort`, `discard`, `mark-handoff`, `reject`, `republish`, `resume`) and `admin-mini-blueprint` also embed `$ARGUMENTS` inline in a prose sentence in `## Input`. Fix at least `admin-activate-partner` alongside `admin-activate-workspace`, and preferably all 11 argument-taking `context: fork` + `argument-kind: positional` skills with the same one-line labeled slot.
- **No disagreement with B on Proof and dropping the structural test:** Accept B's live fork run `Skill(admin-activate-workspace, "website")` under the standing 3b answer (`signposts.md` `## Taken` 1a: live runs where a fixture cannot hold the defect) and drop C's wording-grep structural test.

## F-933 stream assertions

- **No disagreement on `(a)`** (`spawnRunner` in `.claude/skills/admin-factory-update/test/fixture-harness.ts` throws on non-zero exit with non-empty stdout; delete redundant per-fixture copies; repoint `root-lock.fixtures.ts` and `replay-consumer.ts` to stderr).
- **No disagreement with B on dropping the grep ban:** With `spawnRunner` enforcing empty stdout on every non-zero exit at runtime, a source-grep test is redundant and brittle.
- **Disagree with `(c)` (close as fixed on main):** `.claude/skills/admin-factory-update/test/root-lock.fixtures.ts` (`lock-keep-staged-failure`) still asserts on `result.stdout + result.stderr`, `test/replay-consumer.ts` (`expectRefusal`) still reads `run.stdout + run.stderr`, and `fixture-harness.ts` (`spawnRunner`) still allows non-zero exits to write to stdout across the remaining ~35 fixture files.

## F-940 empty failure reason

- **No disagreement** on the `gitTry` / `gitStdoutToFile` / harness `gitTry` fallback, keeping `readTree` on `gitTry`, no bootstrap launcher, and the `PATH`-without-git `ENOENT` proof.
- **Disagree with A's doubt on the `## Transition` sentence; accept B's one-sentence form over C's three lines:** Operators and agents troubleshooting a stuck pre-`01ddfdd047` install inspect the incoming release's `.claude/skills/admin-factory-update/SKILL.md` (`## Transition`), which already exists specifically to document crossover from previous updaters. One sentence naming the temp-dir extraction workaround closes that gap at minimal cost.

## F-934 headed window focus

- **No disagreement with A/B on keeping `--headed` and not reopening headless/UA-override:** Verified in `issues/chart/fork-tool-boundary/forks/maps-route.md` (`## Taken`, `## Proofs` `p3` and `p3b`, 2026-11-08) that headless `blepsis` hit Google's limited view hiding review counts, the operator picked `"o1"` (headed, no UA override), and UA override was refused as bot-check circumvention. I withdraw C's headless/UA-override branch.
- **Disagree with A's "Off route entirely":** `.claude/skills/arch-discover-providers/subroutines/discovery/search-providers.md` (`## Procedure` step 8) calls `open_tab` per provider, and `Tamdoma/blepsis` `scripts/cdp-core.mjs` (`dispatchCdpCommand`, `cmd === 'open'`) calls `Target.createTarget` with `newWindow: true`, directly causing the reported *"the windows keep being opened"* interruption on every provider read. Switching step 8 to reuse one tab via `navigate` (using the local probe of `launch`, `list_tabs`, `navigate`, `quit` to check whether the initial `about:blank` tab is reusable) is a small framework-owned fix that cuts N focus-steals to 1. Keep it charted as a leaf (agreeing with B), while keeping Hyprland/WM window-class routing out of this repo (A, B, C agree).
- **Proof disagreement with B:** Instead of a live two-provider Maps run, prove steady window count with a local `blepsis` check (`launch` + `list_tabs` + two `navigate` calls on local/blank URLs + `quit`, zero live Maps calls per `signposts.md` `## Taken` 5a) plus `test:provider-discovery`.

## Split

- **No disagreement** with six independent leaves (`#933` and `#940` separate; `#934`'s one-tab reuse charted as a leaf, not off route).
