# Final-shape check, slot B (ownerless-reports)

Defects only. Tiers: T2 = code on origin/main de118ad040 or akrogon HEAD, read 2026-12-01. T3 = older chart record.

## G1. #677 close comment states something false: "No current blueprint rebuilds an existing site through build-verify"

- T2: `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`, phase `development-build-verify` (`scope: build-verify`, `route: build-verify`), and its join text: "A bound offer joins the client site the hub record points at".
- T3: `issues/chart/installed-site-recovery/CHART.md` `## Off route`, #677 page-map half: the gates fail "on sites the framework did not fully assemble, such as an offer join on a pre-page-map hub or a direct `build-verify` on an old site".
- A's grep found this blueprint and classed it as new-site. In join mode it builds into an existing hub.
- Consequence: the comment denies a case the earlier chart names as failing. Either drop that sentence and name the offer join on a pre-page-map hub next to the direct build-verify as decided not to fix, or check the join case first. If the join case is common (every landing page for a client launched before late September 2026), "decided not to fix" may be the wrong call for it.

## G2. #893 close comment: "which breaks the admin" has no source

- T3: `issues/chart/emdash-static-parity/forks/production-compare.md` research line: `manualChunks` merges the site CSS, "but `/_emdash/admin` then also links it, Tailwind preflight included". Option 5a: "puts the site's base styles on the EmDash admin". Nothing recorded says the admin broke.
- Consequence: an unproven claim in a public close comment. Write "which restyles the admin with the site's base styles" or the observed fact only.

## G3. #789 close comment: "the median-LCP sample of up to five" understates the count

- T2: `integrations/pagespeed/commands/collect.ts` `labPass`, sample slot: `open: attempts.length - extras < 5 && extras < 2`, with the comment "Duplicate extras are uncounted measured attempts". A slot holds up to five counted attempts plus up to two uncounted duplicates.
- Consequence: small. Say "up to five counted samples" so the comment matches `pagespeed-samples.json`, where seven attempts can appear.

## G4. #955: the Pending step is ordered after the event it guards

- T2: `akrogon/src/sync.ts`, the rebase step: `git rebase --autostash`, then a throw on unmerged paths. The stash pop happens inside the land's sync.
- Taken item 2 says the Pending step names the three files "for reset after the land". With identical bytes the pop restores clean and leaves no diff, so nothing needs a reset. With one changed byte ("unless review finds a named defect") the conflict happens during the land, before the step.
- Consequence: the step never helps in either case. Make it a precondition of the land when the landed bytes differ from `slots/955-port.patch` (I confirmed the patch equals today's `git diff -- integrations`). Drop it when they are identical.

## G5. #723 leaf: "any other value-taking flag" cannot be proven without a copy of bun's flag table

- T2: `akrogon/src/run-check.ts` receives an argv and spawns it (`spawnLogged`). It holds no bun flag knowledge today.
- To tell a positional from a flag's value (`--timeout 5000`, `--preload ./setup.ts`, `--coverage-dir out`, `--cwd x`), the leaf must list bun's value-taking flags. A flag missing from that list turns its value into a refused "path", so a valid command fails. The list drifts with every bun release (`package.json` `engines.bun` is `>=1.3.4`).
- `--cwd` also moves the folder the existence test must use.
- Consequence: a fail-closed guard that refuses valid proof commands after a bun upgrade, with a person needed to update the table. Buildable form with no table: refuse only arguments that look like paths (contain `/` or end in a test-file suffix) and either lack the `./` or `/` prefix or do not exist. A flag value like `5000` is never judged. This still removes both reported cases (bare dot path, missing `./` path).

## G6. #956: the consumer's agent reads the old SKILL.md on the run that matters

- T2: `run-factory-update.ts` `runReleaseRunner` re-runs the incoming release's updater, so `--accept` is available on the first update after the leaf. `admin-factory-update/SKILL.md` is read from the installed copy, which still says "send the diff with /seed-issue, then rerun with --overwrite".
- Consequence: on the first update after this leaf (Stopsol's 90 edits, the reported case) the agent follows the old text and never writes an accept file. The route must be in the updater's exit 2 output, which comes from the incoming release: the line that today prints the seed instruction also names `--accept`, the installed commit and the incoming commit. The agent needs those two ids to produce both diffs the pick asks for. SKILL.md then repeats nothing the output already says.

## G7. #953: the pattern reads "1,8000" as 1800 and 0

- The Taken pattern `\d{1,3}(?:,\d{3})+(?:\.\d+)?` has no end guard. On "1,8000" it matches "1,800" and leaves "0". Today's code reads 1 and 8000.
- Consequence: a new wrong binding on malformed or foreign-format numbers. Add `(?!\d)` after the last group so such text falls back to the plain pattern.

## G8. #682 waits on a human row where 5a asks for a cut

- T1: signposts Taken 5a, kept by the 2026-12-01 correction: "a draft whose proof can be cut to a locally provable outcome without dropping a locked `Done when:` is cut". #682 has no lock.
- T2: the report's Expected ends at `findings.json`. `test-audit-technical-seo/scripts/ingest-spider-findings.ts` emits `schema-review` from flags by script, provable with a fixture.
- `forks/leaf-scope.md` Findings cites the spider-triage-rows precedent for a recorded capture before handoff, and N8 is a host-permission row only the operator can clear.
- Consequence: #682 stays ownerless behind #848 and #858 for a proof its Expected does not need. If the precedent binds triage rows, say in Taken why 5a's cut does not apply (the leaf without the row would send both flags to `unclassified-finding`). Otherwise cut it and hand it off now.
