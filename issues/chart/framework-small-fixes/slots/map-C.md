# Territory Map, Slot C: framework-small-fixes

Checked against `origin/main` (`b7b3010176`, matching the live working tree on all target paths). Guided by `signposts.md` `## Taken` (picks `1a, 2b, 3a, 4a, 5a, 6a, 7a, 8a`) and the operator's simplicity/deletion instruction.

---

## 1. `#889` — motion-coverage parses `<script>` inside Astro frontmatter and rejects top-level `return`

### Main status
**Not fixed on `origin/main`.** `.claude/skills/_shared/libraries/motion-vocabulary/index.js` still runs its `<style>`/`<script>` and inline `style=` regex scans over the entire `.astro` file, and `parseJsRecord` still rejects top-level `return` (confirmed directly against `@babel/parser`: `return new Response(...)` throws `'return' outside of function`, and four shipped EmDash kit routes under `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-*-route.astro` plus five test pages use top-level `return new Response(...)`).

### Root cause
Layer: `.claude/skills/_shared/libraries/motion-vocabulary/index.js`
- `extractMarkupSourceRecords`: extracts the `--- ... ---` frontmatter into a `'js'` record, then runs `parseHtml(record.content)`, the `<(style|script)...>` `matchAll`, and the `\bstyle\s*=` `matchAll` across the full `record.content` instead of only the template slice after the closing frontmatter fence. Any `<script>`, `<style>`, or `style="..."` string or comment inside frontmatter is mis-extracted as template markup (and a `<script>` literal inside frontmatter swallows everything up to the next real `</script>`). In addition, frontmatter matching runs regardless of `record.kind` and does not require the closing `---` to sit on its own line.
- `parseJsRecord`: invokes `babelParser.parse` without `allowReturnOutsideFunction: true`, so valid Astro SSR/route frontmatter with a top-level `return` throws `MOTION_JS_PARSE_ERROR`.

### Smallest fix
1. In `extractMarkupSourceRecords`, only parse frontmatter when `record.kind === 'astro'`, anchor the closing `---` fence to its own line (`/^---[ \t]*\r?\n([\s\S]*?\r?\n)?---(?=[ \t]*(?:\r?\n|$))/`), compute `templateOffset = frontmatter ? frontmatter[0].length : 0`, and slice `template = record.content.slice(templateOffset)`. Run `parseHtml(template)` and both `matchAll` loops over `template`, adding `templateOffset` to every `embeddedRecord` offset so reported lines/columns stay exact.
2. In `parseJsRecord`, allow top-level return on frontmatter records (`allowReturnOutsideFunction: record.allowReturnOutsideFunction === true`, set on the frontmatter record in `extractMarkupSourceRecords`) so regular `<script>` blocks with invalid top-level `return` still fail as before.

**What it could break or invite later:**
- Preserves existing `offset/frontmatter` and `embedded-style-offset` line/column accuracy.
- A template literal inside frontmatter containing a bare `---` line on its own could still close the regex fence early (unlikely in real Astro code; full AST lexing would add disproportionate complexity).
- Keeping frontmatter parsed as JS invites future Astro-specific frontmatter syntax gaps (whereas frontmatter is server-side and can never contain a browser motion driver; see Fork 1).

### Material forks, practitioner questions, and pitfalls
- **Fork 1 (parse vs skip frontmatter as JS):**
  - **(a) Parse frontmatter with `allowReturnOutsideFunction: true` (recommended for strict compatibility):** honors the report's Expected behavior and keeps the existing `offset/frontmatter` fixture in `scripts/verify-fixtures.ts` intact.
  - **(b) Delete frontmatter JS extraction altogether (deletion-first alternative):** Astro frontmatter runs strictly at SSR/build time and can never register DOM reveal drivers (`document.querySelectorAll`, `IntersectionObserver`, `classList.add`). Skipping it removes a whole class of future server-JS parse false positives, at the cost of deleting the `offset/frontmatter` assertion in `scripts/verify-fixtures.ts`.
- **Pitfalls:**
  - *Losing line/column offsets when slicing:* slicing `record.content` without adding `templateOffset` back into `embeddedRecord` shifts template diagnostic lines. Removed by keeping `locationAt(record, templateOffset + match.index + ...)` against the original `record`.
  - *Empty frontmatter (`---\n---`):* the current regex requires a body line; using optional body capture `([\s\S]*?\r?\n)?` handles empty frontmatter cleanly and avoids `frontmatter[0].indexOf("")` returning `0`.
  - *Enabling `allowReturnOutsideFunction` globally:* would silently accept broken top-level `return` in browser `<script>` tags. Removed by scoping the flag to Astro frontmatter records only.

