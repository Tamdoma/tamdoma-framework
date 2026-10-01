# Grant round, slot B

Generated outputs are leaving the business root. This round settles permission to update the operator's facts and copy the supplied media. Default denial remains in every phase, setup may create only missing blank templates, and the grant changes neither workspace selection nor phase. The report's transfer includes text, 45 photos and a video, so a Write/Edit-only grant is insufficient (`INTAKE.md:25,38`).

### 1 · What creates the grant and proves it came from the operator?

Use a dedicated whole-prompt control received through the runtime's UserPromptSubmit event. Do not infer authorization from ordinary prose, client files, a checkpoint APPROVE, Skill arguments or an agent-written flag. The runtime event establishes submitted-user-message origin under normal tool operation. It does not establish a separate OS identity or prove that a human physically typed the message.

Research: operator + better-than-training · `INTAKE.md:38`; `.claude/settings.json:63-72`; `.claude/hooks/userprompt/userprompt-controls.ts:87-112,154-176,308-322`; [Anthropic UserPromptSubmit input](https://code.claude.com/docs/en/hooks#userpromptsubmit-input), read 2026-10-01 · existing checkpoint replies match whole prompts, while override regexes can match embedded lines · accept a complete structured control, not a token found inside pasted material.

- **1a (recommended within the existing hook boundary)** UserPromptSubmit creates the grant after validating the complete control and live phase. Store it in a dedicated root control record, proposed `.spec/orchestrator/.business-write-grants.json`, keyed by runtime session identity. Deny all agent Write/Edit changes to that record before the generic orchestrator-owned allow branch. Deny recognized Bash writes, copies, renames and removals affecting the record or its containing directory, and direct tool-driven invocation of the grant-minting hook/helper. A business grant never authorizes modifying its authority record. Cost: explicit record protection and session plumbing in both write and Bash adapters.
- **1b** Require authority resistant to arbitrary code running as the agent's OS user. Use an approval/storage boundary the agent cannot write or impersonate, such as a separately privileged approval service with operator authentication. Cost: a new external authority and identity setup. An ordinary local file, hidden path, environment variable or same-user file permission cannot provide this guarantee. Settle this stronger requirement before selecting architecture.
- **1c** Use a typed grant command instead of a prompt control. Cost: a trusted command-event handler and real installed-runtime dispatch proof. Model-initiated Skill calls must not mint permission. This does not independently solve writable grant storage.

Exact accepted prompt form for 1a, shown for the reported transfer:

```text
BUSINESS WRITE GRANT
{
  "destinations": [
    ".spec/shared/business/info.md",
    ".spec/shared/business/usp.md",
    ".spec/shared/business/services/",
    ".spec/shared/business/goals/",
    ".spec/shared/business/team/overview.md",
    ".spec/shared/business/media/photos/"
  ],
  "operations": ["create", "update", "copy"],
  "copy_from": ".spec/shared/business/from-client/",
  "task": "Use client-info.md to populate the selected structured files and copy the supplied 45 photos and video into media/photos. Preserve the originals."
}
```

The control word and JSON schema are a literal command interface. JSON field order and whitespace are immaterial. Reject extra surrounding prose, quoted/fenced examples, unknown operations and out-of-root destinations. Paths are illustrative selections, not a new business layout: if the consumer uses `business/info.md`, select that actual path instead. The task tells the model what to do but does not enlarge the enumerated permissions. Session, repo, workspace and phase occurrence come from runtime/current state, never from claimed identity in the prompt.

Put grant handling before checkpoint/control handlers that can consume the prompt, and invalidate the prior turn's grant before any early dispatch return (`userprompt-controls.ts:288-296`). Malformed controls produce an explicit rejection and no grant.

Pitfalls: Current hook state is under a workspace orchestrator path (`.claude/hooks/infrastructure/hook-state-core.ts:190-191`), and that path is allowed early by `.claude/hooks/validation/validate-orchestrator-work.ts:297-310`. Adding a field there without protection is forgeable. A separate protected file fixes ordinary tool-write forgery only when its protection is actually enforced. Textual Bash checks do not establish isolation from arbitrary same-user code (`.claude/hooks/validation/classify-spec-bash-mutation.ts:1040-1043`). Do not describe 1a as satisfying 1b.

### 2 · Which paths and operations should permission cover?

Use selected destinations rather than the whole business root. Directory selections cover their descendants, file selections only that file. The raw `from-client` material remains a read source, including for media copies. Preserve it rather than implementing destructive `mv` merely because the report says “moved.”

Research: operator + better-than-training · `INTAKE.md:25`; `.claude/hooks/validation/validate-orchestrator-work.ts:115-127,310-318`; `.claude/hooks/validation/classify-spec-bash-mutation.ts:556-598,1011-1032`; `.claude/hooks/infrastructure/paths.ts:48-60,84-98`, read 2026-10-01 · business is shared across workspaces and today's copy classification does not retain sufficient source authorization · the permission must cover binary copy explicitly while retaining source and destination boundaries.

- **2a (recommended)** Main-session create/update via canonical Write/Edit, plus a narrow Bash `cp` form for regular source files under `copy_from` to selected destinations. Permit `cp -- <literal-source> <literal-destination-file>` or explicit multiple source operands into a selected destination directory. Resolve every resulting destination filename before admission. Permit creation of missing destination directories only for the selected copy path, through a separately recognized literal `mkdir --parents -- <destination>` form. No arbitrary Bash write window, shell expansion, recursive copy, compound commands or additional copy flags.
- **2b** Route binary transfers through one dedicated copy runner that performs the same checks immediately before file operations. Cost: another entry point, but it can own directory creation, source inventory and collision handling together. The runner consumes existing permission and cannot mint or extend it. This option is preferable if safe command/path handling cannot be made sufficient for 2a.
- **2c** Grant the whole root or destructive operations. Cost: broader authority over unrelated facts, source deletion and collision handling. Require an explicit further decision for rename/delete; neither is needed to satisfy the reported transfer.

For 2a, Write/Edit may create or update the selected fact files, including filling existing blank templates. Binary copies must preserve source bytes and filenames. Refuse a differing existing destination unless the control explicitly includes a separate `replace-copy` operation. Identical existing bytes may be treated as a no-op. Check source and destination containment after path resolution, reject symlink traversal and prefix lookalikes, and derive the actual destination of a directory-target copy. `cp` into a directory cannot be authorized solely by inspecting the literal directory operand. Current `copyMoveTargets` ordinarily returns only the final operand (`classify-spec-bash-mutation.ts:587-598`), so this needs behavioral coverage.

This covers all 46 media files through explicit operands, including the video, without text serialization of binaries. Text comes from `client-info.md` through ordinary Read plus selected Write/Edit. Read access is not converted into delete permission. A grant does not exempt a business-filling Skill from user-phase-gate: the initial transfer is performed by the main session's tools, keeping the separate dispatch rule unchanged (`.claude/hooks/infrastructure/enforcement/rules/user-phase-gate.ts:23-48`).

Pitfalls: Apply the same default-deny/grant decision to recognized Bash redirection, tee, copy and move, not just Write/Edit. Keep spec schema validation and unrelated enforcement. Do not authorize schema-bound Markdown copying by bypassing existing schema checks (`classify-spec-bash-mutation.ts:1011-1023`). Other sessions and subagents do not inherit the main session's grant.

### 3 · When should permission end, including failures and resume?

Permission belongs to one transfer turn, not to an indefinitely parked workspace. The grant must expire from its validation predicates even when cleanup did not run.

Research: better-than-training · `.claude/hooks/infrastructure/phase-actor.ts:85-94` exposes phase occurrence via `phaseEnteredAt`; existing timestamped override checks at `.claude/hooks/infrastructure/hook-state-gates.ts:77-101`; current hook registrations at `.claude/settings.json:136-190`; [Anthropic SessionStart](https://code.claude.com/docs/en/hooks#sessionstart), read 2026-10-01 · a resumed conversation can retain session identity, and the project has no Stop/SessionStart cleanup registration today · session ID alone does not prevent resumed permission.

- **3a (recommended)** One turn, with a proposed fixed 15-minute maximum and explicit `BUSINESS WRITE REVOKE` control. Bind the record to canonical repo identity, runtime session and launch occurrence, current granting turn, workspace, blueprint, phase index and phase-entered timestamp. Clear on Stop, next UserPromptSubmit, SessionEnd and SessionStart/resume. Reject mismatched or expired records at every protected operation. Stop/SessionStart/SessionEnd handlers must be added; they do not exist merely because the record has timestamps.
- **3b** Explicit begin/end permission across turns with a fixed timeout. Cost: the permission remains active while the operator discusses other work, requires visible outstanding permission and more concurrency/resume rules. Resume still requires a fresh operator grant.

A refused or failed protected transfer operation revokes 3a immediately. Do not revoke for unrelated harmless reads or an unrelated tool failure. Stop/error/cancel handling should clear permission where the runtime supplies an event. Abrupt process death cannot guarantee cleanup; launch-bound validity, resume invalidation and expiry must prevent reuse. SessionStart may run asynchronously, so protected tool admission must require the current launch's initialized authority state rather than relying solely on later cleanup finishing. A resumed session starts denied even if its old session ID matches.

If some writes succeeded before a failure, preserve those writes and the client originals, report completed and unfinished destinations, and require a new grant to continue. No automatic rollback, hidden retry permission or blanket restoration is implied. A permission grant is not a transaction over 46 media files and multiple fact files.

Pitfalls: A 15-minute limit is a proposed operator choice, not a discovered current default. It may require renewal for a long transfer. Re-entering the same phase name must not resurrect a grant. Revocation before every prompt handler matters because completion notices and checkpoint controls can return early (`userprompt-controls.ts:288-295`).

### 4 · May the operator grant access only during info-gathering or during any phase?

The report distinguishes default denial everywhere from explicit permission during info-gathering. The settled removal of generated outputs removes the original need for producer exceptions. Broader operator permission is still a separate choice.

Research: operator + better-than-training · `INTAKE.md:38`; supplied owners carry; `.claude/hooks/infrastructure/phase-actor.ts:741-769`; `.claude/workspaces/website/blueprints/local-business-website.md:15-18`, read 2026-10-01 · the existing actor rule is broader than a named phase, while the report explicitly names info-gathering · require resolved phase identity, not merely actor user or a numeric index.

- **4a (recommended)** Create and use grants only while the selected blueprint resolves the current phase to `info-gathering` with actor `user`. Match the effective phase, not an assumed index of 1. Missing, malformed, unavailable and invalid-selection state deny. A grant becomes unusable as soon as that phase occurrence changes.
- **4b** Allow an explicit grant in any resolved phase while retaining default denial everywhere. Cost: reopen the report's info-gathering restriction and allow correction of operator facts later in the workflow. Keep the same narrow destinations, session and lifetime limits. This does not reinstate producer exceptions.

Pitfalls: “Any user phase” also includes reviews unrelated to business intake. A parked or absent selection cannot satisfy 4a. The blank-template setup exception remains missing-only and cannot be used to replace populated facts or to mint a grant. Neither option advances the workflow, alters actor semantics or modifies the sentinel.

Reply `1a 2a 3a 4a`, or give numbered free-text answers.

## Challenge check

The strongest challenge is authority: a runtime-submitted control plus protected record prevents specified normal tool routes from forging permission, but unrestricted same-user code is a stronger boundary. Choose 1b if that stronger guarantee is required. The second challenge is media handling: direct `cp` keeps fewer moving parts, but choose 2b if actual containment/collision checks cannot be proven around the admitted command form.

Before handoff, prove one real runtime grant, selected Write and Edit, and byte-identical copying of the reported media classes on a disposable fixture. Prove no-grant denial in all phases, out-of-scope/source deletion/record forgery denial, cross-session denial, expiry and same-session resume rejection, and unchanged workspace/phase. Hook-only fixtures cannot prove UserPromptSubmit dispatch. This round proposes the mechanism and checks; it does not claim those probes ran.
