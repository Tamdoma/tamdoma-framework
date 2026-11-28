# U5 remainder: composer capture staging

## 1. Goal
Correct the composer recorder's missing fixture inputs, so criterion 5 can be re-recorded. Do not launch a paid session in this brief.

## 2. Acceptance
At base the real composer run exited 1 (check-u5-capture-composer-1795640516057-705304.log). Its fixture-only transcript archived as u5-failed-composer-transcript.jsonl says MISSING_INPUT. Reproduce that missing path for free with the real consumer build. After the fix prove for free that every handoff input now exists inside the disposable fixture consumer before any paid re-launch.

## 3. Read first
Read .claude/hooks/tests/fixtures/declared-surfaces/scripts/capture.ts stageComposer, .claude/workflow/scripts/lib/context-acceptance-consumer.ts and consumer-exclusions.ts. Compare the image-slot capture seedPack pattern. Read /home/ivan/.pi/agent/skills/implement-issue/ponytail.md.

## 4. Scope
Only the declared-surfaces capture driver. The archive deliberately excludes .claude/hooks/tests/fixtures. Stage the fixture family's actual composer inputs explicitly in its consumer, not by widening that archive or reading real business data. Use an existing real consumer build and its clean disposal to show input paths resolve without launching Claude. Fix only other definite pre-session input refusals shown by inspecting the actual composer route and its inputs. Worker creation commit: 60f496ca7aaa6a00196123d59dfcae32f9f1653d. No shared resource with cheap proof, uses dedicated trusted consumer-declared-surfaces.

## 5. Do not
Never launch a paid session, change any replay expectation, hand-patch recordings, or stash. Return any needed scope change with evidence. If needed, commit WIP and soft-reset to the creation commit when consolidating the scoped fix and its citation.

## 6. Steps
Reproduce absent inputs with the existing consumer builder. Fix staging at stageComposer (mirror other proof drivers). Commit scoped change. Repeat free input validation and report the green evidence. No additional durable runner or test.

## 7. Commands
Keep free preflight output through akrogon run-check --name ccp-composer-preflight-before or ccp-composer-preflight-after. Cite logs and exact commands. Use a local temporary script or source evaluation as needed to invoke actual stage setup without the paid boundary.

## 8. Report
Return commit, changed files and reasons, tests run and results, limitations, and unverified criteria. Commit needs Test-Change: .claude/hooks/tests/fixtures/declared-surfaces/scripts/capture.ts criterion 5, original composer capture MISSING_INPUT because the consumer archive excludes the fixture paths; stage them explicitly before dispatch.
