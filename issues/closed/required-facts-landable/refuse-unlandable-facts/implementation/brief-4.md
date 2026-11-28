## 1. Goal

Wave 1 of check.fix, U4. Repair only F1 (C1): the real prep writer must refuse the required fact that its read-only editorial-direction CLI refuses, before the writer publishes anything.

## 2. Numbered acceptance criteria

1. Writer on the existing site-2 fixture with North Fulton valid on only one planned page exits 1 and names site, direction file, fact index and noun with DIRECTION_UNLANDABLE_FACT/operator guidance. Briefs, assignments and content-handoffs remain absent. The author added the red-first case in the creation commit; it failed with exit 0 and an emitted handoff.
2. Both callers execute one universal fact validator/diagnostic. Keep gate args, affected-site scope, read-only operation, other validation, output, noun semantics and optional input rules unchanged. Preserve successful writer output (including byte baseline) and forecast output.

## 3. Read first

`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`; under .claude/skills/write-satellite-content, scripts/check-editorial-direction.ts, prepare-briefs.ts (plannedDirectionPages, planRun, main), page-brief.ts, forecast-content.ts, test/direction-gate.test.ts and subroutines/phases/prep.md. Preserve the existing plan-then-apply pattern and refusal before apply.

## 4. Change list and needed interfaces

Own only scripts/check-editorial-direction.ts, prepare-briefs.ts, page-brief.ts and subroutines/phases/prep.md under the skill. Worktree /home/ivan/.akrogon/worktrees/framework/refuse-unlandable-facts-u4, creation commit ab01f5414a730f63970f5b222643bbc7952421f4. Prerequisite is the author's test commit, no parallel dependencies.

Extract the existing per-site scan and its exact noun diagnostic to a small pure helper beside pageBriefAllowlist taking site, existing facts, projected inputs, planned pages and topic facts. Reuse it in the gate after existing loaders and in prep on its already-loaded SiteInputs and topic facts. Share the projection that starts with every sitemap page and overlays selected fields from resolveSiteIdeas. In prep use its already-computed resolution (null for no cycle / first build); in the gate keep the existing read-only resolver call with dilutor choices filtered out. Exclude dilutor-choice briefs in the shared projection. Do not run resolveSiteIdeas twice in the writer. Keep full per-site fact diagnostics in prep's computed plan (or equivalently report from the read-only computation without applying); main must exit before its first write, ledger update, prune, or batch action. Keep forecast read-only with existing output contract; no CLI switch. Keep the first-word scanner API as is, and keep all noun sources unchanged. In prep.md document that the writer also refuses before writing; keep the preflight and completion gate instructions.

## 5. Do-not, reasons and exceptions

No tests, forecast CLI changes, launcher changes, credentials, paid/live runs, allowlist broadening, auto-editing of config, or phase moves. This fix enforces only the handed-over required-fact refusal, not unrelated direction checks. The gate does not call prep's apply path or planRun. Do not add a circular import or reread writer inputs. Return an actual interface/scope mismatch for A to resolve; only a revised brief may expand scope. Never git stash because worktrees share it. For base comparison use a second worktree. If you must set aside work, make a WIP commit and soft-reset to the creation commit to return one unit commit. Keep the guard at the write boundary so all real writer callers are covered.

## 6. Ordered steps

1. Extract the scan and diagnostic, wire the read-only gate unchanged.
2. Add enforcement in the writer with the same input projection and update prep.md.
3. Run the targeted tests, review and commit only owned paths. Advisory: four files, about 20 turns.

## 7. Commands

Install under shared lock: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`. Targeted command: `akrogon run-check --name required-facts-writer-u4 -- bun test --isolate ./.claude/skills/write-satellite-content/test/direction-gate.test.ts ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts ./.claude/skills/write-satellite-content/test/direction-instructions.test.ts`. Do not run akrogon verify. Read any cited check log using akrogon log. If target check fails from outside the diff or current proof goes red unexpectedly, report the actual cause and log to A.

## 8. Done-when, evidence and report

Return the commit plus the output record for the targeted pass and what remains, using these four contents. No test changes.

Changed files and reasons:
Tests run:
Known limitations:
Unverified criteria:
