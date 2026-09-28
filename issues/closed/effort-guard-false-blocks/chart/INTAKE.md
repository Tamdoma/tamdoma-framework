# Intake: effort-guard-false-blocks

## Scope
The effort dispatch guard stops blocking valid framework Skill dispatches. Covers #67 and #71 (host-version-unknown on every dispatch) and #86 (effort flags from sync-fork completion and reconcile re-flag), split from #85 on 2026-09-28. #85 is not owned here: it stays whole for a future anonymizer chart, and is kept below as reference only. Its `logs/dev/` item is off route (operator-owned consumer fix).

## Provenance
- GitHub: Tamdoma/tamdoma-framework#67
- GitHub: Tamdoma/tamdoma-framework#71
- GitHub: Tamdoma/tamdoma-framework#86
- Operator: 2026-09-28, report-scope 1a: #86 split from #85
- Operator: 2026-09-27, "Let's go" on chart F2 (#67/#71/#85 effort guard)

## Source: Tamdoma/tamdoma-framework#67
# pretool-skill effort guard blocks every skill dispatch with host-version-unknown on Claude Code 2.1.281

Source: Tamdoma/tamdoma-framework#67
URL: https://github.com/Tamdoma/tamdoma-framework/issues/67

Unverified intake.

## Observation
The `pretool-skill` effort guard blocks every framework skill dispatch with:

```
[tamdoma][BLOCK][host-version-unknown] no attributable transcript entry for this tool call — restart the Claude Code session
```

`findRunningVersion` in `.claude/hooks/infrastructure/transcript-host.ts` polls the transcript file named by `transcript_path` in the hook's stdin for up to 3s, looking for the assistant entry that holds the current `tool_use_id`. The reporter says the host writes that entry only after PreToolUse hooks return.

Evidence from session `cd0a10a5-f05a-4254-95a0-5c04fb64ad52` on 2026-09-24:
- The transcript has the assistant entry for `toolu_019TetzjKZs8K2XJVmzWBjUa` (Skill `admin-bootstrap-operator-ds`). Its `sessionId` matches, `version` is `2.1.281` and `timestamp` is `2026-09-24T07:56:55.039Z`.
- `effort-guard-decisions.jsonl` records the block at `2026-09-24T07:56:58.097Z`, right after the guard's 3s poll budget ran out.

## Location
`.claude/hooks/pretool/pretool-skill.ts` (effort dispatch guard) → `.claude/hooks/infrastructure/transcript-host.ts` `findRunningVersion`; Claude Code 2.1.281; framework release 44612466.

## Reproduction
Invoke any framework skill through the Skill lane with a handoff path, for example `Skill(admin-bootstrap-operator-ds, <handoff.json>)`. Happens every time. Reproduced in two separate sessions (`32d97aa0-fee5-483d-ad0c-1fda6a315b50` and `cd0a10a5-f05a-4254-95a0-5c04fb64ad52`). The suggested "restart the Claude Code session" does not clear it, and neither does `claude --continue`.

## Expected behavior
The guard resolves the running host version (2.1.281) and lets the dispatch through when all other checks pass.

## Urgency
High. All framework skill dispatch is blocked, and a satellite-network blueprint is stalled before its human gate as a result. There is no known workaround short of changing the hook locally.

## Source: Tamdoma/tamdoma-framework#71
# Effort dispatch guard blocks every framework Skill with host-version-unknown: transcript entry is not on disk when PreToolUse runs

Source: Tamdoma/tamdoma-framework#71
URL: https://github.com/Tamdoma/tamdoma-framework/issues/71

Unverified intake.

## Observation
After updating a consumer repo to framework release 44612466e, every framework Skill dispatch is blocked by the PreToolUse skill hook:

`[tamdoma][BLOCK][host-version-unknown] no attributable transcript entry for this tool call — restart the Claude Code session`

The guard (`.claude/hooks/pretool/pretool-skill.ts` → `findRunningVersion` in `.claude/hooks/infrastructure/transcript-host.ts`) polls the session transcript for up to 3000 ms for the assistant entry that holds the call's `tool_use_id`. The entry is not on disk during that window. Checked afterwards, the same entry is present with the right `sessionId` and `"version":"2.1.281"` (above `HOST_VERSION_FLOOR` 2.1.280).

Timing from one attempt:
- The transcript entry's timestamp is `20:14:22.522Z` (tool_use `toolu_01D8LDCSLDfxEWquS8omLHWL`).
- The guard's block is recorded in `effort-guard-decisions.jsonl` at `20:14:25.698Z`, after its full 3 s wait.

The Claude Code host appears to write the assistant transcript entry only after the PreToolUse hook returns, so no wait length can find it. A restart, which the block message suggests, would not change that ordering.

## Location
- Hooks: `.claude/hooks/pretool/pretool-skill.ts` (effort dispatch guard), `.claude/hooks/infrastructure/transcript-host.ts`, `.claude/hooks/infrastructure/effort-guard.ts`.
- Host: Claude Code 2.1.281, Linux.
- Consumer: satellite-network blueprint, phase network-provider-discovery (skill `arch-discover-providers`, pinned `claude-opus-5-5` / medium).

## Reproduction
1. Install framework release 44612466e (`bun run framework:update`).
2. In a running Claude Code 2.1.281 session, dispatch any framework skill through the Skill tool with a valid handoff.
3. The hook blocks with `host-version-unknown`. This happened 2 of 2 attempts, both with the Skill call alone and alongside another tool call. The session had been compacted earlier; it is unconfirmed whether a fresh session behaves differently.

## Expected behavior
A dispatch from a host at or above `HOST_VERSION_FLOOR` passes the guard. Alternatively, the guard resolves the running version from a source that exists when PreToolUse runs, instead of the not-yet-written transcript entry.

## Urgency
This blocks all framework skill dispatches after the update, so blueprint work halts. The only workaround is editing the local hook, which adds local drift from the release.

## Reference (not owned here): Tamdoma/tamdoma-framework#85
# dev-anonymize-dom fails or silently breaks layout on all 10 dev-build-astro satellite builds; effort guard blocks dispatch after synchronous fork completion

Source: Tamdoma/tamdoma-framework#85
URL: https://github.com/Tamdoma/tamdoma-framework/issues/85

Unverified intake.

## Observation
`dev-anonymize-dom` could not produce a correct anonymized dist for any of the 10 satellite builds made by `dev-build-astro` (network `my-aesthetic-doctor-2026-q3`, 2026-09-26). The operator patched the skill locally (uncommitted; 69/69 skill tests pass) to finish the phase. Reported behaviours before the patch:

1. The asset directory name is hardcoded to `_astro`, but the `dev-build-astro` config template (`kit/pattern-astro-config-template.mjs`) sets `build.assets: '_assets'`. `hash-asset-filenames.ts` crashed with a raw ENOENT instead of a typed halt, so no `anonymizer-failure.json` was written, the dist was not quarantined, and passes 1-2 had already mutated it in place.
2. The strip pass removes `data-astro-cid-*` attributes from HTML but leaves `[data-astro-cid-x]` selectors in external and inline CSS. Scoped styles were silently orphaned on 4 sites: mobile nav drawers and overlays, a visible form honeypot field, and focus rings. The verifier still reported `astro_references_absent: true` and status `ok`.
3. The class hasher halted with `JS_AMBIGUOUS_CLASS_CONSTRUCTION` on minifier output: static template literals (``classList.remove(`x`)``), `classList.replace`, and the `toggle(cls, force)` flag.
4. It also halted on selectors that name no class: ``querySelector(`[data-error-for="${id}"]`)``, `querySelectorAll(e)` where `e` is a const selector string, and `closest('a')`.
5. Tailwind Typography `[class~=not-prose]` attribute selectors were not renamed along with the `not-prose` class. Prose styles leaked into figures (one site's page was 73px taller), with every verifier check green.

Also observed in the hooks:
- The effort guard records `unverified` / `incomplete-transcript` (source `early-stop`) for forked skills that complete synchronously. The resulting `effort_failures` entry blocks every later Skill dispatch.
- `effort-evidence-reconcile.ts` re-flagged an older, finished dispatch (`design-create-compositions`, site-7 compositions prep) whose transcript was truncated. That new failure blocked all dispatch until it was cleared manually.
- Handoff `log_path` under `logs/dev/` is rejected by the write hook ("Unknown agent dev"); only `logs/development/` is accepted.

Items 2 and 5 were found only by comparing the rendered layout and computed styles of every page before and after anonymizing.

## Location
- `.claude/skills/dev-anonymize-dom/scripts/`: `hash-asset-filenames.ts`, `strip-generator-fingerprints.ts`, `hash-css-classes.ts`, `re-salt-inner-content-hashes.ts`, `verify-post-anonymization.ts`
- Satellite-network blueprint phase `per-site-dom-anonymize`
- `.claude/hooks/infrastructure/effort-guard.ts` and `effort-evidence.ts`, and `.claude/hooks/scripts/effort-evidence-reconcile.ts`

## Reproduction
1. Build a satellite site with `dev-build-astro`, using the kit config with `build.assets: '_assets'`, a scoped `<style>` in a component, a minified inline script, and Tailwind Typography.
2. Run `dev-anonymize-dom` with the full pipeline.

Frequency: all 10 sites were affected by at least one item. For the guard, dispatch several forked skills in one message; any fork that completes synchronously produced the blocking flag. This happened 3 times in one session.

## Expected behavior
- The anonymizer handles the output of the framework's own build template.
- Scoped styles keep applying after the strip.
- Safe static or classless selectors do not halt.
- Any residual Astro scope selector or visual change fails verification instead of passing.
- Finished skill runs do not leave effort flags that block unrelated dispatches.

## Urgency
This blocks the `per-site-dom-anonymize` phase for every satellite network built with `dev-build-astro`. Worse, a run can report `ok` while shipping visibly broken pages. Workaround: the operator's local patch to the anonymizer, plus manually clearing the stale `effort_failures` entries.

## Source: Tamdoma/tamdoma-framework#86
# Effort evidence flags block unrelated Skill dispatches after synchronous fork completion and after reconcile of a finished dispatch

Source: Tamdoma/tamdoma-framework#86
URL: https://github.com/Tamdoma/tamdoma-framework/issues/86

Unverified intake.

Split from Tamdoma/tamdoma-framework#85, which keeps its anonymizer items 1-5.

## Observation
From #85, verbatim:

- The effort guard records `unverified` / `incomplete-transcript` (source `early-stop`) for forked skills that complete synchronously. The resulting `effort_failures` entry blocks every later Skill dispatch.
- `effort-evidence-reconcile.ts` re-flagged an older, finished dispatch (`design-create-compositions`, site-7 compositions prep) whose transcript was truncated. That new failure blocked all dispatch until it was cleared manually.

## Location
`.claude/hooks/infrastructure/effort-guard.ts` and `effort-evidence.ts`, and `.claude/hooks/scripts/effort-evidence-reconcile.ts`. Framework release 44612466e.

## Reproduction
Dispatch several forked skills in one message; any fork that completes synchronously produced the blocking flag. This happened 3 times in one session.

## Expected behavior
Finished skill runs do not leave effort flags that block unrelated dispatches.

## Urgency
Blocks all Skill dispatch until the stale `effort_failures` entries are cleared manually.

## Agent findings
- Framework checkout is 41 commits behind origin/main with uncommitted operator changes. Code citations use origin/main d0e9191a4.
- The guard shipped with leaf effort-dispatch-guard (merged 2026-09-23, commits 60c6d09b9, 8c631172d).
