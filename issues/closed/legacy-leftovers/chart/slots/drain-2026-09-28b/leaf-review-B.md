## manual-gate-entry

- **F1. Criteria 2 and 5, owned surfaces.** Checkpoint approval is another phase-entry path. It advances and then deletes the old gate, so consecutive manual checkpoints need coverage (`.claude/hooks/infrastructure/hook-state-checkpoint.ts:233`, `:247`). The public exports also live outside the listed files (`.claude/hooks/infrastructure/hook-state.ts:121`). Replace criterion 2 with: “Every production phase-entry path uses the shared arming function, including posttool progression, explicit advance, blueprint entry with --at, and checkpoint approval advancing into another manual checkpoint. Apply arming within the existing progression transaction. Preserve completing-skill checkpoint behavior. Own hook-state.ts for the public export.” Add to criterion 5: “Approving the first of two consecutive manual checkpoints arms the second and preserves its pending-checkpoint state.”

## status-current-state

- **F2. Criteria 2 and 3.** Approval changes the network state, not each site's state (`.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts:214`, `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts:296`). The current nextAction receives only site state and audit status (`.claude/skills/cast-satellite-status-report/scripts/gather-network-state.ts:218`). Replace criterion 2 with: “Pass network identity and network lifecycle state into nextAction. An audited passing site awaiting network approval names the concrete /admin-satellite-approve command. Once the network is approved, it names the next applicable domain or deployment action even if the site's state remains audited. Current failures retain precedence.” Add to criterion 3: “An approved network containing an audited passing site does not ask for approval again.”

## prose-variance

- **F3. Criterion 1 grounding in Why.** The cited lines now implement link-payload checking. The variance calculation is at `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:859`. Replace the first Why sentence with: “checkLlmTic at audit-core.ts:859-865 strips the whole page and splits on punctuation, so navigation and footer text can enter the sentence-length calculation.”

## comparison-log

No disagreements.

## browser-jsconfig

No disagreements.

## unit-spec-yaml

- **F4. Criterion 2 and Why.** The existing missing-file error is `context-embed-spec-unreadable`, not `context-embed-spec-unreachable` (`.claude/hooks/infrastructure/enforcement/rules/context-embed.ts:124-129`). Replace criterion 2 with: “A hook test dispatches a unit writer with a bare YAML spec copied from the prep contract and passes context-embed. Malformed YAML blocks with a named error. A missing spec file still blocks context-embed-spec-unreadable.” Replace the old error name in Why with the same live name.

## page-map

- **F5. Criteria 1 and 2.** The proposed inputs do not cover the existing dynamic-route producer. Named template routes use getCollection and entry.slug, without importing each data file or requiring its route field (`.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md:173-175`, `:242-255`). Replace criterion 2 with: “Page assembly records route-to-source bindings for static pages and collection-generated dynamic pages. One deterministic writer builds .page-map.json from those bindings. Finalize installs the writer into the production build so every build refreshes the map. Post-build verification compares it with dist and checks any declared data-file route against the recorded route. Include a collection-based dynamic-route fixture without a top-level data route field.”
- **F6. Criteria 3 and 5, owned surfaces.** The caller supplies composition maps, not the project root or new map (`.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/coverage-core.ts:14`). The fixture runner only calls coverage, so it does not exercise the new producer or build gate (`.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts:64-65`). Add this exact architecture text: “Also own coverage-core.ts, verify-fixtures.ts and dev-build-astro/verification-gates.json. Pass the project map to the pairing reader. The fixture command invokes the real map writer and validator before coverage. Negative fixtures deliberately corrupt or omit entries after generation. Both consumers share route normalization and repository-relative source-path semantics.”

## changelog-links

- **F7. Criterion 1.** Returning the raw explicit input breaks inputs accepted by today's normalizer, including a full URL (`.claude/skills/cast-draft-changelog/scripts/derive-canonical.ts:51-54`). Replace criterion 1 with: “Normalize a supplied canonical_domain through normalizeHost and return that host before reading deploy hosts or SITE. Without an explicit value, preserve the current inference. Test both a bare hostname and an explicit HTTPS URL.”

## pitch-workers-dev

