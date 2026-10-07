# Intake: placeholder-scope

## Scope
The placeholder gate rejects genuinely unfinished content but accepts quoted customer copy such as "Coming Soon" and framework-owned runtime state.

One fork. Territory code M5 in the 2026-10-06 opening map (Stopsol build, release dbfc9b7db, framework HEAD 09f8b8047).

## Provenance
- GitHub: Tamdoma/tamdoma-framework#131
- Operator: 2026-10-06 chart-issues note "I just pulled a new series of issues that were found during the project build in a consumer repo. We need to consolidate and chart them all out." Split approved 2026-10-06.

## Source: Tamdoma/tamdoma-framework#131
# Placeholder deliverable mode makes a workspace's orchestrator state.md permanently unwritable when its phase log quotes client placeholder text

Source: Tamdoma/tamdoma-framework#131
URL: https://github.com/Tamdoma/tamdoma-framework/issues/131

Unverified intake.

## Observation
A workspace's own orchestrator runtime state file cannot be written once its phase log quotes client text that matches a semantic placeholder pattern.

In consumer `doctor-lanna`, workspace `seo` (blueprint `technical-seo-audit`) finished all 4 phases: `review_approved: true`, every post-deploy item verified live. Its `.spec/workspaces/seo/orchestrator/state.md` still carries `phase: seo-review` / `current_phase_index: 3` because every Write/Edit to it is blocked by the placeholder-completeness gate.

The sole trigger is one phase-log line recording an audit decision about a real client page:

```
`/specials/` is a pure placeholder (`website/src/pages/specials/index.astro`: TemplateHero "Specials Coming Soon!", no body). Added `noindex={true}` ...
```

`"Specials Coming Soon!"` is the quoted `<h1>` of the client's live page. It matches `/\bcoming soon\b/gi` (`.claude/hooks/validation/validate-placeholders.ts:84`).

Reproduced directly against the shipped validator at release `672f4ff37ac5609ca5c88cad311471a034a7631e`:

```
enforce: true
{"bracket":[],"semantic":["Coming Soon"],"htmlComment":[],"unapprovedDeferral":[]}
```

`shouldEnforcePlaceholders` (`validate-placeholders.ts:132-141`) returns true for every path containing `.spec/`, with a single hard-coded exemption for `.spec/schema.md`. A workspace orchestrator state file is therefore classified as an authored deliverable.

The Bash route is closed too: a nested-interpreter or heredoc write referencing `.spec/` is refused with `[tamdoma][BLOCK][spec-bash-write-unresolved]`. Canonical Write/Edit blocked by the placeholder gate, Bash blocked by the mutation classifier: there is no sanctioned way to advance or close the workspace.

Related: #12 reported the same catch-22 shape for `/.spec/schema.md`. It was resolved with a bare path exemption for that one file, so the general case — a `.spec/**` path that is framework-managed machinery rather than authored prose — is still in deliverable mode. The agent findings on #12 explicitly recommended against a bare path exemption for this reason.

## Location
Consumer project `doctor-lanna`. `.claude/hooks/validation/validate-placeholders.ts` (`shouldEnforcePlaceholders` at :132, semantic pattern list at :84), wired at `.claude/hooks/index.ts` via `runProfiledCheck('placeholders', ...)`. Blocked path: `.spec/workspaces/seo/orchestrator/state.md`. Bash route blocked by `classify-spec-bash-mutation.ts` (`spec-bash-write-unresolved`).

## Reproduction
1. In any workspace, write a phase-log entry that quotes client-site text containing a semantic placeholder phrase ("coming soon", "not yet implemented", "to be added") — e.g. a technical-SEO audit recording that a page is a stub and was noindexed.
2. Attempt any later Write or Edit to `.spec/workspaces/<ws>/orchestrator/state.md`.
3. Blocked by the placeholder gate, which scans the whole file and reports the quoted phrase.
4. Attempt the same write via a Bash heredoc or nested interpreter. Blocked by `spec-bash-write-unresolved`.

Frequency: every write to that file, permanently, from the moment the phrase lands in the log. Reproduced at release `672f4ff37`; the finding above was produced by calling the shipped `findPlaceholders` on the live file.

## Expected behavior
A workspace's orchestrator runtime state is framework-managed machinery, not an authored deliverable, and should not be in placeholder-deliverable mode — the same distinction the #12 agent findings proposed (classify derived/framework artifacts out of deliverable mode rather than exempting single paths).

Separately, the gate scans whole-file content, so a faithful historical record of placeholder-ish client text is indistinguishable from the author's own unfinished work. Quoted or fenced content, or content in an append-only phase log, should not count as the file's own incompleteness. The repo-wide browser policy already solves exactly this with ```historical / ```deprecated fenced-block escapes and a negation-context check (`default-browser-policy.ts:232-237`); the placeholder gate has no equivalent.

## Urgency
Terminal for the affected workspace: it cannot be advanced, completed or closed through any sanctioned path, and the failure is not recoverable by editing the offending line out — the line is a true record of the work. Because the gate blocks the state file, the workspace also keeps holding the root sentinel, which (per #106) blocks framework updates until the operator hand-edits `.spec/orchestrator/state.md`.

Workaround used: left the workspace's own state file untouched and recorded the closure in the root sentinel body instead, which loses the per-workspace completion record. `cp` from the scratchpad would also sidestep the gate, as in #12.

## Agent findings
- Probe: runtime state checked and quoted "Coming Soon" rejected (B P04).
- Existing families: FRAMEWORK_OWNED_FAMILIES / specPathFamily (validate-spec-path.ts:50-56, 386) (A).
- Permanent deadlock claim unproven: advance scripts are not the Write/Edit path (B X12).
- Cross-cutting: Stopsol's local framework patches target release dbfc9b7db and several conflict with HEAD; leaves are designed from HEAD, never ported from the Stopsol diff (A,B).
