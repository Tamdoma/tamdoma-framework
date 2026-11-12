# Leaf review, redirect-continuity, slot D

Read 2026-11-12: all four drafts, the five forks' Taken sections, shapes.md "Leaf files", standing-design.md. Tier "code" means read at HEAD ee56902b25, paths under `.claude/`.

## supplied-url-inventory

- S1 Criterion 8 contradicts the code. The extension phase passes `scope: crawl`, and `skills/test-audit-technical-seo/SKILL.md` has a variant "when scope: crawl, required: target_url" (code). A handoff with no `target_url` fails there, not only in the subroutine front matter the design names. Change: add that variant to owned surfaces, and say which `scope` value a list-only run passes.
- S2 Criterion 8 misses the first run. `approved_redirect_map_path` becomes a read input whose file does not exist on a first run. Closed #105 was this class: an input path that had to exist blocked a fresh workspace (issue history, reader summary, not re-verified in the validator). Change: criterion 8 adds "accepted when no approved map file exists yet", and the design says how (optional key omitted by the orchestrator, or a path class).
- S3 Guess: `url_lists_root` and `old_origin` have no literal value in `extension.yaml`. Change: give the folder path, for example `.../deliverables/testing/redirect-continuity/[project]/url-lists/`, and state that `old_origin` is operator-supplied like `target_url` is today (the manifest passes none).
- S4 Missed consequence. `buildProposedMap` runs `normalizeRedirectPath` on every inventory source (collapses `//`) and then `assertUniqueSources` throws on duplicates (code, `skills/dev-build-redirects/scripts/propose-map.ts`, `redirect-contract.ts`). List rows `/a//b` and `/a/b` are two entries here and one hard error at proposal. Change: list rows collapse `//` with the same rule and count it under collapsed, plus one criterion case.
- S5 Guess: "www/apex twin" is undefined for an origin such as `blog.example.com`. Change: the twin is the origin host with a leading `www.` added or removed, nothing else.
- S6 Criterion 5 "same set of entry sources as at the base" invites a hand-copied list, which standing-design forbids. Change: compare against the base script's output on the recorded run, or assert the existing fixture's own expectations still hold.
- readiness.yaml, state.yaml: none.

## reasoned-map

- R1 Criterion 1 "refused at proposal naming that source" is not what the schema gives. `readSchemaValidated` reports the Ajv instance path, for example `/decisions/3 must have required property 'reason'` (code, `redirect-contract.ts` `formatErrors`). Change: either the criterion says "naming the row", or the design owns a message that maps the index to the source.
- R2 Missed state. A consumer's persisted `mapping-decisions.yaml` written before this leaf has reasonless rows, so its next run stops at proposal. The design covers approved maps only. Change: add the decisions file to "States this change alters", with the stated way forward (the agent adds reasons).
- R3 Criterion 4 is proven by reading, which is not one of the proof forms shapes.md allows. Accept as is if A's other charts do the same. Otherwise fold it into criteria 1 to 3 as the text the commands' halt and result messages print.
- readiness.yaml, state.yaml: none. The N4 wait is door-held and needs no `blocked-by`.

## exact-final-urls

- E1 Contradiction with the code's own text. The design has verify import emit's emitted-forms function. `skills/test-verify/subroutines/verify/redirect-continuity.md` says the verifier "must not import emitter generation code" (code). Change: name that sentence as removed, and say why the shared function is allowed (standing design: writer and checker share one rule definition).
- E2 Criterion 3 has a case with no way forward. Old `/blog/` redirects to `/news`, and the new site has its own page `/blog` (file build). Emit writes both `/blog` and `/blog/`, and the `/blog` rule shadows the built page, so verify fails. The agent cannot ask for one form, and `/blog` is not an inventory row. Change: emit skips a form when the map holds a `live-route` row for it, and the proposal lists that twin so the agent adds the row. Otherwise record it as "Open for the plan".
- E3 Criterion 5 holds only for file builds. `collectAstroRoutes` yields `/about` whatever the build format (code). On a directory-built site (the All American proof) propose marks `/about` `live-route` and verify then fails it. Change: criterion 5 says "on a file-built project", and the phase text tells the agent that verify decides the final form from `dist/`.
- E4 Missing case. Old static sites have `/about.html`. P1 proved the rule `/about.html /about 301` answers 301, yet no criterion covers it. `about.html` is a dist file, so an implementer could read criterion 3 as a shadow failure. Change: add to criterion 4 "row `/about.html` redirect `/about` emits one line and passes verify", and to criterion 1 "`live-route /about.html` fails".
- readiness.yaml, state.yaml: none.

## deployed-redirect-check

- C1 Guess with a wrong default. "The www/apex twin" is not derivable. Go-live knows the real hosts as `config.worker.custom_domains` and `canonical_host` (code, `skills/dev-cf-workers-deploy/scripts/deploy-core.ts` `runGoLive`). A site with no www domain would fail on a DNS error. Change: host forms are the non-canonical `custom_domains`. The standalone CLI gains a repeatable `--host <name>`. With none given, only `http://<canonical>` is requested.
- C2 Missing outcome. `createRouteProbe` returns status 0 for a timeout, a failed resolve or more than 5 hops (code, `domain-readiness.ts`). The verdict has only pass, fail and recorded. After cutover a transport error would read as a broken redirect. Change: a fourth result "not observed" with a retry, which still halts but is named apart. Add one criterion case.
- C3 Guess: "one `redirect` source" for the host forms. Change: the first `redirect` row by sorted source, and none when the map has no such row.
- C4 Criterion 5 does not say go-live can be rerun after this halt. The stated way forward is redeploy and rerun, but the halt comes after cutover. Change: add "a rerun of go-live after the halt reaches the check again and completes when the URLs pass", or name the standalone command as the only rerun.
- C5 Silent skip. No code merges contributions: the orchestrator agent does (fork Findings). If the agent omits the key, go-live "behaves as today". A rejected that same silent skip for the blueprint option. Change: the go-live result always states "old-URL check: run" or "not requested", so absence is visible. Add this to criterion 5.
- C6 Completion owner. #601 also asks for a keep-until answer. Its delivery (prior-map source, keep-a-year text) sits in the other two issues. If either is cut, #601 closes partly delivered. Change: say so in ISSUE.md, or hold #601's close on those merges.
- readiness.yaml: none. state.yaml: none.

## Final-shape correction

Accept. `contributionTargetFindings` adds a finding for every attaching blueprint that lacks the target phase (code, `hooks/tests/extension-verify-gates.test.ts`), and the runtime merge applies only contributions whose `target_phase` equals the phase being drafted (code, `workflow/orchestrator/extension-composition.md` "Contribution Merge" step 4), so "at least one attaching blueprint" matches the runtime. Add C5 with it, because the narrowed check makes a skipped merge legal in one more blueprint.
