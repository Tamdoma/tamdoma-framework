## paged-injection

F1. The page payload budget is smaller than 28,000 because the fingerprint counts inside it (`leaf-draft/paged-injection/brief.md:10-12`, `design.md:111-112`). A source line below 28,000 can therefore still be impossible to place. Fix: define `line-over-page` against the actual usable payload budget, including required separators, and cover that boundary in both pre-dispatch and per-page refusal. Keep the exported page budget as the single rule owner.

## host-version-floor

no change. P1: keep criterion 3. If the version cannot be read, the hook cannot establish that the host meets 19a. An explicit unreadable-version refusal is a reasonable boundary consequence, not a second version floor (`leaf-draft/host-version-floor/brief.md:10-13`; `forks/scope.md`, Q19 answer).

## extension-routes

F2. Criterion 6 specifies a test count and names a test file (`leaf-draft/extension-routes/brief.md:15`). The requested leaf rules forbid that shape. Fix: state that contributions carrying `subroutines` are rejected and obsolete contribution-merge expectations are removed without losing that rejection. Keep the negative fixture and deletion locations in the design, where they belong.

## substrate-verify-route

no change.

## component-build-split

F3. P2's reading is fair: an existing real log can ground the ownership record, while the fresh-project run proves the changed implementation. But the draft only calls it “the existing D&R run log” and supplies no retrievable artifact (`leaf-draft/component-build-split/design.md:57`; `readiness.yaml:1`). Fix: name the actual log path, source project/revision or date, and the observations it supports. Record it as an input if it lives outside the framework. Do not treat that historical log as proof of the new routes.

## delivery-live-check

F4. The owned completion path is wrong in the design: `.claude/hooks/infrastructure/skill-completion.ts` (`leaf-draft/delivery-live-check/design.md:109`) does not exist. The implementation is `.claude/hooks/posttool/skill-completion.ts:89-164`. Fix that owned path and use the same path for the failure-path references.

F5. The shell-disabled criterion covers literal unexpanded commands but omits the actual policy replacement, `[shell command execution disabled by policy]` (`leaf-draft/delivery-live-check/brief.md:13`). Claude Code documents that replacement under [dynamic context injection](https://code.claude.com/docs/en/skills#inject-dynamic-context). Fix: classify that replacement as `shell-disabled` too, retain the literal-line case, and exercise the real reader/evaluator on both. Otherwise the required disabled-shell acceptance may produce `incomplete` instead of its contracted reason.

## batch-size-fit

no change.

## route-required

no change.

## analytics-early-install

F6. P3: unchanged Google request shapes do not provide an exemption from operation proof. The draft promises execute-generated public IDs and the production stream URL (`leaf-draft/analytics-early-install/brief.md:4,13-15`), and adds the target resolver that performs GTM container, GA4 property and stream creation (`.claude/skills/arch-create-analytics-config/subroutines/api/resolve-target.md:153-173`). Yet its readiness has no proof, and the design rules out a real call (`readiness.yaml:5`; `design.md:70`). The Take rule requires proof for each external operation named by a brief, not only newly implemented API methods (`/home/ivan/.claude/skills/chart-issues/SKILL.md:53`). Fix: locate applicable recorded real-operation proof or obtain the smallest disposable proof with the intended identity, cleanup and limits before handoff, and link it in readiness. A GA4 read alone cannot prove stream creation. Record the required grant and cleanup contract before a new write probe.

## context-acceptance

F7. The page-failure case does not specify how its extra PreToolUse hook mutates a source after validation but before a page executes (`leaf-draft/context-acceptance/brief.md:12`). The included proof says PreToolUse Bash does not fire for these injected commands (`slots/proof-C.md:66`; `leaf-draft/context-acceptance/design.md:28`). Fix: name the actual hook matcher and a proven validation/dispatch synchronization point for the scratch mutation. Require evidence that validation passed before growth and that the subsequent real page failed. A Bash-hook append or an arbitrary sleep cannot establish that sequence.

F8. The fresh-project input set is unspecified despite the promise that nothing further is needed (`leaf-draft/context-acceptance/design.md:54`; `readiness.yaml:1`). The criterion calls for an actual local-business data-extraction-prep run (`brief.md:14`), not a pager-only fixture. Fix: name the ready project inputs and their source, the preparatory steps inside this leaf, and the local outputs/checks that establish this route passed. Keep the existing no-Google/no-deploy bounds. Synthetic inputs are acceptable for a diagnostic run, but cannot replace the contracted fresh-project acceptance.

F9. The chain has consumers but no named blocking spine or stage table. The pager's output feeds the delivery checker and the batch helper; the acceptance brief explicitly consumes those outputs (`leaf-draft/context-acceptance/brief.md:6`; `delivery-live-check/brief.md:6`; `batch-size-fit/brief.md:6`). A generic future run/check pair and saved transcripts do not define the replay contract (`context-acceptance/design.md:97`). Fix: name the spine command and its real builder/render/pager, batch-fit, transcript-reader and completion stages. Put replayed model output from a real recorded run through the actual consumers in their blocking checks. Give each stage-owning leaf a criterion accepting its stage and removing obsolete stand-ins. Keep the live installed-host cases as acceptance, and make the replay command usable without a live model call at merge. This is required by `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md:14` and the chain audit in `assets/shapes.md`.
