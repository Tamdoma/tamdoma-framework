# Review A: effort-dispatch-guard

Base: `e0deac18aea800087cf1519a89e6496379fc2d34` (opus-effort-pins). Reviewed head: `d17c51460`. Debate: no (no positions/rebuttals expected).

## Verification evidence

- `bun run hooks:parity` (AKROGON_BASE set): 17/17 pass.
- `bun run contracts:verify`: `contracts: ok` (pre-existing warnings only).
- `bun run hooks:typecheck`: clean.
- `bun run hooks:verify`: full chain green (typecheck, selftest, parity, library + mojibake scans, image-prop fixtures; ~1700 assertions, 0 fail). Regenerates `context-loading-coverage.md` as unrelated drift; reverted, worktree clean.
- Targeted: effort-guard + transcript-host + effort-evidence + effort-failures 102/102; pretool-skill + subagent-stop-completion + posttool-skill + slot-dispatch 74/74.
- `effort-preflight.ts --transcript --session-id --tool-use-id` on a fixture: prints `env_override`, `caps`, `available_models`, `unreadable_sources`, `running_version`, `installed_version`, `floor: 2.1.280`, exit 0 (AC6).
- Live artifacts present: `.temp/effort-dispatch-guard/live-run.json` `pass: true`, four runs matched by session_id (AC8).
- `git diff -- .claude/settings.json`: empty (AC9).
- `bun run lint`: 8 errors, all in files/lines untouched by this diff (pre-existing at base); new files contribute only fixable style warnings.
- AREA.md path check: `.claude/hooks/AREA.md` and `.claude/workflow/AREA.md` unchanged by the diff; all named paths exist (the three grep misses are a `<module>` pattern, a `tests/harness/` relative path that exists, and a runtime state file).

## Findings

### F1 (Fix): pinned positional skills never produce verifiable evidence

Brief line 14 / design N3-A: "Every framework dispatch then gets one evidence record with the effective model, effort and host version... Missing evidence is 'unverified', never a pass."

`expected_pin` is only ever stored for handoff dispatches: `storeExpectedPin` in `pretool-skill.ts` is gated on `invocation.handoffPath && invocation.handoff`, and the inline deferral in `posttool-skill.ts` only fires when a `skill_dispatches` record exists (created solely by `openDeclaredOutputAuthority`, also handoff-only).

Result for the 21 `argument-kind: positional` skills, all pinned `claude-opus-5-5` by opus-effort-pins:

- Inline positional dispatch: no dispatch record, no `pending_inline_completions` entry, no evidence record at all. The interval is never classified.
- Forked positional dispatch (`context: fork`, e.g. `admin-activate-partner`): `bindDispatchAgent` creates a dispatch under an empty window key with no `expected_pin`; `completeDispatch` records `unverified`/`missing-expected-pin` with `guarded=false`, so no `effort_failures` entry and no enforcement, forever.

So a real effort mismatch on any positional skill can never be detected post-launch, and the evidence stream accumulates permanently-unverifiable records. The plan note "completion only sees pin-less dispatches from pre-guard launches or legacy tests" is wrong: positional skills are pin-less at completion by construction.

Repro: dispatch `admin-project-status` (positional, pinned) inline in a scratch consumer; `effort-evidence.jsonl` gains no record. Or fork `admin-activate-partner`; the record is `unverified`/`missing-expected-pin` regardless of the transcript.

Fix direction: persist the launch-time pin for non-handoff dispatches too, e.g. write `pending_inline_completions[dispatch_id].expected` at pretool for inline skills (the design's Interfaces already put `expected` on that entry), and set `expected_pin` on the `bindDispatchAgent` record for forked positional skills.

### N1 (Nit): open inline interval can record a non-null end

`buildInlineEvidence` sets `interval.end` to `scanned.end ?? callerEnd`. When the transcript scan leaves the interval open but the caller passed `endToolUseId` (pretool reconcile path), the `unverified`/`interval-open` record carries a non-null end, contradicting the record's own semantics. Status is unaffected.

### N2 (Nit): launch-failure path now writes blocking effort failures

`posttool-failure-skill.ts` calls `completeDispatch` without `effortEvidence`; for a pinned dispatch this records `unverified`/`missing-evidence-input` with `guarded=true`, writing an `effort_failures` entry that blocks unrelated Skill spawns until re-run. Consistent with "unverified never a pass" but a blocking surface the design did not enumerate (a dispatch that never launched ran at no effort). Worth confirming intent.

### N3 (Nit): no literal `lane: script` test

AC4 lists "`lane: script` with assistant entries not treated as `no-model-request`". No test sets `lane`; functionally covered because `findInlineInterval` never inspects `lane` and "closed interval with assistant entries is never no-model-request" passes.

## Verdict

`fix` — F1 is a reproducible coverage hole against a binding design decision (N3-A) on ~21 pinned skills.

---

## Re-check after check.fix round 1 (head `b0e0313ae`)

Repair diff `d17c51460..b0e0313ae` inspected only.

- F1 resolved. `getSkillEffortPin` reads the pin via the registry; forked receipts bind `expected_pin`, `skill` and `tool_use_id`; inline deferral falls back to the frontmatter pin when no dispatch record exists. New tests cover forked positional verified/mismatch, sequential same-args re-dispatch (claimed record replaced so the new stop is not swallowed), positional re-run clearing, and inline positional deferral to verified.
- N1 resolved: `interval.end` now records `scanned.end` only; test updated.
- N3 resolved: literal `lane: script` test added.
- N2 unchanged (nit stands).
- Bonus fix in the same diff: `bindDispatchAgent` replaces a claimed record on re-dispatch, which also repairs same-handoff re-runs that previously could never complete; `isEffortFailureRerun` now normalizes both sides and tolerates a null invocation path.

Verification at `b0e0313ae`: `hooks:parity` 17/17, `contracts:verify` ok, `hooks:typecheck` clean, `hooks:verify` full chain green (1727 pass lines, 0 fail). The 3 `effort-failures` failures seen when running four test files in one `bun test` invocation reproduce identically at `d17c51460` — pre-existing cross-file temp-root pollution, not introduced by the repair.

No new defects introduced by the repair.

Re-check verdict: `ready`.

---

## Merge evidence

- Rebase target: `origin/main` `15e2c8d16`. Prior reviewed head: `d17c51460` (+ repair `b0e0313ae`). Resolved head: `dbde15c49`.
- Conflict: `.claude/hooks/checksums.json` only (generated file); resolved by regenerating after rebase. `git range-diff e0deac18a..d17c51460 15e2c8d16..8c631172d` shows checksums-only drift.
- Checks at rebased head (AKROGON_BASE=15e2c8d16): `hooks:parity` 17/17, `contracts:verify` ok (pre-existing warnings), `hooks:selftest` 1714/1714 across 109 files.
