# small-truths notes, slot C (blind)

Date: 2026-12-02. Paths are under `/home/ivan/Work/infra/tamdoma/framework`.

Evidence tiers used: **probe** = I ran it today in a scratch folder outside the repo (better-than-training). **source** = I read the live code today (better-than-training). **reader** = a read-only Haiku reader reported it with path:line and I did not open the line myself (better-than-training, lower confidence). **operator** = the carries. No practitioner or model-knowledge evidence is used unless marked.

Picks in one line: Q1 b, Q2 a, Q3 a, Q4 new option d (close the four skills, one true sentence in the guidance), Q5 a, Q6 b, Q7 a, Q8 a, Q9 a.

Two findings that change a question's premise:

- Q4: a direct fork with `allowed-tools: [Read, Write]` started on 2026-10-09. `.claude/settings.json` allows `Bash(bun:*)`, and a test pins that. The 2026-09-18 failure ran in an untrusted scratch workspace that ignored the allow list.
- Q9: no `package.json` script runs `check-context-acceptance.test.ts` at all. The whole file is outside every verify suite, not only its guarded case.

## Q1 · `variants[].optional` (#993)

**Pick: b, flatten.** A variant-scoped optional has no enforcement meaning today, so the shape is pure complexity.

- Reason 1: the validator has no unknown-key refusal. A handoff key is accepted whether or not any entry declares it (reader: `validate-handoff-schema.ts` iterates manifest entries, never handoff keys; resolver `applyRemainingOverlayInputs` copies any overlay key; source: I read `handoff-resolver.ts` `applyRemainingOverlayInputs` and `allManifestEntries`).
- Reason 2: a top-level optional that is a plain `string` or `path` gets no value check either. `manifestInputsToValidate` checks an optional only when it is `integer`, `boolean`, or carries `path_class`, `minimum`, `nonempty` or `max_items_from` (reader). All 8 live entries are plain `string` or `path` with only `key`, `type`, `description`.
- Reason 3: `one_of` and `when_mode` are fields of top-level `one_of` groups, not of entries (reader). Moving an entry cannot change them. The only effect is that the key becomes a legal `one_of` member, because `buildInputTypeMap` then sees it.
- Answer to the fork's open point: flattening changes one behavior. `url_lists_root` and `approved_redirect_map_path` (`type: path`, `test-audit-technical-seo` `scope: redirect-inventory`) start getting the resolver's overlay path check (`checkOverlayEntryPath`), because `allManifestEntries` will now list them. Today they skip it. That is the check doing its job, not a regression, but the leaf must run one redirect-inventory handoff through the resolver to prove it.
- Live inventory (reader): 3 SKILL.md files, 8 entries. `dev-cf-pages-deploy` `deploy_at_planned`; `dev-cf-workers-deploy` `zone_id`; `test-audit-technical-seo` `target_url` (twice), `business_schema_type`, `old_origin`, `url_lists_root`, `approved_redirect_map_path`. `target_url` and `business_schema_type` are already top-level optional in the same skill, so those 3 variant entries are deleted, not moved. 5 entries move.
- Cost: edit 3 SKILL.md files and about 12 subroutine manifests that carry the same shape (reader, by indentation grep only, low confidence on the count). Rewrite the `zone_id` test in `validate-handoff-schema.test.ts` (it asserts `zone_id` sits in the prep variant's `optional`, in SKILL.md and 3 subroutines). Drop the `variants.optional` branch from `collectInputEntries` and both `JSON.parse(JSON.stringify(...))` casts. Drop the `variants[i].optional` section from `scan-skill-shape.ts` and flip its passing fixture. Add about 3 lines so `validateManifestStructure` refuses a variant key other than `when` and `required`.
- Loss: "this optional belongs to scope X" stops being structure. Put it in the entry's description.

**Rejected: a.** It adds a field and walks to five functions, and four of those walks check nothing for plain string or path optionals. It keeps two ways to say "optional". It does fix the type gap with the smallest diff (type line plus `validateManifestStructure` plus `buildInputTypeMap`), so it is the fallback if the subroutine edit count turns out large.

**Rejected: c.** The shape gap already cost one review round (lesson 2026-09-13), and `scan-skill-shape.ts` and `ManifestVariant` disagree about the shape today. That is a live split truth, not an unwritten-code guard.

**Pitfalls**

- P1.1: a subroutine manifest keeps `variants[].optional` after the SKILL.md is flattened. Removed by the new refusal in `validateManifestStructure`, if subroutine manifests pass through it. The leaf must confirm which check reads subroutine manifests (`scan-skill-shape.ts` does).
- P1.2: the two descriptions of `target_url` under variants differ from the top-level one. Removed by merging the wording into the top-level description before deleting.
- P1.3: `zone_id` is passed as `null`. Top-level optional validation skips null and undefined (reader), so no change.

**Question the fork does not ask:** `activeManifestEntries` has no production caller (reader: exported, called only in tests). Should it be deleted in the same leaf?

## Q2 · migrate-to-baseline scanners and classifiers (#966, #991)

**Pick: a, close both, and ask the operator whether the migrator has an end date.**

- Reachability is real: `classifyCspShape` returns `{"state":"legacy"}` for a config whose only `experimental` text is `// experimental: { csp: true },` (probe, node, cwd outside the repo).
- No consumer walk has hit it. Both reports come from a review probe and a lesson, and the config shapes this script meets were written by the framework's own kit. The workaround is to delete the commented line. The run is on a temp copy, so the project is never corrupted (source: file header).
- Cost of closing: a late halt with a misleading code stays possible.

**Rejected: b as written.** The fork's condition holds, but the swap cannot be whole.

- `@babel/parser` does resolve. Sibling scripts in the same folder already `require('@babel/parser')`: `verify-href-gate.js`, `lib/architecture/helper-loading-check.js`, `lib/architecture/sitemap-finalizer-check.js` (source). Resolution walks up from the script's own folder to the consumer checkout's root `node_modules`, so `node` or `bun` and the cwd do not matter. `version-migration.md` runs it as `node .claude/skills/dev-build-astro/scripts/migrate-to-baseline.js <output_path>` (source). Root `package.json` is a shared root file the updater merges into consumers (source: `root-files.ts` `SHARED_ROOT_PATHS`).
- The scanners have 9 call sites. 4 of them scan `.astro` layout text or a kit template (`extractKitBlock`, `transformLayout`), which babel cannot parse. So `balancedEnd` and `hasTopLevelComma` stay, and "replace the scanners" becomes "add a second parsing method beside them".
- A narrower b is possible: rewrite only `classifyCspShape` and `stepCsp` on the babel AST (find the top-level `experimental` property, require `csp` as its only key, splice by node `start` and `end`). About 65 lines become about 25, and comments and mid-line blocks stop mattering. It satisfies signpost 6a. I rank it second because it spends regression risk on 8 fixture origins for a shape no site has shown.

**Rejected: c.** It adds a parse step to guard transforms, which is the loop the signposts reject (a check per lesson), and preflight is read-only so the transforms would have to run twice.

**Pitfalls**

- P2.1: closing leaves the header comment "Node stdlib only" true. A CSP-only babel fix would make it false. Removed by editing the comment in the same change if narrow b is ever taken.
- P2.2: deleting the script outright breaks `version-migration.md` and three test files. Removed by keeping deletion as an operator question, not a leaf.

**Question the fork does not ask:** how many consumer sites are still below the Astro baseline? If none, signpost 6a's first half applies and the whole 1,283-line script, its phase doc and its fixtures can go.

## Q3 · `kit/thank-you.astro` (#979)

**Pick: a, delete the file and repoint the three readers.**

- Nothing hands the kit file to a worker (reader): no manifest, index or glob reads the kit folder, kit copies are by explicit file name, `dev-build-astro/SKILL.md` names four other kit files, and `generate-status-pages.mjs` builds the thank-you page from strings and never reads it. This is the proof option a asks for, with one gap: two consumer-setup libs (`context-acceptance-consumer.ts`, `satellite-replay-consumer.ts`) may copy the whole skills tree, which carries the file along but hands it to no one.
- The only code reader is `arch-create-analytics-config/test/open-event-items.test.ts`, which needs the literal `gtag('event', 'generate_lead'`. `kit/status-lead.js` holds the same literal (reader). Point the test at `status-lead.js` and the assertion checks the code that ships.
- `gtm.md` says "the thank-you lead seed", which is already the header line of `status-lead.js`. `ga4-direct.md` says "the thank-you page seed". Name `kit/status-lead.js` in both.
- Cost: one file deleted (about 45 lines), one test path, two doc phrases.

**Rejected: b.** It keeps a second seed that nothing ships and makes it a copy of `status-lead.js`.

**Rejected: c.** The test asserts on a file no site receives, so its green says nothing about the shipped seed. That is a live split truth (loop L2).

**Pitfalls**

- P3.1: two recorded transcripts contain a kit directory listing with `thank-you.astro` (reader). They are recordings. Removed by leaving them alone unless a test compares a live listing to them, which the leaf must grep for.
- P3.2: `page-line` or hash pins on the kit folder. Not found by the reader. The leaf runs the hooks selftest after the delete.

**Question the fork does not ask:** `kit/form-error.astro` is in the same position (reader: no reference in `.claude`, generator builds the page itself, last touched in the same original commit). Delete it in the same leaf?

## Q4 · batch `allowed-tools` and the `!` line (#985)

**Pick: new option d. Close the four-skill part with no edit, and replace the template rule and the parallel.md clause with one true sentence.**

- The startup line is already covered: `.claude/settings.json` allows `Bash(bun:*)` (added 2026-10-05), and `page-line-contract.test.ts` asserts it (reader).
- A direct fork of `design-variant-batch` with `allowed-tools: [Read, Write]` started and received its injected handoff in a recorded real session on 2026-10-09 (reader: `fixtures/mockup-bundle/recordings/mockups-b1/session.json`). The 2026-09-18 failure ran under an isolated config in an untrusted scratch workspace that ignored the allow list (reader: `batch-startup-permissions` report).
- So the four skills are not broken, and the guidance is not what regenerates a defect. What the guidance lacks is the reason the short list works. Sentence for both files: the `!` startup line is allowed by the `Bash(bun:*)` entry in `.claude/settings.json`, so `allowed-tools` lists only the tools the worker's own steps use.
- Adding Bash to the four would be wrong on its face for `test-check-batch`, whose body says "Never use Bash" (reader).
- Cost: two doc sentences. No code.

**Rejected: a.** It widens four skills' pre-approved tools to fix a start failure that the settings entry already prevents, and it makes the three earlier "fixed" skills look like the rule when their Bash entry is also not what lets them start.

**Rejected: b.** The 2026-10-09 recording is the launch, already paid for. A new launch only buys a re-check on the current Claude Code version. I would run it only if the lead does not accept an eight-week-old recording, and then against `test-check-batch`. If it fails to start, a becomes the pick.

**Rejected: c.** Both of its conditions fail.

- Direct invocation is live: `run-variant-count-proofs.ts`, `record-mockup-bundle.ts` and `record-mockup-video.ts` dispatch `design-variant-batch` directly, and no hook refuses a direct `*-batch` call (reader, grep-based, low confidence on "no hook").
- The pooled render needs the worker's `!` lines: `buildSlotRender` refuses a worker that does not carry exactly ten ordered inject lines, and swaps the first for the computed context (reader: `context-build.ts`). It does not read the worker's `allowed-tools`.

**Pitfalls**

- P4.1: whether the host treats a fork skill's `allowed-tools` as a hard limit or as pre-approval cannot be read from this repo. The recording says pre-approval plus settings was enough on 2026-10-09. Removed only by option b's launch.
- P4.2: in a pooled run the fork is the slot, so every worker gets `[Read, Write, Bash, WebSearch, WebFetch]` whatever its own frontmatter says (reader). The worker's `allowed-tools` therefore states intent for the direct path only. The new sentence should say so, or the next reader files this again.
- P4.3: docs say workers run "only in a slot" (`effort-pins/design-fable.md`) while three maintained scripts dispatch directly. Not this fork's fix, but it is the same split truth.

**Question the fork does not ask:** should direct dispatch of a batch worker be refused, so there is one path? That would make c true and delete the workers' `allowed-tools` question for good, at the cost of rewriting three proof scripts. It is a bigger simplification than anything in this fork, and I would not fold it in here.

## Q5 · background-video controller (#980)

**Pick: a, kit controller and rule text only.**

- The kit is the source every mockup builder copies (reader: `video-playback.md` reference controller, named by 8 subroutine and contract lines). Change `video.play().catch(offerManual)` so `offerManual` runs only when the rejection's name is `NotAllowedError`, and make the rule sentence say "if autoplay is denied".
- The behavior test already expects exactly this: the Playwright spec rejects `play()` with `NotAllowedError` and expects `controls` (reader: `mockup-video-playback.spec.mjs`). No static check compares page text to the kit (reader).
- Cost: one line of controller, one rule sentence. This adds a condition, and complexity is not the cause here, so adding is permitted by the operator's words.

**Rejected: b.** The three fixture pages are recorded delivery pages. Their tests check behavior under the probe, which already treats controls-set as a signal and lets "playing" win (reader: `playback-probe.mjs`). Editing them risks hash or recording bindings (`mockup-video/README.md` mentions hash binding; the reader did not confirm whether page HTML is pinned) for no test gain.

**Rejected: c.** The defect ships to client sites: a playing background video shows native controls.

**Pitfalls**

- P5.1: other rejection names (`NotSupportedError` when no source decodes) no longer set `controls`. That is correct, since controls cannot start an undecodable video, but the rule text must not promise controls for every failure.
- P5.2: `record-mockup-video.ts` `assertVideoMarkup` checks invariant shapes by regex and its comment lists "native controls on denial" (reader, regex not read past the listed lines). The leaf must run that assertion against a controller with the gated form.
- P5.3: recorded briefs say "verbatim background controller" while the kit allows an equivalent one. Old recordings stay as they are.

**Question the fork does not ask:** none.

## Q6 · `--fixtures-root` on a leaf fixture folder (#960)

**Pick: b, the zero-case failure only, in the render-paragraph-coverage runner.**

- The defect class is "absence reads as pass" (loop L5). One line removes it: throw when no fixture case was collected, naming the root.
- Every code caller passes a parent folder (reader: 3 test callers; `package.json` runs both runners with no flag). Leaf-folder commands exist only in closed leaf briefs. So the runner needs no second way to read a root. It needs to refuse an empty run.
- The image-slot-coverage runner does not have the silent pass: it always appends a canonical case that reads `<root>/all-resolved-pass`, so a leaf root fails loudly (reader, inferred from code, not run). Leave it.
- Cost: one line.

**Rejected: a.** Root-as-fixture adds a second meaning to the flag in two runners to serve a command shape that only briefs wrote. With the zero-case failure, a brief author who points at a leaf gets a named error on the first run.

**Rejected: c.** A proof command that exits 0 having run nothing is the exact loop the map names.

**Pitfalls**

- P6.1: `--fixtures-root` with no value yields `undefined` and a raw `readdirSync` error (reader). It already fails loudly. No change.
- P6.2: `design-create-mockup/scripts/verify-refine-fixtures.ts` has the same zero-case exit 0, but its root is a constant (reader). Not reachable by a caller, so out of scope under signpost 1a.

**Question the fork does not ask:** none.

## Q7 · lint error hidden by warnings and infos (#968)

**Pick: a, `--diagnostic-level=error` in the `lint` script.**

- Charting proof done (probe, biome 2.5.13 from the repo's `node_modules`, on a scratch copy of the linted `.ts` tree, 2,195 files):
  - Default run with one planted `noUnsafeOptionalChaining` file under `.claude/workflow/scripts/`: the error was not printed in 5 of 5 runs, while "Found 2 errors" and "Diagnostics not shown: 29749" were. The same file planted under `integrations/` was printed. So visibility depends on where the file sorts, which answers the intake's open point: biome does not print errors first.
  - With `--diagnostic-level=error`: both diagnostics printed with file and position on stderr, exit 1.
  - With the flag and no planted file: exit 0, "Checked 2194 files", nothing else printed.
  - Run time unchanged (about 1.6 s both ways).
- Cost: one flag. No code.

**Rejected: b.** A cap of 30,000 prints the error inside 29,500 other diagnostics. The count also grows with the tree, so the number goes stale.

**Rejected: c.** One red already cost a diagnosis round, and the fix is one flag.

**Pitfalls**

- P7.1: warnings stop being printed by `bun run lint`. Nobody reads 5,255 of them, and they never failed the command. Anyone who wants them runs `biome lint` directly.
- P7.2: a future rule set to `warn` on purpose would be invisible. Removed by setting rules that matter to `error` in `biome.json`, which is where severity belongs.

**Question the fork does not ask:** 24,512 infos are mostly `useNodejsImportProtocol`, which biome marks fixable. Is one mechanical `--write` pass wanted, or should the rule be turned off? Either removes most of the noise at the source. I would not chart it here.

## Q8 · fixture release publisher ref (#971)

**Pick: a, build from `HEAD` and delete the workaround.**

- Charting proof done (probe, scratch repo, two commits on `main` that both change `issues/x`, HEAD detached at the first):
  - `ref: "main"` fails with `error: the following file has staged content different from both the file and the HEAD: issues/x (use -f to force removal)`.
  - `ref: "HEAD"` succeeds, and the release tree is the detached commit's tree without `issues/`.
- This closes the intake's evidence gap. The private index is loaded from `main`'s tree, then `git rm --cached` runs its safety check against the real HEAD and working tree, which are at another commit. Any file under a dropped path that differs between the two commits trips it.
- No fixture depends on `main` and HEAD differing (reader: all 20-odd publish call sites have HEAD attached to `main`, except `wrangler-removed.fixtures.ts`, which detaches and then moves `main` to the same commit). Answer to the brief's check: only that one fixture moves `main` away before publishing, and it does so to work around this.
- After the change, its block becomes: detach at `PIN_COMMIT`, publish, checkout `main`, publish. Two `update-ref` lines, one `rev-parse` and a five-line comment go.
- Cost: one word changed, about 8 lines deleted.

**Rejected: b.** It adds a comparison and a refusal to keep an input (`main`) that no caller wants to differ from HEAD.

**Rejected: c.** It is test harness only, but the fix deletes code and the failure names the wrong cause.

**Pitfalls**

- P8.1: the commit message in `buildReleaseCommit` says `release: main <sha>`. With HEAD the sha is still correct and the word "main" is cosmetic. Leave it, since production passes `GITHUB_SHA`.
- P8.2: the reader's "no fixture depends on it" rests on a keyword grep of the `setupPair` fixtures. Removed by running the `admin-factory-update` fixture suite once after the change.

**Question the fork does not ask:** should `buildReleaseCommit` pass `-f` to `git rm --cached`? Its index is private, so the safety check protects nothing, and it is what makes the builder depend on the checkout at all. One flag in production code would make `ref` mean what it says for every caller. Not needed for #971 once the publisher uses HEAD.

## Q9 · `.temp` paths named after closed leaves (#976)

**Pick: a.**

- `CONSUMER`: build it from the script's own `ROOT` (`path.join(ROOT, '.temp', 'proof-34b', 'consumer-pass-two-review')`). `ROOT` is already derived from `import.meta.dir` two lines above (reader), and `run-excluded-worker-proof.ts` already uses this form for the same folder family (reader). Same length, works on any checkout.
- The stale-evidence test: delete it. Its folder `.temp/context-acceptance/38af4c4` exists nowhere, and no copy of that evidence is kept under `issues/closed/` (reader), so the case can never run again.
- Coverage of its three repaired cases (reader, inferred from the checker's rules and the leaf's report, since the old evidence is gone):
  - new-site without `fresh_checks`: covered by the test "new-site requires fresh-site artifacts and all checks true" (first call, expects exit 1).
  - batch-slot without `regroup`: covered by "batch-slot requires recorded regroup evidence with clean re-fit" (first call, expects exit 1).
  - oversize-handoff without `late_token`: **not covered.** Both oversize tests supply `late_token` and exercise `token-position-unproven`.
- So option a's "name the test that covers the same repaired cases" holds for two of three. For the third, add one stub call (oversize-handoff evidence with no `late_token`, expect exit 1) inside the existing oversize test. Three lines in, ten lines out.
- Cost: one path expression, one test deleted, one stub assertion.

**Rejected: b.** Renaming `RUN_REL` and the `proof-34b` folders changes names the recording's `meta.json` and README cite, for a gitignored folder. No function changes.

**Rejected: c.** `.temp/` being ignored does not help: the script only runs on one machine, and the test passes while asserting nothing.

**Pitfalls**

- P9.1: the same absolute `/home/ivan/...` pattern is in `workflow/scripts/lib/context-acceptance-consumer.ts` (`CONSUMER_ROOT`), `lib/blueprint-run.ts` and `run-shape-inline-trace.ts` (reader). The report names only one file. Fixing one leaves the lesson's sentence false for three others.
- P9.2: the two covering tests assert only exit code 1, not the `schema-invalid` text. A different failure would also satisfy them. Accept it, since tightening is a new check.

**Questions the fork does not ask**

- No `package.json` script runs `check-context-acceptance.test.ts` (reader: `hooks:selftest` targets `.claude/hooks/tests` only, and no script globs `.claude/workflow/scripts/`). Is this file meant to run in a suite? If not, deleting one case in it changes nothing observable, and the real "absence reads as pass" is the whole file.
- Should the three other absolute-path sites in P9.1 be fixed in the same leaf? They are the same one-expression change.

## Across the questions

- Five of nine picks delete or shorten (Q1, Q3, Q8, Q9, Q2 by closing), two are one flag or one line (Q6, Q7), one is two doc sentences (Q4), and one adds a single condition where complexity was not the cause (Q5).
- Not verified by me: every line marked **reader**. The claims my picks lean on most are Q1 "no unknown-key refusal" (the reader did not read `validate-handoff-schema.ts` in full) and Q4 "the 2026-10-09 session started with `[Read, Write]`". A leaf brief should re-open both before it builds on them.
