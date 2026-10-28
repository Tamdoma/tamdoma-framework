# Intake: local-verify-parsers

## Scope

Local verify red and hand-rolled text parsers: checks that only pass inside akrogon worktrees (no base, CRLF tree, space in path) and line/punctuation parsers that misread structure (spam kit list, sentence splitter, manifest status). Destination: framework repo, one standalone issue.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#419
- GitHub: Tamdoma/tamdoma-framework#420
- GitHub: Tamdoma/tamdoma-framework#425
- GitHub: Tamdoma/tamdoma-framework#428
- GitHub: Tamdoma/tamdoma-framework#438
- Operator: chart-framework door pane wA:pMT, 2026-10-27T19:03Z (autopilot switch-on, handed list = the 29 freshly pulled framework seeds)

## Source: Tamdoma/tamdoma-framework#419

# framework:verify:cheap always fails in the root checkout: test:schema-version-bumps exits with UsageError (no --base, no AKROGON_BASE)

Source: Tamdoma/tamdoma-framework#419
URL: https://github.com/Tamdoma/tamdoma-framework/issues/419

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

Running `bun run framework:verify:cheap` from the root checkout of `main` (clean tree) fails in the `test:schema-version-bumps` step. `schema-producer-gate.ts` throws its `UsageError` because it gets no argument and `AKROGON_BASE` is unset. The same failure shows up on every run before and after unrelated changes.

## Location

- `package.json` script `test:schema-version-bumps`: `bun .claude/skills/admin-factory-update/scripts/schema-producer-gate.ts` (no arguments)
- `.claude/skills/admin-factory-update/scripts/schema-producer-gate.ts:164-175` (`resolveBase`)
- Part of `framework:verify:cheap` and so of `framework:verify`

## Reproduction

1. In the root checkout (not an akrogon worktree), with `AKROGON_BASE` unset, run `bun run test:schema-version-bumps` or `bun run framework:verify:cheap`.
2. The gate exits with a UsageError. It happens every time.

## Expected behavior

Not provided. The reporter expects `framework:verify:cheap` to pass on a clean root checkout.

## Urgency

`framework:verify:cheap` can never go green in the root checkout, so real regressions there are mixed in with this standing failure. Workaround: run inside an akrogon worktree, or run the gate directly with `--base <ref>`.

## Suspected cause