### Done-criterion proof
Run `bun run validators:verify-motion-vocabulary-fixtures` (`.claude/skills/_shared/libraries/motion-vocabulary/scripts/verify-fixtures.ts`) and `bun run test:sb-motion-astro` after adding `.astro` corpus cases to `fixtures/corpus.json` covering:
1. Frontmatter containing a `<script>` string/comment, `<style>` string, and `style="opacity: 0"` string followed by a real template `<style>` + `<script>` driver (must pass, 0 findings).
2. Frontmatter containing a top-level `return new Response("Not Found", { status: 404 })` (must pass, 0 findings; plus verify a real template `<script>` with top-level `return` still throws `MOTION_JS_PARSE_ERROR`).
3. Preserved line/column offsets for a finding in a template `<style>` after multi-line frontmatter.

---

## 2. `#912` — mockup-content-coverage reports writer `Label: body` items as `MISSING` when rendered as separate elements

### Main status
**Not fixed on `origin/main`.** `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/matcher.ts` (`matchSentence` / `pairMatches`) already implements split-pair matching when `sentence.pair` is set, and the render counterpart `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts` (`labelBodyPair`, landed in `af9884592e` / `6778b74f83` for `#771`) populates `pair`. However, `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/writer-extractor.ts` (`extractWriterSentences` -> `emitBlock`) never populates `pair`, and `types.ts` marks `pair` as render-census-only.

### Root cause
Layer: `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/matcher.ts` and `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts`.
`labelBodyPair` was placed in the render-side `data-extractor.ts` and threaded through an optional `WriterSentence.pair` field instead of living in the shared `matcher.ts` where `pairMatches` already owns matching. As a result, writer sentences produced by `writer-extractor.ts` never get the split `Label: body` fallback, even though `mockup-paragraph-coverage` and `render-paragraph-coverage` share `matchSentence`.

### Smallest fix
**Net-negative LOC unification (one home per fact):**
1. Move `labelBodyPair` into `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/matcher.ts` and compute the split lazily inside `matchSentence` on a substring miss from `sentence.normalized` (splitting on `': '` into exactly 2 non-empty parts with `label.length <= 80` and `!/[.!?]/.test(label)`, then checking `corpus.normalized_text.includes(normalizeText(label)) && corpus.normalized_text.includes(normalizeText(body))`).
2. Delete `pair?: [string, string]` from `WriterSentence` in `mockup-paragraph-coverage/scripts/lib/types.ts` (confirmed: `matcher.ts` is the sole reader across `_shared/libraries`).
3. Delete `labelBodyPair` and the two `pair` wiring sites in `render-paragraph-coverage/scripts/lib/data-extractor.ts` (`toTypedResult` and `toRenderedParagraph`).
4. Update `mockup-paragraph-coverage/INDEX.md` `## Algorithm` (and verify `render-paragraph-coverage/INDEX.md` `## Typed Payloads` still matches).

Running `labelBodyPair` on `sentence.normalized` (already markdown-stripped and whitespace-collapsed) also avoids a subtle bug with bold-colon markdown like `- **Office:** (555) 123-4567`, where the raw text has `:** ` (no `': '`) while `normalized` has `office: (555) 123-4567`.

**What it could break or invite later:**
- Short common labels (e.g. `Phone: 555-1234`) match anywhere `phone` appears as a substring in `corpus.normalized_text` (already true of `pairMatches` in `render-paragraph-coverage` today; `body` must still match verbatim, so a dropped body always fails).
- Multi-sentence list items like `- Service: First sentence. Second sentence.` split into `Service: First sentence` (matched via pair) + `Second sentence` (matched normally).
- Colon-free mockup rendering may still appear in the informational `invented` count (which `mockup-paragraph-coverage/INDEX.md` `## Invented Sentences` explicitly states never affects pass/fail).

### Material forks, practitioner questions, and pitfalls
- **Fork 1 (match rule scope):**
  - **(a) Unify `labelBodyPair` in `matcher.ts` on `sentence.normalized` and delete `WriterSentence.pair` (recommended):** negative LOC, zero duplication between mockup and render gates, handles `**Label:** body`.
  - **(b) Populate `pair` in `writer-extractor.ts` using a shared helper:** keeps `WriterSentence.pair` alive unnecessarily and adds code instead of deleting it.
