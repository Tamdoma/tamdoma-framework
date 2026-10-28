# Plan: spam-list-markdown

Slot A plan.synthesis. Brief and design agree; no conflicts to note for review.

## Read-first

- `.claude/skills/test-audit-backlink-portfolio/scripts/build-disavow.ts` — `loadSpamSignals` (line ~104) reads `## Detection list` via regex; CLI `main()` (~line 540) calls `parseFlags` and `loadSpamSignals()` at `ctx` build.
- `.claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts` — boundary suite; `writeRun` synthesizes run folders, `runBuilder` spawns the real builder. New cases appended in `describe("spam-signal detection list (spam-list-markdown)")`.
- `.claude/skills/test-audit-backlink-portfolio/kit/spam-signals/*.md` — the three kit files; `INDEX.md`/`README.md` are filtered out by the loader.
- `.claude/skills/test-audit-backlink-portfolio/scripts/lib/pull-rebuild.ts` — `RebuildRefusal`.
- `.claude/skills/test-audit-backlink-portfolio/scripts/lib/prior-disavow.ts` — `parseFlags` (unknown flag → `PriorDisavowError("usage")` → `HALT: usage`).
- `package.json` — the four check scripts (`test:backlink-*` lines 151–157).

## Decisions

- **D1 — markdown-it section-scoped list read.** `loadSpamSignals` parses each kit file with installed `markdown-it` (`md.parse(text, {})`, default options). The detection list is the content of the first `fence` token whose `info.trim()` equals `"text"`, found after the `heading_open` with `tag === "h2"` whose inline content is `Detection list` and before the next `heading_open` with `tag` `h1` or `h2`. Phrase/token derivation is unchanged: split on `,`, trim, lowercase, drop empties; tokens are the phrases' whitespace-split words. A missing `## Detection list` section, no qualifying `text` fence in the section, or a fence yielding zero phrases throws `RebuildRefusal("KIT_RESOLUTION_MISS", file)` (basename form, matching the existing `citation_key` miss). The `citation_key` frontmatter regex stays: `\S+` is CRLF-safe because `\r` is whitespace.
- **D2 — `--spam-signals-path` CLI flag.** Mirrors `--rules-path`: added to `parseFlags` allow-list, `loadSpamSignals(dir = SPAM_SIGNALS_DIR)` takes the directory (answers the design's open question: `SPAM_SIGNALS_DIR` is a module constant, no existing arg or env covers the kit dir, and a parameter on the loader is the sanctioned route). Production callers unchanged; the flag exists so tests point the builder at CRLF and mutant kit dirs without a test-only branch.
- **D3 — CRLF proof over an isolated tree copy, not the worktree.** A committed test copies `.claude/` and `package.json` into a `mkdtemp`, symlinks `node_modules`, converts `kit/spam-signals/*.md` to CRLF (`\r\n`→`\n` normalize then `\n`→`\r\n`, idempotent), and spawns the four named checks there with `SPAM_CRLF_COPY=1`. The copy-builder test is `test.skipIf(SPAM_CRLF_COPY === "1")`, so the copied suite cannot recurse. Chosen over `git worktree`/`git archive` (archives HEAD, not the working tree, and drags git bookkeeping into a unit test) and over subset copies (the spine test's transitive imports — workflow scripts, fixtures, replay module — make subset lists brittle). `cpSync`/`symlinkSync`/`mkdtempSync` are existing repo fixture primitives; the node_modules symlink is exercised by the inner checks' own dependency imports (`js-yaml` inside `build-disavow.ts`).
- **D4 — no other reader is in scope.** Grep over `.claude/` shows only `build-disavow.ts` parses the `## Detection list` fence. The Python verifiers (`verify-toxicity-and-spam-signals-kits.py`, `verify-disavow-tail-build-fixtures.py`, `verify-canonical-pull-fixture.py`, `kit-smoke-check.py`) read kit frontmatter and sections but never the fence, and `Path.read_text` applies universal newlines. `loadTierParameters` shares the `\n`-anchored frontmatter regex but is outside the criterion scope: the CRLF proof converts only `kit/spam-signals/*.md` per the brief's "spam-signal kit files".
- **D5 — refusal surface unchanged.** `RebuildRefusal` already propagates through `main()`'s catch to `HALT: kit_resolution_miss - <detail>` with exit 2; tests assert on that line.

## Interfaces

- `markdown-it` v15.0.2 (direct dependency, already imported by `write-satellite-content` and `dev-render-satellite`): `new MarkdownIt()`, `md.parse(text, {})` → `Token[]` with `type` (`heading_open`, `inline`, `fence`), `tag` (`h1`…`h6`), `info` (fence info string), `content`.
- `RebuildRefusal(code, detail)` from `./lib/pull-rebuild.ts`.
- `parseFlags(argv, allowed)` from `./lib/prior-disavow.ts`.
- `writeRun(links, opts)` / `runBuilder(manifestPath, extra)` in the test file: `runBuilder` already forwards extra args.

## File/criterion checklist

One wave, one unit — serial-solo (implement A runs the plan itself, no workers).

| Unit | Owned paths | Prereqs |
|---|---|---|
| U1 | `.claude/skills/test-audit-backlink-portfolio/scripts/build-disavow.ts` | none |

Tests for all three criteria are already written in
`.claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts` and committed
before product code (test-only commit).

Docs affected: only the CLI header comment inside `build-disavow.ts` gains `--spam-signals-path`. No SKILL.md, subroutine doc, or human doc names the flag or the list parser (verified by grep over `.claude/` and `docs/`).

## Verification

| Criterion | Observation proving it | Command | Size | Rerun trigger |
|---|---|---|---|---|
| 1 (four checks pass on CRLF; LF=CRLF output) | Two cases in the same file. (a) `CRLF spam-signal kits produce byte-identical classification and disavow output to LF`: real builder run twice on one synthesized run folder — default LF kit, then `--spam-signals-path` pointing at a CRLF-converted copy — comparing the six written outputs (`disavow.txt`, `disavow-tld-aggressive.txt`, `disavow-cumulative.txt`, `raw/toxic-links.csv`, `raw/toxic-links-summary.json`, `manifest.json`) byte-for-byte; non-vacuous via a `spam-signal:` reason row and a rendered `domain:spam-vendor.test` line. (b) `the four backlink checks pass on an isolated copy whose spam-signal kits are CRLF`: spawns `test:backlink-toxicity-spam-kits`, `test:backlink-disavow-build`, `test:backlink-disavow-tail-build`, `test:backlink-audit-spine` verbatim inside the CRLF copy; the LF tree stays green because the outer run itself is the suite plus the two Python verifiers run unmodified in `framework:verify:cheap`. Product failure caught: a parser that drops or misreads the list under CRLF changes tiering and disavow output. | `akrogon run-check --name disavow-build -- bun test --isolate ./.claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts` | seconds | Any change to `build-disavow.ts`, `kit/spam-signals/`, the test file, or any of the four check commands |
| 2 (missing/empty list refuses `KIT_RESOLUTION_MISS` naming the file) | `a kit file whose Detection list has no text fence, or an empty one, refuses with kit_resolution_miss`: real builder over four hand-written mutant kit files (no section, heading with prose but no fence, empty `text` fence, whitespace-only fence) each asserting exit 2 and stderr containing `kit_resolution_miss` and the file basename. Failure caught: silent empty list reading as zero phrases. | same test file/command | seconds | Same triggers |
| 3 (stray `text` fence never read as the list) | `a text fence outside the Detection list section is never read as the list`: kit file with a `text` fence holding `stray fence signal` in `## Examples` placed before and after `## Detection list`; a `stray fence signal` anchor must not classify as a signal hit while the real list phrase `quux anchor phrase` does (`spam-signal:spam-signal-test-family` in the CSV, only `domain:list-host.test` in `disavow.txt`). Failure caught: an unscoped or wrongly-bound fence scan adopting another section's list. | same test file/command | seconds | Same triggers |

No model or outside stage, no recordings, no restart boundaries needed.

## Condition checks (decisions traced against criterion conditions)

| Decision | Condition it could break | Case / traced reason | Shown red |
|---|---|---|---|
| D1 scoping (first `text` fence after `## Detection list`, before next peer/higher heading) | C3: a fence in another section adopted as the list | Temporary violation edit — `parseFlags` gained `--spam-signals-path`, `loadSpamSignals(dir)` parameterized, and the detection regex replaced with an unscoped `` /```text\n([\s\S]*?)```/ `` — ran `bun test -t "text fence outside"`: `before` case rendered `domain:stray-host.test` instead of `domain:list-host.test`. Edit reverted after capture. | `before: expected ["domain:list-host.test"], got ["domain:stray-host.test"]` |
| D1 CRLF-insensitive parsing | C1: identical output under CRLF | Cannot hold with the old regex: the base code fails exactly this condition — the CRLF-copy check run at base reports `builder output differs from committed raw/toxic-links.csv` (the reported bug, #420). | `test:backlink-toxicity-spam-kits` exit 1 inside the CRLF copy |
| D1 refusal on missing/empty | C2: refuse naming the file | Base fails: stderr carries `HALT: usage - unexpected argument: --spam-signals-path` (flag absent) rather than `kit_resolution_miss` naming the file — the loader reads an absent list as zero phrases today. | refusal case assertions on stderr content fail |
| D3 copy+sentinel mechanism | C1-b could recurse or poison the worktree | Recursion is impossible by construction: the only code path that builds a copy is behind `test.skipIf(SPAM_CRLF_COPY === "1")`, and the sentinel is set for every inner spawn. Worktree mutation impossible: all writes land under `mkdtemp`. Verified live — the copy run completed all four commands at base (first failure surfaced, no recursion, worktree `git status` clean). | — (mechanism, observed at base run) |
| D2 flag plumbing | C1–C3 tests could point at the wrong kit | `runBuilder` forwards `extra` args; the loader joins `dir` for both `readdirSync` and `readFileSync` (a join against `SPAM_SIGNALS_DIR` inside the file loop was caught during the temporary edit as an ENOENT — the real implementation must use `dir` in both places). | — (caught and recorded; folded into U1's diff) |

## Planned-test red record

`akrogon run-check --name 'plan-red disavow-build tests'` — `check plan-red disavow-build tests: 1` (log under leaf `implementation/`): 19 pass, 4 fail.

- CRLF parity: `Expected "0: ", received "2: HALT: usage - unexpected argument: --spam-signals-path"`.
- CRLF-copy four checks: `test:backlink-toxicity-spam-kits` exit 1, tail `builder output differs from committed raw/toxic-links.csv` — the criterion-1 condition failing on the shipped regex.
- Refusal cases: exit 2 as expected but stderr `HALT: usage - unexpected argument: --spam-signals-path` — `kit_resolution_miss`/`test-family.md` assertions fail.
- Stray-fence scoping: same unknown-flag halt (the scoping condition itself is shown red by the temporary-edit run above).

## Operator blockers

None. The design names no credentials; `env_names` is empty.
