# Intake: framework-small-fixes

## Scope

Independent small framework defects: motion-coverage frontmatter parse, mockup coverage of split label/body items, bare workspace argument, factory-update stream assertions and old-updater crossover, headed blepsis focus.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#889
- GitHub: Tamdoma/tamdoma-framework#912
- GitHub: Tamdoma/tamdoma-framework#927
- GitHub: Tamdoma/tamdoma-framework#933
- GitHub: Tamdoma/tamdoma-framework#934
- GitHub: Tamdoma/tamdoma-framework#940
- Operator: door message 2026-11-28 (switch-on, /chart-issues args)

## Source: Tamdoma/tamdoma-framework#889

# motion-coverage parses a `<script>` inside Astro frontmatter as a script element and fails

Source: Tamdoma/tamdoma-framework#889
URL: https://github.com/Tamdoma/tamdoma-framework/issues/889

Origin repo: MDConsultingNY/soris-pain-vascular-institute

Unverified intake.

## Observation

The motion-coverage markup scan for `<script>`, `<style>` and style attributes ran over the whole `.astro` file. A `<script>` text inside a frontmatter comment or string constant (the converted layout's analytics constants) was cut out as a script element up to the next real `</script>`, and failed to parse as JS. Frontmatter that returns at top level, which Astro allows (the kit routes return a 404 Response), also failed to parse.

## Location

- `.claude/skills/_shared/libraries/motion-vocabulary/index.js:94-96`
- Release c0a508e25 (file unchanged since 9a2b5324).

## Reproduction

Check an `.astro` file whose frontmatter contains the string `<script>`: the check reports broken JS.

Seen on one consumer site.

## Expected behavior

Frontmatter is one JS record (top-level return allowed), and the markup scan covers only the template.

## Urgency

It fails a gate on correct files. The local fix scans markup after the frontmatter only.

## Suspected cause

Suspected: the markup regex scan does not exclude the frontmatter block.
- Agent's view.
- Files read: `motion-vocabulary/index.js`.
- Related reports: none found (#737 and #126 are other motion-check defects).

## Source: Tamdoma/tamdoma-framework#912

# mockup-content-coverage reports writer "Label: body" list items as MISSING when a mockup renders the label and body as separate elements

Source: Tamdoma/tamdoma-framework#912
URL: https://github.com/Tamdoma/tamdoma-framework/issues/912

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

On a local-business-website run, the `mockups-content-verify` gate (`test-verify`, route `mockup-content`, subroutine `verify/mockup-content-coverage`) failed all 3 homepage variants with `COVERAGE fail matched=81 missing=21 invented=25`. The 21 missing sentences are the same 7 writer list items in each variant: 3 service-category items and 4 office phone items in `core-pages/homepage.md`, each written as `Label: body`.

The words of every missing item are on each mockup page. The variants render the label as a heading (or bold element) and the body as separate text, without the colon. The gate's own log says the verifier accepts split label/body pairs only in the render census, not in the mockup check, so these count as MISSING here.

The operator sanctioned the 3 variant scopes in `sanctions.yaml` for rule `verify/mockup-content-coverage` to proceed.

## Location

`local-business-website` phase `mockups-content-verify`:
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/matcher.ts` (lines 14-24: `pairMatches` only runs when `sentence.pair` is set)
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/types.ts` (line 23: optional `pair`)
- `.claude/skills/test-verify/subroutines/verify/mockup-content-coverage.md`

## Reproduction

1. A writer page with list items written as `- Label: body text`.
2. A mockup variant that renders each item as a heading `Label` plus a paragraph `body text`.
3. Run the `mockups-content-verify` gate. Each item is reported MISSING although both parts are on the page.

Frequency: every variant that splits label and body, which design variants commonly do.

## Expected behavior

Not provided by the reporter. The render census accepts the same split, so the mockup check is expected to treat it the same way.

## Urgency

Blocks the phase on a false failure. Known workaround: an operator sanction per variant scope, or `mockup-skip` markers on the writer items, or forcing the colon-joined text into the design.

## Suspected cause

Supported hypothesis (agent): `matcher.ts` matches a writer sentence as one normalized substring, and only falls back to `pairMatches` (label and body found separately) when `sentence.pair` is set. The gate log states `sentence.pair` is populated only for the render census, so mockup sentences never get the split-pair fallback.
Whose view: agent, from the gate log and `matcher.ts`.
Files read: `matcher.ts` lines 14-24, `types.ts` line 23, the gate log of the failing run (installed copies in a consumer checkout of this framework).
Not inspected: the code that populates `sentence.pair` for the render census, and whether the mockup sentence extractor could reuse it.
Related reports: Tamdoma/tamdoma-framework#771 (closed; render-paragraph-coverage false missing paragraphs from split elements, the render-side counterpart). Searched Tamdoma/tamdoma-framework, all states: "mockup coverage label body" (limit 10), "matcher.ts pair" (limit 10).

## Source: Tamdoma/tamdoma-framework#927

# admin-activate-workspace run as a fork with "website" reported "no target": the argument appears only inline in Process step 1, so a bare package name reads as prose

Source: Tamdoma/tamdoma-framework#927
URL: https://github.com/Tamdoma/tamdoma-framework/issues/927

Origin repo: MDConsultingNY/sanara-medicine

Unverified intake.

## Observation

On release `c0a508e`, after `technical-seo-audit` completed in the `seo` workspace, the orchestrator called `Skill(admin-activate-workspace, "website")` to move to the website workspace for `technical-seo-fix`. The forked run activated nothing and reported:

> I activated nothing because the skill call came with no target. The skill blocks until it gets a blueprint or workspace name, and it is not allowed to guess one.

It then listed `website` among the available packages and suggested passing a target such as `website/local-business-...`.

The fork's transcript shows the argument was delivered. The only place it appears is the substituted Process step: "1. Validate `website` and resolve the target through ...". No separate argument line appears in the prompt.

A second call, `Skill(admin-activate-workspace, "website/technical-seo-fix")`, activated the workspace.

## Location

`.claude/skills/admin-activate-workspace/SKILL.md` (`context: fork`, `argument-kind: positional`, `$ARGUMENTS` used once at line 74). The Input section lists "Workspace/package name directly" as valid input.

## Reproduction

1. With another workspace active, call `Skill(admin-activate-workspace, "website")`.
2. Read the fork's result.

Seen once. The package-qualified blueprint form worked right after it.

## Expected behavior

A bare workspace name, which the Input section lists as valid, activates that workspace.

## Urgency

The walk to the next blueprint stalls until the operator or orchestrator retries with a different argument form. Workaround: pass `<package>/<blueprint>`.

## Suspected cause

`$ARGUMENTS` is substituted only inside a sentence in Process step 1. Because the body references `$ARGUMENTS`, the argument is not shown anywhere else. A short bare value like `website` then reads as part of the instruction text, and the agent concluded no target was given. A value with a slash looks like a reference and was picked up.

Whose view: agent.
Files read: `.claude/skills/admin-activate-workspace/SKILL.md` (installed framework copy in the consumer project, release `c0a508e`), the fork transcript `subagents/agent-a75851b88866b2642.jsonl`.
Not inspected: other positional fork skills that use `$ARGUMENTS` only inline.
Related reports: Tamdoma/tamdoma-framework#11 (closed, injected context breaking user-invocable positional skills, a different mechanism). Searched Tamdoma/tamdoma-framework, all states: "admin-activate-workspace" (limit 5), "activate-workspace no target" (limit 6), "ARGUMENTS substitution" (limit 6), "positional argument fork" (limit 6), and own reports from the last two days.

## Source: Tamdoma/tamdoma-framework#933

# factory-update tests asserting on concatenated stdout+stderr cannot catch duplicated failure writes

Source: Tamdoma/tamdoma-framework#933
URL: https://github.com/Tamdoma/tamdoma-framework/issues/933

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-11-26-concatenated-streams-mask-doubled-writes.md

Unverified intake.

## Observation

Factory-update test fixtures capture the child updater's stdout and stderr separately (harness `spawnUpdater` returns both) but several assertion sites combine them as `output = result.stdout + result.stderr` and assert on the combined string. In `genesis.fixtures.ts` an assertion intended to prove the genesis-failure output names a second commit SHA (the walk tip besides the genesis itself) passed only because `failBoth` in the updater wrote each failure line twice, once per stream, so the genesis SHA appeared twice in the concatenation and survived the strip-one-copy test. When consumer-path-take moved failures to a single stderr write, that assertion's premise collapsed: the actual first failing read (`git ls-tree` on an unreachable genesis) prints `fatal: not a tree object`, which names no SHA at all, so under the correct behavior the output never carried a second SHA.

## Location

`.claude/skills/admin-factory-update/test/genesis.fixtures.ts` (the dropped "output names no commit" check) and any sibling fixture asserting on `stdout + stderr`, in the consumer-path-take leaf `c9e48edaa0` test diff.

## Reproduction

Not a runtime failure. Pattern: concatenate the two captured streams, assert substring presence; a line duplicated across both streams is indistinguishable from two different lines.

## Expected behavior

Assertions about failure text read the single stream the contract assigns (stderr for non-zero exits). Concatenated-stream assertions are never used for output that has a stream contract.

## Urgency

Test-integrity only: the affected assertion was dropped in the leaf with its reason recorded. No product impact. Workaround: none needed once tests read the contracted stream.

## Suspected cause

Agent view, from check-issue slot A review of the consumer-path-take leaf. Tests grew while the updater wrote failure text to both streams; concatenating the captures was a convenience that made the duplication invisible, so presence assertions passed regardless of which stream — or how many times — carried the text. Contributing: `git ls-tree` failure messages name no SHA, which made the assertion vacuous even before the stream fix.

Files read: `.claude/skills/admin-factory-update/test/genesis.fixtures.ts` (base 5c6a01bc14 and leaf c9e48edaa0 versions), `test/fixture-harness.ts` (`spawnUpdater`, `runRunner` capture shape), `scripts/run-factory-update.ts` (`failBoth`, refusal printing), `readShippedTuples` walk-failure lines 627-676; `git ls-tree` behavior verified directly on an absent SHA.

Not inspected: every sibling fixture for remaining concatenation sites; several still concat, e.g. for exit-text reads that are correct under the new contract only because the update direction moved text to stderr.

Related reports: Tamdoma/tamdoma-framework#932 (open) — the source of the consumer-path-take leaf; its observation includes the refusal line printing twice, the doubled-write defect this stream contract removes. Searched Tamdoma/tamdoma-framework, all states: author @me since 2026-11-24 (limit 10), "stdout stderr fixture" (limit 5); hits #619 and #275 are unrelated.

## Source: Tamdoma/tamdoma-framework#934

# Headed blepsis windows for satellite Maps reads open on the operator's active Omarchy/Hyprland workspace and take focus while they work

Source: Tamdoma/tamdoma-framework#934
URL: https://github.com/Tamdoma/tamdoma-framework/issues/934

Origin repo: MDConsultingNY/layna-young

Unverified intake.

## Observation

While a satellite network runs `network-research`, Chrome windows opened by blepsis keep appearing on the operator's screen and take focus from whatever they are working on. This continues as long as the step runs. The operator's words: "as long as it's running, the windows keep being opened, and those are presented on my screen instead of whatever I was working on."

## Location

- Project: MDConsultingNY/layna-young, blueprint `satellite-network-v2`, phase `network-research` (network `layna-young-aurora-co-2026-11`).
- Skill step: `.claude/skills/arch-discover-providers/subroutines/discovery/search-providers.md` step 5, which launches `blepsis launch --headed` for the Google Maps reads.
- Desktop: Omarchy (Hyprland, Wayland), Linux.

## Reproduction

1. Run `network-research` (`arch-discover-providers`, route `default`) for a network with at least one `review_or_comparison` site.
2. Keep working in another app on the active workspace.
3. The headed blepsis Chrome window opens on the active workspace and takes focus.

Frequency: every run that reaches the Maps reads.

## Expected behavior

The operator asks whether headed blepsis windows could open on a different Omarchy workspace, for example one not in use at that moment or a dedicated special workspace, without switching focus to it. That way, research runs without interrupting the operator's work.

## Urgency

The operator says it "is getting in the way of everything I'm doing" for the whole step. The only known workaround is to stop working until the step finishes.

## Suspected cause

Agent view. `search-providers.md` step 5 requires `blepsis launch --headed`. In blepsis (`/home/rudi/src/blepsis/scripts/cdp-core.mjs` around line 792), a headed launch drops `--headless=new` and spawns Chrome with `--new-window` and no workspace or focus control. Hyprland then maps the new window on the active workspace and focuses it by default. The installed blepsis is a local checkout of Tamdoma/blepsis, not this repo's source. Neither the framework connector (`connectors/browser-automation`) nor blepsis appears to have an option for target workspace or silent placement, for example a Hyprland window rule on the blepsis profile's window class or `hyprctl dispatch exec [workspace N silent]`.

Not inspected: whether Google Maps reads would work headless, which would remove the window entirely, and the connector's launch wrapper.

Related reports: #689 (closed, same Maps-read launch step, but about `browser_already_running` and not window placement). Searched Tamdoma/tamdoma-framework, all states, for "headed blepsis", "blepsis focus" and "browser window focus", limit 8 each, plus the filing account's reports since 2026-11-24.

## Source: Tamdoma/tamdoma-framework#940

# framework:update on the pre-54e4b44 updater exits 1 with an empty "Failed to list incoming files:" message and cannot install the release that fixes it

Source: Tamdoma/tamdoma-framework#940
URL: https://github.com/Tamdoma/tamdoma-framework/issues/940

Origin repo: Tamdoma/tamdoma-website

Unverified intake.

## Observation

`bun run framework:update --check` printed `Failed to list incoming files: ` twice, with nothing after the colon, and exited 1. Running `git ls-tree -r -z --name-only tamdomasource/release` by hand worked (exit 0, 22673 entries, 2,473,569 bytes of output).

The release (`54e4b44907f2067df510fb42093c6621029eb2ec`) already has the fix (`GIT_MAX_BUFFER = 64 MiB`), but the installed updater fails before it can install it. Any install still on the old updater is stuck at this point with no message saying why.

## Location

`.claude/skills/admin-factory-update/scripts/run-factory-update.ts`, `gitTry` at line 40 of the old installed copy. Called from `checkCollisions`, line 224: `gitTry(["ls-tree", "-r", "-z", "--name-only", incoming])`.

## Reproduction

1. On a consumer install whose updater does not have `GIT_MAX_BUFFER`, with an untracked or ignored file under an owned path (this repo had untracked `website/public/logos/`, among others).
2. Run `bun run framework:update --check`, using the default ref `tamdomasource/release`.
3. It exits 1 with `Failed to list incoming files: ` and an empty reason. This happened every run.

Workaround that worked: extract the release's `.claude/skills/admin-factory-update/scripts/` folder into a scratch folder with `git show tamdomasource/release:<path>`, then run that folder's `run-factory-update.ts` from the repo root. `--check` and the real run both exited 0, with "Updated to 54e4b44... (21592 files)".

## Expected behavior

An installed updater can always install the release, including one that fixes the updater itself. A git failure says what failed.

## Urgency

Blocks updates for every install still on the old updater. The only fix is the manual workaround above. The current SKILL.md Transition section does not describe it.

## Suspected cause

Main cause: the old `gitTry` calls `execFileSync` with no `maxBuffer`, so Node's 1 MiB default applies. The release tree listing is about 2.4 MB, so the call throws ENOBUFS. git itself wrote nothing to stderr, so `failure.stderr` is empty and the message ends in nothing.

Contributing conditions:
1. The updater that runs is the installed copy, never the incoming ref's copy, so any updater bug blocks its own fix.
2. `gitTry` keeps only stdout, stderr and status and drops `error.code` (`ENOBUFS`). This is still true in the release copy (`gitTry`, lines 72-88), so a future failure that sets no stderr will also show an empty message.

Whose view: agent and reporter.

Files read:
- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts`: the old copy at lines 40-55 and 203-227, and the 54e4b44 copy at lines 24, 72-88 and 740.
- `.claude/skills/admin-factory-update/SKILL.md`, the Transition section.

Both are consumer copies installed from tamdoma-framework, not the destination source.

Not inspected: whether the release build or CI runs the updater against a tree larger than 1 MiB. ENOBUFS was inferred from the output size and the missing `maxBuffer`. The error object was not captured.

Related reports: Tamdoma/tamdoma-framework#932 (closed) is the same command but a different mechanism (a local file at a newly shipped path). Searches on Tamdoma/tamdoma-framework, state all: `--author @me created:>=2026-11-26` (limit 30), `factory update buffer`, `maxBuffer` and `framework:update ENOBUFS` (limit 10 each). None found that cover this failure.

## Source: operator door message 2026-11-28 (switch-on)

I just pulled a bunch of issues, seventy-two. You need to categorize them, consolidate them. Do it with the help of two helper consultant slots.Slot B will be Claude Fable 5.2 medium effort. Slot C will be AGY, Neon High Effort. Full Autopilot Mode. Lifecycle route. Think about all the issues from the systems perspective and consult with consultants. Come up with the easiest, most elegant solutions that will solve most of the problems. Always lean towards reducing complexity and reducing the lines of code instead of adding on top of them. Simplicity, clarity, and elegance. After you're done with a single chart, run akrogon next and nudge the w-framework watcher agent.

## Agent findings

Split of the 2026-11-28 pull (56 new reports, #883-#940) by A at the signposts; see issues/chart/local-landing-services/forks/signposts.md. 16 pulled reports already owned by earlier charts were skipped (#650 #677 #682 #723 #787 #789 #791 #795 #809 #810 #811 #848 #852 #855 #856 #858).