- **Fork 2 (should mockup coverage also adopt render-coverage's `wordStream` fallback from `bddfa46d1c`?):**
  - **(a) No — keep `labelBodyPair` only (recommended):** `render-paragraph-coverage/INDEX.md` `## Algorithm` explicitly notes *"The mockup gate's matcher is unchanged."* `#912` is specifically about split `Label: body` items where label and body may be separated by other elements (e.g., an icon, badge, or sibling markup), which contiguous `wordStream` would NOT match anyway; `pairMatches` handles non-contiguous split elements directly.
- **Pitfalls:**
  - *Splitting on raw markdown text instead of `normalized`:* misses `- **Label:** body` (`:** `) and could split on `: ` inside markdown links/HTML attributes. Removed by splitting `sentence.normalized` (where markdown is stripped and `normalizeText` has already run) and re-normalizing the two halves to strip outer punctuation around the colon.
  - *Breaking render-coverage's existing `label: body` tests:* `data-extractor.ts` already ran `normalizeText` before setting `normalized`, and `pairMatches` called `normalizeText` on each half. Removed by running `bun run validators:verify-render-coverage-fixtures` alongside `bun run validators:verify-mockup-coverage-fixtures`.
  - *Allowing missing body or missing label to pass:* `pairMatches` requires BOTH halves non-empty and BOTH present in `corpus.normalized_text`. Test both negative cases (label missing, body missing) explicitly.

### Done-criterion proof
Run both `bun run validators:verify-mockup-coverage-fixtures` and `bun run validators:verify-render-coverage-fixtures`, after adding mockup fixtures under `.claude/skills/_shared/libraries/mockup-paragraph-coverage/kit/fixtures/` proving:
1. Writer list items `- Service Label: body text` and `- **Office Name:** (555) 123-4567` PASS when the mockup renders label and body as separate elements (`<h3>Service Label</h3><p>body text</p>`) without a colon.
2. Same writer items FAIL (`MISSING`) when either the label OR the body is omitted from the mockup.
3. Sentences with two colons (`a: b: c`) or sentence-ending punctuation before the colon (`Dr. Smith: body`) do NOT split falsely.

---

## 3. `#927` — `admin-activate-workspace` run as a fork with bare `"website"` reported "no target"

### Main status
**Not fixed on `origin/main`.** `.claude/skills/admin-activate-workspace/SKILL.md` (`context: fork`, `argument-kind: positional`) still places `$ARGUMENTS` only inline inside `## Process` step 1 (`1. Validate \`$ARGUMENTS\` and resolve the target...`). When substituted with `"website"`, the prompt reads `1. Validate \`website\` and resolve the target...` with no separate argument header/field (because referencing `$ARGUMENTS` in the skill body suppresses Claude Code's automatic `ARGUMENTS:` footer), so a bare word reads as generic instruction prose.

**Sibling audit across all 15 `context: fork` + `argument-kind: positional` skills:**
- **11 take arguments, and ALL 11 embed `$ARGUMENTS` inline inside a prose sentence** rather than in a labeled argument field:
  - `.claude/skills/admin-activate-workspace/SKILL.md` (`## Process` step 1: `1. Validate \`$ARGUMENTS\`...`)
  - `.claude/skills/admin-activate-partner/SKILL.md` (`## Input`: `- The value may be supplied as \`$ARGUMENTS\`...` — right after an example naming `mdc`, so passing `mdc` reads like prose/example!)
  - `.claude/skills/admin-mini-blueprint/SKILL.md` (`## Input`: `The request arrives as \`$ARGUMENTS\`, ...`)
  - 8 `admin-satellite-*` skills (`approve`, `decommission`, `decommission-abort`, `discard`, `mark-handoff`, `reject`, `republish`, `resume`) (`## Input`: `The command receives \`network_id\` ... as \`$ARGUMENTS\`.`)
- **4 take no arguments** (`admin-satellite-decommission-stage2`, `admin-satellite-help`, `admin-satellite-publish-cadence`, `admin-satellite-status`) and write `This command takes no arguments; \`$ARGUMENTS\` is empty.`

### Root cause
Layer: skill prompt template contract for `context: fork` + `argument-kind: positional` skills (`.claude/skills/admin-activate-workspace/SKILL.md` and its 10 argument-taking positional fork siblings).
In a forked skill, the subagent has no caller conversation history; the substituted `SKILL.md` is its entire prompt. Referencing `$ARGUMENTS` suppresses runtime `ARGUMENTS:` appending, so embedding `$ARGUMENTS` inline inside a prose sentence leaves no structural boundary separating caller-supplied data from static instructions. A bare single-word target (`website`, `mdc`, etc.) collapses into grammatical prose.

### Smallest fix
Put `$ARGUMENTS` on its own dedicated, labeled data line at the top of `## Input` (never inline in a prose sentence), e.g.:
```markdown
## Invocation Argument

`ARGUMENTS`: `$ARGUMENTS`
```
(or `Supplied target: \`$ARGUMENTS\`` under `## Input`), and change `## Process` step 1 in `admin-activate-workspace/SKILL.md` to refer to "the supplied target above" (removing inline `$ARGUMENTS` from prose). Apply the same dedicated-line shape to the other 10 argument-taking `context: fork` + `argument-kind: positional` skills so the same defect cannot recur in `admin-activate-partner` or `admin-satellite-*`.

**What it could break or invite later:**
- Check whether any recorded prompt contract (signposts `7a`) covers `admin-activate-workspace` or `admin-activate-partner` or `admin-satellite-*` — positional admin skills are user/orchestrator-invoked and not part of paid stage recordings, but verify before editing siblings.
- If a caller passes empty arguments, `Supplied arguments: \`\`` makes emptiness visually unambiguous (unlike `Validate \`\` and resolve...` or `The command receives \`network_id\` as \`\`.`).

### Material forks, practitioner questions, and pitfalls
- **Fork 1 (dedicated `$ARGUMENTS` line vs deleting `$ARGUMENTS` to rely on Claude Code auto-append):**
  - **(a) Dedicated labeled line (`## Invocation Argument` / `Supplied arguments: \`$ARGUMENTS\``) (recommended):** explicit, runtime-independent (works in Claude Code, Codex, and local substitution tests), unmistakably distinguishes empty vs bare-word values.
  - **(b) Delete `$ARGUMENTS` from the body altogether:** fewer characters, relies on Claude Code's implicit `ARGUMENTS: <value>` footer; brittle if another runtime/harness does not auto-append or if someone later adds `$ARGUMENTS` back in prose.
- **Fork 2 (scope: `admin-activate-workspace` alone vs all 11 argument-taking positional fork skills):**
  - **(a) All 11 argument-taking `context: fork` + `argument-kind: positional` skills + a structural test (recommended):** one shared cause (`signposts.md` 1a/2b), prevents `admin-activate-partner` (identical bare-word hazard) and `admin-satellite-*` from failing the same way.
  - **(b) `admin-activate-workspace` only:** smaller diff, leaves `admin-activate-partner` vulnerable to bare-slug misreads.
- **Pitfalls:**
  - *Forgetting the 4 no-argument positional fork skills (`admin-satellite-help`, etc.):* a naive test requiring a dedicated line on every `context: fork` + `argument-kind: positional` skill would fail on skills that intentionally take no arguments. Removed by scoping the rule to skills that accept arguments (or excluding `takes no arguments` / letting no-arg skills drop `$ARGUMENTS` or use the same line).
  - *Changing `argument-kind: handoff` skills:* handoff fork skills pass `"$ARGUMENTS"` to `inject-context.ts` and read a path; do not touch them.

### Done-criterion proof
A deterministic structural test (e.g., under `.claude/hooks/tests/` or skill registry tests) that scans every `SKILL.md` with `context: fork` and `argument-kind: positional` (accepting arguments), substitutes `$ARGUMENTS` with a bare English word (`"website"`), and asserts:
1. `$ARGUMENTS` appears on its own dedicated labeled line (never embedded mid-sentence in prose like `Validate \`$ARGUMENTS\``).
2. After substituting `"website"`, the rendered prompt contains the labeled argument line with `website` and no leftover `$ARGUMENTS` token.
3. All existing hook/skill tests pass (`validate-handoff-schema.test.ts`, `manual-phase-close.test.ts`, `session-lease-replay.test.ts`).

---

## 4. `#933` — factory-update tests asserting on concatenated `stdout+stderr` mask doubled writes

### Main status
**Partially fixed on `origin/main`, defect still present.**
- Already landed on `origin/main`: `f694f3b19f` changed `failBoth` in `run-factory-update.ts` to write stderr only; `c9e48edaa0` updated `genesis.fixtures.ts` (dropping the vacuous second-SHA check) and converted many fixture checks to `.stderr`; `0b13fb2302`, `35c086b10c`, and `0c64f00456` enforced the empty-stdout-on-failure contract across `runReleaseRunner` and `runInstall`.
- **Still present on `origin/main`:**
  1. `.claude/skills/admin-factory-update/test/root-lock.fixtures.ts` (`lock-keep-staged-failure`): still asserts on `const combined: string = result.stdout + result.stderr; if (!combined.includes("sharp"))` (missed when `c9e48edaa0` converted the earlier case in the same file to `result.stderr`).
  2. `.claude/skills/admin-factory-update/test/replay-consumer.ts` (`expectRefusal`): still reads refusal detail from `(run.stdout + run.stderr).trim().split(NL)[0]`.
  3. `.claude/skills/admin-factory-update/test/scale.fixtures.ts` (`noE2BIG`): checks `(run.stdout + run.stderr).includes("E2BIG")` (and its exit-2 error message formats `stopped.stdout` instead of `stopped.stderr`).
  4. Five `markerless-*.fixtures.ts` files (`markerless-consumer-authored`, `markerless-adopted-then-retired`, `markerless-execbit`, `markerless-failed-adoption`, `markerless-pre-adoption-untouched`) still print/format `.stdout` on non-zero exits (now always `""`).
  5. **Root gap:** `.claude/skills/admin-factory-update/test/fixture-harness.ts` (`spawnRunner`) does NOT assert `stdout === ""` on non-zero exits, so the vast majority of the ~40 fixture files still never verify the empty-stdout contract and would miss a regression back to doubled writes.

### Root cause
Layer: `.claude/skills/admin-factory-update/test/fixture-harness.ts` (`spawnRunner`) and the remaining concatenated/stale-stream sites in `admin-factory-update/test/`.
Because the stream invariant (`exitCode !== 0 => stdout === ""`) is only checked ad-hoc in a handful of fixtures (`consumer-path.fixtures.ts`, `release-runner.fixtures.ts`, `install-scripts.fixtures.ts`, `root-meta.fixtures.ts`) instead of centrally at the harness boundary, individual fixtures kept concatenating `stdout + stderr` or reading `.stdout` without noticing.

### Smallest fix
1. **Enforce the stream invariant once in `fixture-harness.ts` (`spawnRunner`):** whenever `runRunner` or `runRunnerWithGenesis` exits non-zero and `result.stdout !== ""`, fail immediately (or provide an opt-out only if a fixture explicitly tests a non-contracted raw script — verified: every current fixture, including `release-runner.fixtures.ts`'s exit-7 stub and older-generation child, expects `stdout === ""` on non-zero exit because `runReleaseRunner` pipes older children at the parent boundary).
2. Replace the remaining `stdout + stderr` assertion sites:
   - `test/root-lock.fixtures.ts` (`lock-keep-staged-failure`): read `result.stderr` directly (matching the earlier case in the same file).
   - `test/replay-consumer.ts` (`expectRefusal`): read `run.stderr` and check `run.stdout === ""`.
   - `test/scale.fixtures.ts` (`noE2BIG`): check `run.stderr.includes("E2BIG")` and `run.stdout.includes("E2BIG")` separately (or drop stdout concat since non-zero exits already assert empty stdout) and fix the exit-2 failure message to slice `stopped.stderr`.
   - Fix the stale `.stdout` error-message / log slices in the five `markerless-*.fixtures.ts` files to read `.stderr`.
3. Add a deterministic check in `test/fixture-harness-proof.test.ts` that rejects `stdout + stderr` / `stderr + stdout` assertions in `admin-factory-update/test/*.fixtures.ts` (and proves `spawnRunner` fails when a non-zero exit emits on stdout).

**What it could break or invite later:**
- `test/framework-history/project-wrangler.fixtures.ts` checks `preflight.stdout.includes(installLine) || preflight.stderr.includes(installLine)` on `wrangler-runner.ts` (not `run-factory-update.ts`); leave that boundary distinct or verify `wrangler-runner`'s own stream contract separately.
- **Do NOT rename `failBoth` in `run-factory-update.ts` without updating `release-runner.fixtures.ts` and `install-scripts.fixtures.ts`:** both fixtures string-replace `"function failBoth(message: string, code: number): never {"` to synthesize the legacy mirrored-write runner!

### Material forks, practitioner questions, and pitfalls
- **Fork 1 (enforce `exitCode !== 0 => stdout === ""` inside `spawnRunner` vs per-fixture):**
  - **(a) Inside `spawnRunner` in `fixture-harness.ts` (recommended):** 3 lines protect every existing and future fixture (~111 non-zero exit cases across the suite) and lets redundant per-fixture `if (stdout !== "")` checks stay or shrink.
  - **(b) Per-fixture edits only:** leaves new fixtures unprotected unless every author remembers to check `stdout === ""`.
- **Pitfalls:**
  - *Error-message formatting vs assertions:* several fixtures format `"out=" + (run.stdout + run.stderr)` inside `throw new Error(...)` when an *unexpected* exit code occurs. A naive regex ban on `stdout + stderr` would flag diagnostic error strings; format `"out=" + run.stdout + " err=" + run.stderr` (already the dominant style in `admin-factory-update/test/`) so both streams stay visible on unexpected crashes without ever concatenating them.
  - *Breaking legacy-runner simulation tests:* as noted above, do not rename `failBoth` casually.

### Done-criterion proof
Run `bun run test:factory-update` and `bun run test:factory-update-proofs`, with a proof in `fixture-harness-proof.test.ts` verifying:
1. `spawnRunner` throws if a spawned updater exits non-zero with any bytes on `stdout` (tested against a 2-line temp script that writes to both streams and exits 1).
2. No `admin-factory-update/test/*.fixtures.ts` file (or `replay-consumer.ts`) concatenates `stdout + stderr` for assertions.

---

## 5. `#940` — pre-`54e4b44` updater exits 1 with empty `Failed to list incoming files:` and cannot install its own fix

### Main status
**Partially fixed on `origin/main`; two concrete defects remain.**
- Already landed on `origin/main`:
  - `GIT_MAX_BUFFER = 64 * 1024 * 1024` (64 MiB) in `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (26× headroom over the 2.4 MB release tree).
  - `runReleaseRunner` (landed in `e8364ffcdd`, stream-hardened in `35c086b10c`/`0c64f00456`), which re-executes the incoming release's updater whenever its scripts differ from the installed copy — so no post-`e8364ffcdd` install can get stuck on its own updater bug after `readTree(incoming)`.
  - `gitStdoutToFile` + `readRecords` for unbounded provenance history walks (`readShippedTuples`).
- **Still NOT fixed on `origin/main`:**
  1. `gitTry` in `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` still drops `error.code`, `error.signal`, and `error.message` when `failure.stderr` is empty (`GitFailure` only reads `status`, `stdout`, `stderr`). Any future spawn/buffer/signal failure (`ENOBUFS`, `ENOENT`, `E2BIG`, `ETIMEDOUT`, etc.) still prints a trailing colon with nothing after it at every caller (`readTree`, `readWorktree`, `readBlobText`, `loadReleaseTrees`, etc.).
  2. `.claude/skills/admin-factory-update/SKILL.md` `## Transition` section still omits the manual crossover recovery for consumer installs still stuck on a pre-`54e4b44` / pre-`e8364ffcdd` updater.

### Root cause
Layer:
1. `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (`gitTry`): `execFileSync` reports Node/Bun system errors (`ENOBUFS`, `ENOENT`, `E2BIG`) on `error.code` / `error.message` while `error.stderr` is empty (`""` or `null`). Returning `stderr: ""` discards the only explanation of the failure before all ~25 callers format `"Failed to ...: " + res.stderr`.
2. `.claude/skills/admin-factory-update/SKILL.md` `## Transition`: documents retired skills, not how to cross over from a pre-handoff updater that fails before applying the release. (Past installed copies on consumers cannot be patched remotely; per `signposts.md` 4a, the framework's responsibility is fixing `gitTry` going forward and documenting the one-time crossover in `## Transition`.)

### Smallest fix
1. In `run-factory-update.ts` (`gitTry`): extend `GitFailure` with `code?: string; signal?: string | null` and when `rawErr.trim().length === 0`, synthesize `errText` from `failure.code` / `failure.signal` / `failure.message` (e.g., `failure.code ? failure.code + ": " + failure.message : failure.signal ? "signal " + failure.signal : failure.message`). That fixes all ~25 `gitTry` callers (including `readTree` and `loadReleaseTrees`) in ~4 lines with zero caller changes. (Note: callers expecting normal exit-1 with empty stderr — `ensureRemote`'s `config --get`, `needsInstall`'s `diff --cached --quiet`, `indexRes` — branch on `ok`/`status` and do not assert `stderr === ""`.)
2. In `.claude/skills/admin-factory-update/SKILL.md` `## Transition`: add 3 lines documenting the one-time crossover for pre-`54e4b44` installs stuck on `Failed to list incoming files:` (extract `.claude/skills/admin-factory-update/scripts/` from `tamdomasource/release` into a temp directory and run `bun <tmp>/run-factory-update.ts` from the repo root).

**What it could break or invite later:**
- `readTree` (`ls-tree -r -z --full-tree`) still uses `gitTry` with a 64 MiB ceiling. Today's release tree is ~2.4 MB; if releases ever exceed 64 MiB, `readTree` would hit `ENOBUFS` — now clearly diagnosed instead of empty, or prevented completely if `readTree` reuses `gitStdoutToFile` (see Fork 1).
- `gitTry` in `test/fixture-harness.ts` has the same `stderr`-only catch block; fixing it there too (2 lines) avoids blank test-harness errors.

### Material forks, practitioner questions, and pitfalls
- **Fork 1 (keep `readTree` on `gitTry` with 64 MiB vs switch `readTree` to `gitStdoutToFile`):**
  - **(a) Keep `readTree` on `gitTry` + fix `gitTry` fallback (recommended):** smallest change (~4 lines), 26× headroom, and fixes ALL 25 `gitTry` callers (not just `ls-tree`) for `ENOBUFS`/`ENOENT`/`E2BIG`.
  - **(b) Also stream `readTree` through `gitStdoutToFile`:** removes the 64 MiB ceiling on `ls-tree` altogether (reusing a helper already in the file), slightly more diff; note `loadReleaseTrees` takes a `root` cwd whereas `gitStdoutToFile` currently uses `process.cwd()`.
- **Pitfalls:**
  - *Checking `rawErr === ""` vs `rawErr.trim().length === 0`:* whitespace-only stderr should still fall back to `code`/`message`.
  - *Synthesizing an `ENOBUFS` test without building a >64 MiB repo:* in a unit/fixture test, either export `gitTry` with an optional `maxBuffer` override (or test `ENOENT` by running with an empty `PATH` so `git` fails to spawn with `ENOENT` and empty stderr — zero production-API changes and deterministic!). Testing `ENOENT` via `PATH=""` (or a small exported `gitTry` unit test with `maxBuffer: 1`) proves the real `execFileSync` error path with zero mocks.
  - *Forgetting `gitStdoutToFile` error fallback:* `gitStdoutToFile` (lines 581-595 of `run-factory-update.ts`) ALSO drops `res.error.code`/`res.error.message` when `res.stderr` is empty! Apply the exact same 1-line fallback there (`errText.trim().length > 0 ? errText : (res.error?.message ?? "")`).

### Done-criterion proof
Run `bun run test:factory-update` and `bun run test:factory-update-proofs`, plus a new deterministic test proving:
1. A `gitTry` spawn error with empty stderr (e.g., `ENOBUFS` against a tiny buffer or `ENOENT` with `PATH=""` on a real `runRunner` call) exits 1 with empty `stdout` and a non-empty `stderr` naming the error code/message (never ending in `": \n"`).
2. `gitStdoutToFile` similarly surfaces `res.error.message` when `stderr` is empty.

---

## 6. `#934` — Headed `blepsis` windows for satellite Maps reads open on the operator's active Hyprland workspace and steal focus

### Main status
**Not fixed on `origin/main`.** `.claude/skills/arch-discover-providers/subroutines/discovery/search-providers.md` (`## Procedure` step 5) hard-requires `blepsis launch --headed`, and step 8 calls `open_tab` per provider.

### Root cause
Two distinct causes across two repos:
1. **Framework skill layer (`.claude/skills/arch-discover-providers/subroutines/discovery/search-providers.md`, `## Procedure` steps 5 & 8; `.claude/skills/arch-discover-providers/SKILL.md`):**
   - Step 5 unconditionally demands `blepsis launch --headed` for every Maps read batch (originally written when `blepsis` switched to headless-default in `0b8ae046ae` / `0b9849fc73`, so the operator could handle cookie consent if needed).
   - Step 8 runs `open_tab` + `stop` for **every provider** instead of reusing a single tab with `navigate`.
2. **External `blepsis` core (`Tamdoma/blepsis` at `/home/ivan/Work/infra/blepsis/scripts/cdp-core.mjs`, `dispatchCdpCommand` `cmd === 'open'` and `launchBrowser` — OUTSIDE `tamdoma-framework`):**
   - `open_tab` calls `Target.createTarget({ url: 'about:blank', newWindow: true, background: true })` (added in `Tamdoma/blepsis` `headless-default` so hidden pages each get a live window). In `--headed` mode on Hyprland/Wayland, `newWindow: true` spawns a **brand new OS Chrome window on the active workspace and steals focus on EVERY provider read**, which explains the operator's exact observation (*"as long as it's running, the windows keep being opened"*).
   - `blepsis` explicitly rejected per-desktop focus/workspace rules in its own `headless-default` brief (*"A visible window that stays live needs per-desktop focus rules that a public repo cannot ship"*), and Chrome windows placed off-workspace on Wayland stop drawing animation frames (triggering `blepsis`'s paused-page refusal).

### Smallest fix
**Deletion-first — contingent on ONE read-only charting probe (`signposts.md` 5a):**
- **Probe at charting (read-only, no live state change):** test whether default headless `blepsis launch` (and, if `HeadlessChrome` UA causes Google Maps limited view, `blepsis set_user_agent` with a standard Chrome UA) successfully loads a public Google Maps place URL and exposes rating, review count, and profile URL.
- **Branch A — if headless Maps reads work (best, negative LOC):**
  Delete `--headed` from `.claude/skills/arch-discover-providers/subroutines/discovery/search-providers.md` (`## Procedure` step 5) and update `arch-discover-providers/SKILL.md` (`## Subroutines`, `## Process`, `## Validation Checklist`) to use default headless `blepsis launch` (plus `set_user_agent` if the probe shows it is needed), keeping `--headed` strictly as the operator-run remediation when a consent/limited-view page halts `PROVIDER_MAPS_READ_FAILED`. Result: **zero windows open, zero focus stolen, zero WM-specific code, works on every OS/compositor.**
- **Branch B — if Google Maps genuinely blocks headless even with `set_user_agent`:**
  1. **Inside `tamdoma-framework`** (`search-providers.md` `## Procedure` step 8): open **one** tab (or reuse the initial tab from `list_tabs`) and drive every provider sequentially via `blepsis navigate <target> <url>` instead of calling `open_tab` per provider — eliminating repeated window creation (N focus-steals → 1).
  2. **Silent Hyprland/Omarchy workspace placement:** out of scope for `tamdoma-framework` (zero Hyprland/Omarchy code exists in `.claude/`, and `signposts.md` hard limits forbid writes outside the framework repo). Record as an optional seed to `Tamdoma/blepsis` (e.g., passing a distinct `--class=blepsis` / app-id on Linux so an operator's own Hyprland `windowrule` can place it silently — while noting the Wayland paused-frame caveat).

**What it could break or invite later:**
- Under Branch A: first-time EU/consent-gated profiles still need one manual `--headed` consent click in blepsis's dedicated profile; the existing `PROVIDER_MAPS_READ_FAILED` consent halt in `search-providers.md` step 8 already handles this cleanly (and logins/cookies persist across headless/headed mode switches in blepsis's shared profile).
- Under Branch B: reusing one tab across providers could leak Maps search panel state between providers if the agent doesn't wait for the new URL/panel to load before reading; `navigate` already waits for load, and verifying the panel's name and city match the provider is already mandated in step 8.
- Check `signposts.md` 7a: inspect whether any recorded prompt fixture covers `arch-discover-providers` (`search-providers.md`) before editing it; if so, re-record under the standing 3b answer rather than cutting the fix.

### Material forks, practitioner questions, and pitfalls
- **Fork 1 (does headless `blepsis` read Google Maps reliably? — MUST be resolved by 1 read-only charting probe per `signposts.md` 5a):**
  - **(a) Headless works (plain or with `set_user_agent`) → delete `--headed` (recommended if probe passes):** removes the root cause completely, negative LOC, cross-platform.
  - **(b) Headless blocked by Google Maps → single-tab `navigate` reuse in `search-providers.md` + record WM placement as out-of-repo (`Tamdoma/blepsis` / Omarchy config).**
- **Fork 2 (should `tamdoma-framework` add `hyprctl` / Hyprland workspace dispatch around `blepsis`?):**
  - **(a) No (recommended):** framework is WM-agnostic, `blepsis` itself rejected per-desktop focus rules, and off-workspace Wayland windows pause Chrome rendering (`PAUSED_MESSAGE` in `cdp-core.mjs`).
- **Pitfalls:**
  - *Assuming only 1 window opens per run:* false — `blepsis open_tab` passes `newWindow: true`, so step 8 opens a fresh OS window for every provider. Even under Branch A, reusing one tab with `navigate` is cleaner and faster (1 tab/daemon instead of N).
  - *Forgetting `HeadlessChrome` UA:* `blepsis` docs explicitly warn hidden Chrome sends a `HeadlessChrome` user agent and provide `blepsis set_user_agent` as the override. Test both plain headless and `set_user_agent` in the probe!
  - *Moving a headed Chrome window off-workspace on Hyprland:* Wayland stops sending frame callbacks to unmapped workspaces, which can stall Maps WebGL/canvas or trigger `blepsis`'s paused-page guard. Removed completely by Branch A.

### Done-criterion proof
1. **Charting probe (one read-only observation, `signposts.md` 5a):** run headless `blepsis launch` + `open_tab`/`navigate` on one public Google Maps place URL (with and without `set_user_agent`) and record whether rating, review count, and canonical place URL are readable.
2. **Framework boundary test:** run `bun run test:provider-discovery`, plus a deterministic contract test on `.claude/skills/arch-discover-providers/subroutines/discovery/search-providers.md` and `SKILL.md` verifying:
   - Under Branch A: step 5 launches default headless `blepsis launch` (not `--headed`), `--headed` appears only in the consent/limited-view remediation, and step 8 reuses one tab via `navigate`.
   - Under Branch B: step 8 opens at most one tab and uses `navigate` per provider (never `open_tab` in the per-provider loop).

---

## Proposed Split & Dependencies

Under `signposts.md` `## Taken` (2b: one shared cause = one leaf; 3a: every report showing a defect or repeated manual/interrupting step stays charted):

**All 6 reports stay charted.** None is fully fixed on `origin/main` (`b7b3010176`), and none is a non-defect under 3a.

| Leaf | Reports | Owned Surface | Shared Cause? | Dependencies |
|---|---|---|---|---|
| **1. `motion-astro-frontmatter`** | `#889` | `.claude/skills/_shared/libraries/motion-vocabulary/` (`index.js`, `fixtures/corpus.json`, `scripts/verify-fixtures.ts`) | Single cause (frontmatter leaked into markup scan + Babel top-level return) | None |
| **2. `mockup-label-body-pair`** | `#912` | `.claude/skills/_shared/libraries/mockup-paragraph-coverage/` (`matcher.ts`, `types.ts`, `INDEX.md`, fixtures) + deletion in `render-paragraph-coverage/scripts/lib/data-extractor.ts` | Single cause (`labelBodyPair` stranded in render-only extractor instead of shared `matcher.ts`) | None |
| **3. `positional-fork-arguments`** | `#927` | `.claude/skills/admin-activate-workspace/SKILL.md` (+ 10 argument-taking `context: fork` + `argument-kind: positional` siblings, if Fork 2a taken) + structural test | Single cause (inline-prose `$ARGUMENTS` on positional fork skills) | None |
| **4. `factory-update-stream-assertions`** | `#933` | `.claude/skills/admin-factory-update/test/` (`fixture-harness.ts`, `root-lock.fixtures.ts`, `replay-consumer.ts`, `scale.fixtures.ts`, 5 `markerless-*.fixtures.ts`, `fixture-harness-proof.test.ts`) | Single cause (unpoliced failure stream contract & leftover `stdout+stderr` concats in test suite) | None (soft merge-ordering with Leaf 5 only if run concurrently on `admin-factory-update/test/`) |
| **5. `factory-update-git-error-and-transition`** | `#940` | `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (`gitTry`, `gitStdoutToFile`), `SKILL.md` (`## Transition`), `test/fixture-harness.ts` (`gitTry`) + proof test | Single cause (empty-stderr system errors dropped in `gitTry` + missing crossover doc for pre-`54e4b44` installs) | Soft: write its new proof test under Leaf 4's single-stream rule (`stderr` only, empty `stdout`); no hard blocker |
| **6. `provider-maps-browser-focus`** | `#934` | `.claude/skills/arch-discover-providers/subroutines/discovery/search-providers.md`, `SKILL.md`, `test/` | Single cause (`--headed` + per-provider `open_tab` spawning N focus-stealing windows) | Blocked only at charting on 1 read-only headless-Maps probe (`signposts.md` 5a) to pick Branch A vs Branch B; WM-level silent placement (if Branch B) belongs outside this repo (`Tamdoma/blepsis` / Omarchy) |

**Note on `#933` and `#940`:** Strictly under 2b, they have distinct root causes (test-harness stream assertions vs runtime `gitTry` error fallback + Transition doc) and belong in two small independent leaves (4 and 5). Both touch `admin-factory-update/test/fixture-harness.ts`, so landing Leaf 4 before Leaf 5 (or merging them ONLY if the door wants a single PR touching `fixture-harness.ts`) avoids a trivial merge conflict. No other leaves share files or have any dependency.