`resolveBase` accepts only `--base <ref>` or a non-empty `AKROGON_BASE` and otherwise throws. The `package.json` script passes neither. akrogon exports `AKROGON_BASE` only for worktrees: akrogon `src/config.ts:455` sets it only when `top !== repo.root`, and `src/run-check.ts:217` also sets it. So the root checkout never gets a base.
View: agent.
Files read: `package.json`, `schema-producer-gate.ts`, akrogon `src/config.ts` and `src/run-check.ts` (local akrogon checkout, not this repo's source).
Not inspected: whether the gate is intended to run in the root checkout at all. A design note saying it is worktree-only would disprove this as a bug.
Related reports: none found. Searched Tamdoma/tamdoma-framework, state all: `--author @me created:>=2026-10-25` (limit 60) and "schema-producer-gate" and "AKROGON_BASE verify cheap" (limit 10).

## Source: Tamdoma/tamdoma-framework#420

# Four backlink checks in framework:verify:cheap fail locally: spam-signal detection lists parse empty on CRLF working-tree kit files (suspected)

Source: Tamdoma/tamdoma-framework#420
URL: https://github.com/Tamdoma/tamdoma-framework/issues/420

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

These four `framework:verify:cheap` steps fail on a clean `main` checkout on one machine:
- `test:backlink-toxicity-spam-kits`
- `test:backlink-disavow-build`
- `test:backlink-disavow-tail-build`
- `test:backlink-audit-spine`

For the toxicity check, the builder rebuilt from the canonical-pull fixture gives Tier 0: 54 and Tier 3: 2. The fixture `kit/fixtures/canonical-pull/raw/toxic-links.csv` expects Tier 0: 31 and Tier 3: 25. All generic-anchor, telegram-pattern and vendor-token hits are missing. For example, the anchor "online casino bonus" no longer matches "casino bonus". The other three fail with empty disavow output and missing spam-vendor entries.

That working tree has 1,765 files with CRLF line endings, while the index has LF for them. `.gitattributes` is `* text=auto eol=lf`, and `git status` still reports the tree as clean. 334 of those files are in the backlink kit, including `kit/spam-signals/generic-anchors.md`, which `file` reports as "ASCII text, with CRLF line terminators".

## Location

- `.claude/skills/test-audit-backlink-portfolio/scripts/build-disavow.ts:103-123` (`loadSpamSignals`), `:44` (`SPAM_SIGNALS_DIR`), `:241-282` (`classifyRow`)
- `.claude/skills/test-audit-backlink-portfolio/kit/spam-signals/*.md`
- The `package.json` scripts named above

## Reproduction

On a checkout whose working-tree kit markdown has CRLF endings, run `bun run test:backlink-toxicity-spam-kits` (or the other three). It fails on every run. Not tested: a checkout with LF endings.

## Expected behavior

Not provided. The reporter expects the four checks to pass on a clean `main`.

## Urgency

`framework:verify:cheap` stays red locally, and builds on an affected tree classify spam rows as clean residual Tier 0 instead of Tier 3, so disavow output is silently empty. Untested local workaround: renormalize the working tree to LF, for example by re-checking out the affected paths.

## Suspected cause

`loadSpamSignals` pulls each list with ``/## Detection list\s*\n\s*```text\n([\s\S]*?)```/m`` and falls back to `""`. On a CRLF file, the `\n` right after ```` ```text ```` meets `\r` first, so the match fails and the list is empty with no error. `classifyRow` then gives no Tier 3 spam-signal hits.

Contributing condition: the working tree holds CRLF files that git does not flag. What wrote CRLF is unknown. The files' mtimes run from May to August 2026. They cluster in the backlink kit (334), `_shared/libraries` (275), `dev-build-astro/scripts` (185) and `dev-build-astro/test` (112).

View: agent.
Files read: `build-disavow.ts`, `package.json`, `kit/spam-signals/generic-anchors.md`, `.gitattributes`. The toxicity failure was reproduced from a copy of the fixture. The other three failures match the same pattern of symptoms but were not traced one by one.
Not inspected: whether CI or a fresh LF clone passes. A failing LF clone would disprove this.
Related reports: Tamdoma/tamdoma-framework#228 (closed). That report says the spam kit misses real SEO-sales anchors, so disavow output is empty. Its cause is kit coverage, not parsing. Searched Tamdoma/tamdoma-framework, state all: `--author @me created:>=2026-10-25` (limit 60) and "spam-signals CRLF", "build-disavow" and "line endings" (limit 10).

## Source: Tamdoma/tamdoma-framework#425

# verify-aliases staged-run tests fail when the checkout path contains a space: "Module not found /home/…/See"

Source: Tamdoma/tamdoma-framework#425
URL: https://github.com/Tamdoma/tamdoma-framework/issues/425

Origin repo: MDConsultingNY/see-beyond-beauty

Unverified intake.

## Observation

After updating to release 8e87f3ad9, `bun run hooks:verify` fails 3 tests in `.claude/hooks/tests/verify-aliases.test.ts` on a checkout at `/home/rudi/Work/Erica/See Beyond Beauty` (Linux, bun 1.4.3):

- a red cheap stage stops the staged verify run before core starts
- a green cheap stage plus one red core lane runs every core lane and exits non-zero
- a green staged verify run prints a wall time and exit code line per stage

Each fixture `bun run verify` prints:

```
$ bun /home/rudi/Work/Erica/See Beyond Beauty/.claude/hooks/scripts/run-verify-stages.ts -- bun run cheap -- bun run core
error: Module not found "/home/rudi/Work/Erica/See"
```

A clean worktree of the release at the same machine fails the same 3 tests. The real `framework:verify` script uses a relative path and is not affected.

## Location

`.claude/hooks/tests/verify-aliases.test.ts:564`, `:587`, `:609`: fixture `package.json` scripts are built as `` `bun ${stageRunner} -- …` `` with `stageRunner` an absolute path from `path.join(sourceRoot, …)` (line 11), unquoted.

## Reproduction

Check out the framework under a directory whose path has a space and run `bun test ./.claude/hooks/tests/verify-aliases.test.ts`. Fails every time.

## Expected behavior

The tests pass regardless of spaces in the checkout path.

## Urgency

`hooks:verify` is red on any consumer checkout with a space in its path, which hides real failures. Test-only, no workaround other than moving the checkout.

## Suspected cause

The interpolated absolute `stageRunner` path is not shell-quoted in the fixture script strings, so the package-script shell splits it at the space.
Whose view: agent.
Files read: `.claude/hooks/tests/verify-aliases.test.ts` (lines 1-30, 560-630).
Not inspected: other tests that interpolate absolute paths into package scripts.
Related reports: none found. Searched Tamdoma/tamdoma-framework, all states, "verify-aliases space path" and "run-verify-stages", limit 5-8.

## Source: Tamdoma/tamdoma-framework#428

# content-verify flags list markers, decimals and domain names ("1.", "4.", "skinspirit.") as cross-site repeated sentences after the copy floor widened to every page kind

Source: Tamdoma/tamdoma-framework#428
URL: https://github.com/Tamdoma/tamdoma-framework/issues/428

Origin repo: MDConsultingNY/sun-aesthetic-clinic

Unverified intake.

## Observation

Network sun-aesthetic-2026-q4 (10 sites), release 8e87f3ad. content-verify (write-satellite-content verify route) wrote a gate-repairs envelope with 118 repairs: 2 chrome and 116 paragraph repairs. The previous content-verify on 2026-10-22, on release 063376a0 with no body changes since (the 2026-10-27 content-review made no copy edits), wrote 0 repairs.

Most `cross_site_sentence_repeat` items quote fragments that are not sentences. Counts across the envelope (`_variant-review/repairs.json`):

- `"3." also on site-10` 39, `"2." also on site-10` 39, `"4." also on site-10` 38, `"1." also on site-10, site-5, site-6, site-7` 31
- `"naturalrejuvenationmedspa." also on site-6` 9, `"skinspirit." also on site-5, site-6` 8, `"com)." also on site-5, site-7` 6
- `"9 rating across 71 reviews." also on site-6, site-7` 5, `"** Google shows a 4." also on site-6, site-7` 4

Source text that produces them:
- `site-10/04-content/bodies/can-botox-treat-jaw-clenching-or-tmj.body.md:17`: `1. Write down your symptoms, including when they occur.`
- `site-5/04-content/bodies/serenity-rejuvenation-center-bellevue-medical-spa.body.md:21`: `... (www.naturalrejuvenationmedspa.com) and ahead of SkinSpirit Bellevue at 8 (www.skinspirit.com).`
- `site-5/04-content/bodies/ultherapy-or-thermage-for-sagging-skin.body.md:66`: `Source: www.skinspirit.com, 2026-10-19`

About 56 of the 116 paragraph units carry only such fragments. The remaining items look like real repeats (for example "Write the answers down." on 5 sites, and the session-judged `cross_site_copy_review` findings).

## Location

`.claude/skills/write-satellite-content/scripts/verify-network.ts:1147` (`rawPageSentences`), used by `pageSentences` (:1162) and the copy collector (:1273). The copy repair limit is at :1490 (`checkCopyRepairLimit`).

## Reproduction

1. Have satellite bodies with numbered lists, decimal ratings ("4.9 rating") or bare domain names (`www.example.com`) that are not markdown links or `http(s)://` URLs, on two or more sites.
2. Run the content-verify phase.
3. The envelope holds `cross_site_sentence_repeat` items quoting `"1."`, `"4."`, `"example."`, `"com)."`.

Seen on every run on this network.

## Expected behavior

List markers, decimal points and domain names are not split into sentences. They do not count as cross-site repeated sentences.

## Urgency

Blocks the network at content-verify. Sending the envelope dispatches about 56 repairs that writers cannot satisfy, because a numbered list keeps its "1." and a rating keeps its decimal. The rerun then flags the same pages again. `checkCopyRepairLimit` allows one copy repair per page, so the gate would halt `COPY_REPAIR_LIMIT`. Two real chrome repairs (site-1 and site-8 nav_routes, see #427) ride in the same envelope and cannot go out alone. Workaround: none inside the workflow without a local edit to a framework-owned file.

## Suspected cause

Agent view. In release 8e87f3ad, `rawPageSentences` changed its split from `.split(/[.!?…]+/)` to `.split(/(?<=[.!?…])/)`, splitting after every `.`. It strips markdown links and `http(s)://` URLs first, but not bare domains, list markers or decimals. In the same release the floor widened from about pages only (`aboutSentences`) to every page kind ("the floor collects every page kind now"). So ranked-list, comparison and FAQ pages that share provider data (domain names, "4.9 rating across 71 reviews", `Source: www.<provider>.com` lines) now produce matching short fragments across sites. `normalizeSentence` keeps `"1"` and `"skinspirit"` as non-empty norms, and no minimum length or word count filters them. Contributing: before this release only about pages were compared, so these page kinds never reached the splitter.

Files read: verify-network.ts at release 8e87f3ad, plus the diff against 063376a0 (`git diff 7823eb373 7a93bedf9`), the envelope `_variant-review/repairs.json` and the cited body files. These are framework-installed copies in the consumer repo, not the framework source.

Not inspected: the framework's own tests for `pageSentences`. A test that already covers list markers and domains would mean the installed copy differs from source.

Related reports: #427 (open, a different defect: nav_routes missing on redesigned sites, whose chrome repairs share this envelope). #79 (closed, cross-site chrome convergence with no gate, a different defect). Searched Tamdoma/tamdoma-framework, all states: "cross_site_sentence_repeat" (limit 10, only unrelated #317), "sentence splitter" (limit 10, only unrelated #49), and the filing account's reports since 2026-10-25 (limit 20, none cover this).

## Source: Tamdoma/tamdoma-framework#438

# batch-lane sync leaves template composition units pending: a nested members: list of "- unit_id:" items takes over the parent unit before its status: line

Source: Tamdoma/tamdoma-framework#438
URL: https://github.com/Tamdoma/tamdoma-framework/issues/438

Origin repo: CastrumS/klobuk-website

Unverified intake.

## Observation

Blueprint `national-brand-website`, phase `composition-maps`. After both `design-compose-batch` batches returned DONE, `bun .claude/skills/_shared/scripts/batch-lane.ts sync .spec/workspaces/website/deliverables/design/compositions/klobuk/manifest.yaml` printed `4 complete` and `4 pending`. The 4 custom units became `complete`. The 4 template units (`feature`, `hub`, `species`, `guide`) stayed `pending`.

`unit-outcomes.json` records all 8 units as `disposition: complete` for the round-1 attempts, and `advance-phase.ts --from composition-maps --manifest <m>` closed the phase. So the manifest status lines disagree with the outcome store.

## Location

`.claude/skills/_shared/scripts/batch-lane.ts` `sync` (line parser around lines 633-655), and the composition manifest written by `design-create-compositions` `prep/page-planner`. Every template unit there carries `members:`, a list of `- unit_id: <member>` objects.

## Reproduction

1. Run `composition-maps-prep` on a project with template families. Each template unit gets a `members:` list.
2. Run the batches, then `batch-lane.ts sync <manifest>`.
3. Every unit with `members:` stays `pending`. This happens every time.

## Expected behavior

Sync rewrites the parent template unit's `status:` from `unitStatus`, the same as it does for units without `members`.

## Urgency

Low to medium. Phase close is not blocked, because advance-phase reads the outcome store. But the manifest shows finished template units as pending, and any step that reads manifest status would see them as unfinished. Workaround: ignore the manifest status lines and check `unit-outcomes.json`.

## Suspected cause

The sync parser treats every line matching `^(\s*)- unit_id:` as a new record. A nested `members:` entry such as `      - unit_id: dnevnik-nalaza` therefore replaces the current unit with the member id and sets `itemIndent` to the member's indent (6). The parent's own `    status: pending` line is at indent 4, which is at or below that indent, so `unitId` is reset to null and the line passes through without being rewritten. The parser needs to bind `status:` to the outermost unit record, not to the last `- unit_id:` it saw.
Whose view: agent.
Files read: `.claude/skills/_shared/scripts/batch-lane.ts` (sync), `.claude/skills/_shared/scripts/unit-outcomes.ts` (`unitStatus`), `.claude/skills/design-create-compositions/subroutines/prep/page-planner.md` (`members` contract), and the manifest above. These are the installed framework copy in the consumer repo, last updated 2026-10-24, not the destination source.
Not inspected: whether upstream sync already handles nested unit lists after 2026-10-24.
Related reports: Tamdoma/tamdoma-framework#135 (same parser, but that fix was for indented top-level units, not nested member lists). Searched Tamdoma/tamdoma-framework, all states, queries "batch-lane.ts sync" and "sync manifest pending template", limit 8, plus my reports since 2026-10-25.

## Source: operator 2026-10-27T19:03Z

I just pulled a new set off gh issues. Analyze them and use slot b consultant (active codex pane in this herdr tab) to help you. Think about them from a systems thinking perspective. Consolidate them together and see if the same systemic issue plagues multiple of those issues. Then consolidate them together and find the best most elegant solutions. Always lean towards removing code and removing bloated overengineered subsystems if that helps resolving the problem and making things faster, cheaper and better quality. Do it on autopilot and when you're done charting, tell the watcher (watch-framework tab) to start the lifecycle process.

## Agent findings

Opening map (A and B blind, merged): [map-merged.md](../satellite-design-lane/slots/map-merged.md). Chart-specific findings live in forks/.
