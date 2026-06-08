# Seeded Issue

## User Intent Snapshot

The operator wants to provide an external-API secret (the Ahrefs key) once, in the obvious place, and have any skill leaf that needs it just work — with no environment ceremony (no `setx`, no PowerShell `$env:` sets, no shell-profile exports, no session restarts). Their stated expectation: dropping the key into a project `.env` file should be sufficient, because framework code runs under bun and bun auto-loads `.env`.

## Observed Symptom

A credential-bearing skill leaf that authenticates an external API call resolved its secret from the **ambient process environment** and issued the call through a **raw `curl` in a Bash subshell**. The Claude Code Bash tool runs a **non-interactive, non-login** shell, which sources neither `~/.bashrc` (interactive-only) nor `~/.bash_profile` (login-only); it inherits only the agent process's environment block. Consequently every operator-side attempt to supply the key failed to reach the subshell — a session-scoped shell variable, a persistent user-env set without a clean relaunch, and a profile export would each have been invisible — and the leaf halted with a missing-credential error even though the operator believed the key was set.

## Expected Behavior

A credential-bearing leaf should resolve its secret through the same path the rest of the framework already uses for secrets: `process.env`, which bun auto-populates from a project `.env` file. Placing `AHREFS_API_KEY=...` in a gitignored `.env` should make the key available to the leaf with no further ceremony, regardless of how the host shell was launched or whether the operator exported anything.

## Violated Intent

Credential resolution for external calls is meant to be a single, runtime-stable contract. The framework already honors this elsewhere: secrets are read via `process.env[...]` inside bun-run scripts, registered with a redaction helper, and missing values raise a structured `MISSING_ENV`-style halt. A leaf that instead reads the ambient environment and authenticates via raw `curl` breaks that contract — it depends on shell-inherited environment in a non-interactive subshell, an assumption the agent runtime does not reliably satisfy and which the operator cannot easily satisfy either.

## Why This Is Systemic

The failure is not in one audit file; it is in the boundary rule for *how skill leaves obtain external-API secrets at runtime*. Any leaf that (a) needs an API secret and (b) performs its authenticated call directly in a shell rather than through a bun script inherits the same brittleness. The same secret is consumed by a whole family of sibling leaves (the credentials/quota check plus every data-pull and competitor-discovery leaf), so the resolution contract — not the single call site — is what must change. The contrast with the working `process.env`-based resolver elsewhere in the codebase shows the systemic rule already exists; this class of leaf simply sits outside it.

## Broken Systemic Contract

The implicit contract "credential-bearing leaves resolve secrets from the ambient shell environment" is wrong for this runtime. The correct contract is: **external-API secrets are resolved from `process.env` inside a bun execution context (which loads `.env`), through the shared secret-resolution + redaction + missing-value-halt path — never from shell-inherited environment in a raw `curl` invocation.** Authenticated requests that today run as inline shell `curl` must instead run through a bun script so secret resolution and the `.env` load both apply.

## Scope Of The Problem

In scope (systemic):
- The credential-resolution contract for skill leaves that call external authenticated APIs.
- Moving such authenticated calls out of inline non-interactive-shell `curl` and into a bun execution path so `.env` loading and the shared secret resolver apply uniformly.
- Aligning the documented "read the key from the environment" instruction with the `.env`/`process.env` path the rest of the framework relies on, including the gitignore and `.env.example` convention the framework already ships.

Out of scope (local cleanup, explicitly excluded):
- Editing the one backlink-audit run that exposed this, or re-running that specific preflight.
- Any one-off operator workaround for a single machine (manual exports, per-session sets, restarts).

## Recommended Direction

Adopt a `.env`-first, bun-resolved credential contract for external-API leaves, mirroring the secret-resolution pattern already present in the codebase:

1. Resolve `AHREFS_API_KEY` (and sibling external-API secrets) via `process.env` inside a bun script, relying on bun's automatic `.env` load. Reuse the existing shared resolver + secret-redaction + structured missing-value halt rather than introducing a new mechanism.
2. Move the authenticated request itself (e.g. the Ahrefs v3 limits-and-usage check and the data-pull/competitor endpoints) into that bun script so it never depends on shell-inherited environment. Inline non-interactive-shell `curl` for authenticated calls is the anti-pattern to retire.
3. Make the `.env` convention first-class for these leaves: document `AHREFS_API_KEY` in a tracked `.env.example`, ensure `.env` is gitignored, and have the missing-credential halt point operators at the `.env` file rather than at shell exports.
4. Update the leaf documentation so the contract reads "resolved from `.env` via bun/`process.env`," eliminating the implication that ambient shell environment is the source.

## Acceptance Criteria

- An operator can place `AHREFS_API_KEY=...` in a gitignored project `.env`, run the affected blueprint preflight in API mode, and reach the credentials/quota check without any shell export, `setx`, or session restart.
- The authenticated external call resolves its secret through a bun/`process.env` path, not through shell-inherited environment in a raw `curl`.
- A missing key produces a structured halt that names `.env`/`AHREFS_API_KEY` as the remediation surface, and the secret value is never echoed into logs or worker output.
- The `.env` convention is documented (`.env.example` entry) and `.env` is gitignored.
- The fix is contract-level: all sibling external-API leaves that consume the same secret resolve it the same way.

## Constraints And Exclusions

- Do not introduce a bespoke secret loader; reuse the framework's existing `process.env`-based resolution and redaction path.
- Do not weaken redaction — secrets must remain registered/masked in any output.
- Do not make ambient-environment reads a silent fallback that re-hides the brittle path; `.env`/`process.env` is the canonical source.
- Exclude one-off local remediation and the specific run that surfaced the bug.

## Sanitized Evidence Summary

- A credential-bearing leaf resolved an external-API secret from the ambient shell environment and authenticated via raw `curl` in a non-interactive, non-login subshell that inherits only the agent process environment; operator-supplied environment did not reach the subshell, so the leaf halted as if the key were missing.
- The same codebase already resolves secrets via `process.env` (bun-loaded from `.env`) with shared redaction and a structured missing-value halt — demonstrating the correct contract that this class of leaf currently sits outside of.

## Grounding Anchors

- issues/config.yaml
- .claude/skills/test-audit-backlink-portfolio/subroutines/prep/ahrefs-credentials-doctor.md
- .claude/skills/test-audit-backlink-portfolio/SKILL.md
- .claude/skills/dev-cf-pages-deploy/scripts/libraries/env-resolver.ts
- .claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-anchors-pull.md
- .claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-backlinks-pull.md
- .claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-referring-domains-pull.md
- .claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-competitor-pull.md
- .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md

## Doc/Code Tensions

- `prep/ahrefs-credentials-doctor.md` step 4 documents the contract as "Read `AHREFS_API_KEY` from the environment" and step 5 performs the authenticated call inline (forcing a shell `curl`), with no mention of the bun/`.env`/`process.env` path. The live secret-resolution surface `dev-cf-pages-deploy/scripts/libraries/env-resolver.ts` resolves secrets via `process.env[...]` inside a bun script with `registerSecret` redaction and a `MISSING_ENV` halt. The doctor's documented "from the environment" diverges from this established `.env`/`process.env`-via-bun convention, which is the root of the operator-facing brittleness. (diverged)
