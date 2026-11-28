# Merged map: framework-small-fixes

Merged by A from map-A.md, map-B.md, map-C.md (all written blind). Tags name the slots whose own map holds the line. The maps' per-report forks are this chart's forks; each slot's map is its blind notes for them.

## Main status (A,B,C agree)

- #889, #912, #927: not fixed on main (b7b3010176).
- #933: the doubled write is gone (`failBoth` writes stderr once, f694f3b19f; genesis fixture reads stderr, c9e48edaa0) (A,B,C). Left: `root-lock.fixtures.ts` lock-keep staged-failure asserts on `stdout + stderr` (A,B,C); `replay-consumer.ts` refusal detail reads the concatenation (B,C); diagnostics inside thrown errors and the `noE2BIG` absence check are harmless (A,B); C would also split them.
- #940: buffer fixed (`GIT_MAX_BUFFER`, 01ddfdd047) (A,B,C); release-runner handoff to the incoming updater exists (`runReleaseRunner`, e8364ffcdd) (B). `gitTry` still drops the error (A,B,C); `gitStdoutToFile` drops it too (C).
- #934: headed is required on purpose; headless got Google's limited view (maps-route.md p3/p3b, operator "o1", no user-agent override) (A,B). Step 8 calls `open_tab` per provider and blepsis `open_tab` uses `newWindow: true`, so each provider opens a new window (B,C).

## F-889 frontmatter in motion coverage

- (a) Drop frontmatter from analysis: delete the frontmatter js record, run the markup scans after the frontmatter with offsets kept through `embeddedRecord` (B; C's alternative; A's deletion lean). Reason: frontmatter is build-time server code and cannot hold a browser reveal driver. Cost: the `frontmatter` parse-error offset row in `verify-fixtures.ts` tests removed behavior and goes; a frontmatter syntax error is left to `astro build` (B).
- (b) Keep parsing frontmatter with `allowReturnOutsideFunction` scoped to the frontmatter record, plus the scan offset change (C rec, A's map). Reason: matches the report's Expected text and keeps the fixture. Cost: keeps a parser for code that cannot change the result.
- Evidence: parsing came with the feature's first commit c43d15259d (2026-07-11); the only test of it is the parse-error offset row (A, checked).
- Pitfalls: offsets shift if the template is sliced without the base offset, removed by `embeddedRecord` (A,B,C). Empty frontmatter `---\n---` and a `---` line inside a frontmatter template string (C, B: pre-existing, not charted).
- Proof: an `.astro` file with `"<script>"` in a frontmatter string and a top-level `return`, plus a real template `<script>`: the gate exits 0, red before (A,B,C).

## F-912 split "Label: body"

- (a) The matcher derives the pair itself; delete `WriterSentence.pair`, `labelBodyPair` and both spreads from render `data-extractor.ts`; update mockup INDEX.md algorithm sentence (A,B,C).
- Derive from `sentence.normalized` (B,C) or `sentence.text` (A). B,C: normalized catches `**Label:** body`, where raw text has `:** `.
- (b) Keep the field and set it in writer-extractor (rejected by A,B,C: duplicates the rule, adds code).
- Do not move the render `wordStream` fallback into the matcher (B,C).
- Pitfalls: short labels match inside other words; the body must still render (A,B,C). Render fixture suite must stay green unchanged (A,B,C).
- Proof: mockup fixtures, pass (label and body in separate elements) and fail (body removed, MISSING) (A,B,C); C adds label-missing.

## F-927 bare argument read as prose

- Form: state the argument in the Input section as the siblings do, "The target arrives as `$ARGUMENTS`.", step 1 says "the target" (B); a dedicated line `Target: $ARGUMENTS` (A, C).
- Scope: activate-workspace only; it is the one positional fork skill whose only `$ARGUMENTS` sits inside an instruction step, the others state it as an input (B; A open). All 11 argument-taking positional fork skills plus a structural test (C).
- Structural test: no, it tests wording (B); yes (C).
- Proof: one live fork run `Skill(admin-activate-workspace, "website")` with another workspace active, done when the state shows workspace website; small paid run under the standing 3b answer (B). C: a structural test.
- Recorded prompts: no fixture under `.claude` names `admin-activate-workspace/SKILL.md` (A, checked).

## F-933 stream assertions

- (a) `spawnRunner` in `fixture-harness.ts` throws on a non-zero exit with non-empty stdout; delete the per-fixture copies of that check; repoint `root-lock` and `replay-consumer` to stderr (B,C). Net fewer lines.
- (b) Repoint the two sites only (B option; A's map had root-lock only).
- (c) Close as fixed on main naming f694f3b19f and c9e48edaa0 (B option; A option).
- Grep test banning `stdout + stderr`: no, tests form and flags correct uses (B); yes (C).
- Do not rename `failBoth`: two fixtures string-replace its signature to build the legacy runner (C). A's map floated the rename.
- Lesson line stays: one harness check does not stop the pattern on every path (A).
- Proof: a stub runner exiting 1 after writing stdout makes `spawnRunner` throw (B,C); full suite green.

## F-940 empty failure reason

- `gitTry` falls back to the error's message (or code) when child stderr is empty (A,B,C); same in `gitStdoutToFile` (C) and the test harness `gitTry` (C).
- Transition sentence for pre-01ddfdd047 installs: yes, one sentence (B), yes, three lines (C), A doubted: a stuck install reads its own old SKILL.md.
- Bootstrap launcher: not needed, `runReleaseRunner` exists (B; A's fork closes). Moving work before `readTree` to the handoff: no (B).
- `readTree` to `gitStdoutToFile`: no, smallest change keeps `gitTry` (C rec).
- Proof: run the updater with a PATH holding bun but no git; exit 1, stdout empty, stderr names ENOENT after the step prefix (B,C).

## F-934 headed window focus

- Framework part: step 8 opens one tab for the batch and drives each provider with `blepsis navigate`, `blepsis stop` once after the last read (B,C).
- Reuse the launch window's `about:blank` from `list_tabs` (one window) or open one tab (two windows): open question, answered by a hidden local probe of `launch`, `list_tabs`, `navigate`, `quit` (B,C).
- Headless with `set_user_agent`: probe it, delete `--headed` if it reads (C). Not reopened: operator answer "o1" chose headed with no user-agent override and the override was refused earlier as bot-check circumvention (A,B).
- Window class and Hyprland rule: outside the repo, recorded for Tamdoma/blepsis and the operator (A,B,C). No `hyprctl` in framework text (A,B,C); off-workspace Wayland windows can pause frames (C).
- Off route entirely (A's map) vs chart the one-tab part (B,C).
- Proof: B: a headed two-provider run keeps the blepsis window count steady (needs the operator's yes). C: `test:provider-discovery` plus a text contract test.

## Split (A,B,C)

One issue, independent leaves, no hard dependency. #933 and #940 stay two leaves (B,C). #934's one-tab part is a leaf (B,C) or off route (A).