- **F8. Criterion 2 and Why.** There are not two pitch call sites. Line 520 belongs to satellite runSingleSiteDeploy. The pitch call is at line 702 (`.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts:482`, `:520`, `:698`). Replace criterion 2 with: “The pitch call in runPerPitchDeploy passes the target host class. Keep the satellite runSingleSiteDeploy call on its existing custom-domain behavior. A pitch workers.dev target whose first label differs from the worker name halts before any Cloudflare call.” Replace the Why claim about both pitch calls with: “The pitch call at deploy-core.ts:702-706 passes the workers.dev target as a custom domain.”
- **F9. Criterion 4.** The draft names no executable test command. The pitch tests live in `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts:14`. Replace criterion 4 with: “bun test .claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts and bun run test:migrate-deploy-workers:typecheck pass. Record both commands and exit codes.” The typecheck script exists at `package.json:97`.

## noindex-deploy

- **F10. Criterion 2, owned surfaces.** The evidence schema rejects new prep fields and page counts on skipped sitemap results (`.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json:63-77`, `:343-350`). Types also omit them (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts:272`, `:347`). Prep unconditionally claims a verified finalizer contract (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:345`). Add this exact architecture text: “Also own scripts/libraries/contracts.ts, data/deploy-log.schema.json and data/project-deploy.schema.json, with their affected fixtures and schema-version updates. Represent the all-noindex skip and page count in validated prep and bring-up evidence. Artifact authority must not claim a finalizer proof that was skipped.”
- **F11. Criteria 3 and 4.** SITEMAP_MISSING is a remote bring-up result. Prep instead rejects a stale finalizer pair with INVALID_CONFIG and the finalizer diagnostic (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:450-456`, `:780`). Replace the negative cases in criterion 4 with: “An indexable build with a missing or stale finalizer pair still fails prep with INVALID_CONFIG and its existing finalizer diagnostic. An indexable build whose remote sitemap roots both return 404 still fails bring-up with SITEMAP_MISSING. An empty dist never qualifies as all-noindex. The all-noindex bring-up fixture exercises the normal path through the offline harness, not the unconditional dry-run skip.” The current dry-run bypass is at `deploy-core.ts:1530`.

## step-commits

- **F12. Criteria 1, 2 and 5, owned surfaces.** Every parallel batch currently declares the same deliverable directory. Selecting changes below that directory can commit another active worker's files (`.claude/skills/_shared/scripts/batch-lane.ts:169-195`). Replace the output-path sentence in criterion 2 with: “Batch and repair handoffs declare their exact assigned output files in outputs. The commit function consumes that per-dispatch declaration, never the shared batch deliverable directory. Steps without declared outputs commit nothing.” Add to owned surfaces: “.claude/skills/_shared/scripts/batch-lane.ts and the affected handoff validation, producer fixtures and contracts.” Add to criterion 5: “Two actual generated batch handoffs share a parent directory but each commit contains only its assigned files, including when the other worker already has uncommitted output.”
- **F13. Criteria 2 and 5, owned surfaces.** The shared completion handler owns the dispatch claim and failure checks, but is omitted. Inline and deferred completions also arrive through pretool and reconciliation paths (`.claude/hooks/posttool/skill-completion.ts:87-155`, `.claude/hooks/pretool/pretool-skill.ts:130-143`, `.claude/hooks/scripts/effort-evidence-reconcile.ts:145-155`). Add this exact architecture text: “Own posttool/skill-completion.ts and its completion integration tests. Route commit execution through the shared claimed completion path so inline, forked, batch and repair completions use the same dispatch identity. Specify terminal failure behavior explicitly. Failed or killed workers must not receive a success-shaped done subject. Replayed completion and later phase closure must not commit the same completion twice. Add inline reconciliation and duplicate-delivery tests.”
- **F14. Criterion 3, owned surfaces.** Git commands allow 30 seconds while completion hooks have an eight-second host deadline. The host can kill the hook before its promised error appears (`.claude/hooks/infrastructure/git-ops.ts:95`, `.claude/settings.json:127`, `:147`, `:158`). Add this exact architecture text: “Own .claude/settings.json for affected hook budgets. Bound the entire commit transaction and contention retries within the host deadline, leaving time to report the command, exit status and stderr. Test timeout and contention exhaustion as visible failures.”

## remove-operator-bootstrap

No disagreements.
