# Rebuttal B: framework-small-fixes merged map

Disagreements only. Paths are under `.claude/skills/` unless they start with another root.

## Main status

No disagreement.

## F-889

- R1, line "(b) Keep parsing frontmatter ... (C rec, A's map)": I hold (a). The report's Expected text ("frontmatter is one JS record") describes the reporter's local fix, which 8a treats as a candidate, not the spec. The only thing (b) keeps is the parse-error offset row in `motion-vocabulary/scripts/verify-fixtures.ts`, and A's own evidence line says that row is the only test of frontmatter parsing. No finding can come from frontmatter code: `extractJsRecordEvidence` in `motion-vocabulary/index.js` collects browser drivers (observers, class mutations), and frontmatter runs at build time. (b) also adds an option scoped to one record kind, which needs a new marker on the record to carry the scope.
- Rest: no disagreement.

## F-912

- R2, line "Derive from `sentence.normalized` (B,C) or `sentence.text` (A)": I hold normalized. On the mockup side `sentence.text` is the raw markdown (`emitBlock` in `mockup-paragraph-coverage/scripts/lib/writer-extractor.ts` sets it from `rawSentences`), so the common writer form `**Label:** body` has no `: ` and the fix would miss it. `pairMatches` in `matcher.ts` normalizes both sides anyway.
- R3, line "C adds label-missing" proof: no disagreement, with one limit. The fixture label must be a string that appears nowhere else in the mockup, or it passes for the short-label reason already listed in the pitfalls.
- Rest: no disagreement.

## F-927

- R4, correction to my own count, line "Scope": there are 15 positional fork skills, not 14. Four take no argument, so C's "11 argument-taking" is right. My claim stands on the substance: the other 10 argument-taking skills each state the argument as an input sentence (`admin-satellite-*` "The command receives ... as `$ARGUMENTS`", `admin-mini-blueprint` "The request arrives as `$ARGUMENTS`", `admin-activate-partner` "The value may be supplied as `$ARGUMENTS`"). Only `admin-activate-workspace` has it solely inside a Process step. So I disagree with C's scope: editing the other 10 changes text that has no reported failure.
- R5, line "Form": no disagreement between the two forms. `Target: $ARGUMENTS` (A, C) is as good as my sentence. I withdraw any preference.
- R6, line "Structural test: ... yes (C)" and "Proof: C: a structural test": I disagree. A test that checks for a labeled line would have passed on a body where the fork still misread the value, because the failure is a model reading. It proves wording, not activation. The one live fork run is the only check at the real boundary, and it runs once at charting, not in CI.

## F-933

- R7, line "Grep test banning `stdout + stderr`: ... yes (C)": I disagree. It would flag the 11 diagnostic uses inside thrown errors and the `scale.fixtures.ts` absence check, where reading both streams is correct, so it needs an allowlist. With option (a) the harness proves stdout is empty on every failing run, which makes a concatenation equal to stderr. The ban then guards nothing.
- R8, line "C would also split them" (diagnostics and the absence check): I disagree for the same reason. It is churn on lines that are not assertions.
- R9, line "Do not rename `failBoth`": no disagreement. Checked: `test/install-scripts.fixtures.ts` and `test/release-runner.fixtures.ts` string-replace the `function failBoth(...)` signature to build the older-generation runner.
- Rest: no disagreement.

## F-940

- R10, line "same in `gitStdoutToFile` (C)": no disagreement, and I add it to my map. Checked: `gitStdoutToFile` in `scripts/run-factory-update.ts` returns `err: errText` when `res.error` is set, so a spawn failure prints an empty reason at its three callers in `readShippedTuples`. The same one-expression fallback applies.
- R11, line "and the test harness `gitTry` (C)": I disagree. `git` in `test/fixture-harness.ts` already throws with the command and status, no report shows an empty test message, and it is outside #940.
- R12, line "Transition sentence ... A doubted: a stuck install reads its own old SKILL.md": I hold yes, one sentence (not C's three lines). A's doubt is fair for the installed copy. The sentence is for whoever supports the stuck install and reads the release's copy, and it costs one line. If A drops it, the issue close must carry the workaround instead.
- Rest: no disagreement.

## F-934

- R13, line "Headless with `set_user_agent`: probe it, delete `--headed` if it reads (C)": I disagree. The operator answered this on 2026-11-08 ("o1 | q3 yes", `issues/chart/fork-tool-boundary/forks/maps-route.md`): headed, no user-agent override. Changing the user agent to get past Google's limited view is the circumvention that answer refused. A focus annoyance is not new evidence on that question.
- R14, line "Off route entirely (A's map)": I disagree. Signposts 3a names #934 as charted, and one cause is in framework text: step 8 of `arch-discover-providers/subroutines/discovery/search-providers.md` calls `open_tab` per provider. The one-tab change is two sentences.
- R15, line "Proof: ... C: `test:provider-discovery` plus a text contract test": I disagree. A text contract test checks wording and cannot show how many windows open. My proof (a headed two-provider run, window count steady in `hyprctl clients -j`) needs the operator's yes. If that is not available, the hidden probe from the open question (`launch`, `list_tabs`, `navigate` twice, `list_tabs` shows one target) is the fallback: it proves one tab serves two reads without a window on screen.
- Rest: no disagreement.

## Split

- R16, line "#934's one-tab part is a leaf (B,C) or off route (A)": leaf, per R14. Rest: no disagreement.
