# Planning Brief — env-secret-resolution

Seed: `issues/open/env-secret-resolution.md`

## User Intent Snapshot

- Requested change: Make external-API secrets (starting with `AHREFS_API_KEY`) resolvable by dropping the key into a project `.env` file, with no shell ceremony (`setx`, `$env:`, profile exports, or session restarts).
- Outcome sought: A credential-bearing skill leaf authenticates successfully when the key is present in `.env`, because the leaf reads `process.env` inside a bun execution context that auto-loads `.env`.
- Why this matters now: A backlink-audit credential leaf halted as "missing key" even though the operator had set the key, because the Claude Code Bash tool runs a non-interactive non-login shell that inherits only the agent process environment — operator-side shell exports never reached the subshell.
- Constraints and exclusions: Reuse the framework's existing `process.env`-based resolution and redaction pattern; do not weaken redaction; do not add an ambient-environment silent fallback; exclude one-off local remediation and the specific run that surfaced the bug.
- Decision trigger: The credential-resolution contract for external-API leaves is approved and the implementation scope (which leaves, which resolver placement, which verification mode) is settled.

## Scope

In scope (systemic):

- The credential-resolution contract for skill leaves that call external authenticated APIs.
- Extracting a **framework-shared** secret resolver + redaction + structured missing-key halt to a common location (likely `.claude/shared/`, a configured indexed scope), and refactoring `dev-cf-pages-deploy` to consume it so there is one resolver, not two.
- Converting **all six** `test-audit-backlink-portfolio` external-API leaves (`prep/ahrefs-credentials-doctor`, `data/ahrefs-anchors-pull`, `data/ahrefs-backlinks-pull`, `data/ahrefs-referring-domains-pull`, `data/ahrefs-competitor-pull`, `analysis/competitor-discovery`) from inline non-interactive-shell `curl` prose into a bun execution path so `.env` loading and the shared resolver apply uniformly.
- Aligning the documented "read the key from the environment" instruction with the `.env`/`process.env` path, including the gitignore and `.env.example` convention.

Out of scope:

- Editing or re-running the one backlink-audit run that exposed this.
- Any one-off operator workaround for a single machine (manual exports, per-session sets, restarts).

## Non-Goals

- No bespoke secret loader. No new secret mechanism that competes with the established `process.env` pattern.
- No weakening of secret redaction.
- No silent ambient-environment fallback that re-hides the brittle path.

## Deliverables

- A `.env`-first, bun-resolved credential contract for external-API leaves of `test-audit-backlink-portfolio`.
- A framework-shared secret resolver + redaction + structured missing-key halt (extracted from the `dev-cf-pages-deploy` pattern into a common location), with `dev-cf-pages-deploy` migrated to consume it.
- Bun HTTP-client conversion of all six Ahrefs external-API leaves so each resolves the secret via the shared resolver and authenticates from a `.env`-loaded bun context.
- A tracked `.env.example` documenting `AHREFS_API_KEY` (and confirmed `.env` gitignore coverage).
- Updated leaf documentation so the contract reads "resolved from `.env` via bun/`process.env`."

## Inputs Reviewed

- Seed report: `issues/open/env-secret-resolution.md`.
- Established pattern: `.claude/skills/dev-cf-pages-deploy/scripts/libraries/env-resolver.ts`, `redact.ts`, `halt-codes.ts`, `cf-rest.ts`.
- Affected leaves: `prep/ahrefs-credentials-doctor.md`, `data/ahrefs-anchors-pull.md`, `data/ahrefs-backlinks-pull.md`, `data/ahrefs-referring-domains-pull.md`, `data/ahrefs-competitor-pull.md`, `analysis/competitor-discovery.md`.
- Skill manifest: `.claude/skills/test-audit-backlink-portfolio/SKILL.md` (tools: Read, Write, Glob, Grep, Bash, WebFetch).
- Repo conventions: `.gitignore`, `issues/config.yaml`, `issues/.scripts/lifecycle.ts`.

## Findings

1. The established secret pattern is real but **skill-local**, not framework-shared. `env-resolver.ts` lives under `dev-cf-pages-deploy/scripts/libraries/` and is coupled to `NetworkConfig`/`ResolvedCloudflareAccount`/Cloudflare `MISSING_ENV` halt codes. There is no framework-level shared secret resolver today. So "reuse the existing shared resolver" is not a drop-in: it means either extracting a genuinely shared primitive or building a skill-local mirror.
2. The affected backlink leaves are **markdown prose procedures**, not TypeScript scripts. They instruct the agent ("Read `AHREFS_API_KEY` from the environment", "Call `GET https://api.ahrefs.com/v3/...`") and the agent executes the call via its Bash/WebFetch tools. The only `.ts` in the skill is `scripts/smoke-promotion.ts`. So the fix is **net-new bun HTTP-client script infrastructure** for this skill, not relocating an existing script — a larger lift than the seed's "move the curl into a bun script" framing implies.
3. `.env` is **already gitignored** (`.gitignore` lines 10-14: `.env`, `.env.local`, `.env.*.local`, `.claude/.env`). No `.env.example` exists anywhere in the repo — the tracked example is net-new.
4. The redaction (`registerSecret`/`redact`) and structured-halt (`MISSING_ENV`) primitives the seed wants to reuse are also private to `dev-cf-pages-deploy`. The backlink leaves currently use prose `MISSING_API_KEY` halts, a different taxonomy.
5. bun auto-loads `.env` from the process working directory. The leaf scripts must run under a bun CWD where the project `.env` is discoverable; confirming that CWD is part of making the contract actually work.

## Decision Framing

The contract direction (`.env` + `process.env` via bun, shared redaction + structured halt, no ambient fallback) is settled by the seed and confirmed against the codebase. The three implementation-shaping forks were resolved by the operator during the planning grill:

- Fork A — Scope size: **all six external-API leaves convert now**. The fix is contract-level across the full Ahrefs leaf family, accepting the larger net-new bun HTTP-client lift.
- Fork B — Resolver placement / blast radius: **extract a framework-shared resolver** and refactor `dev-cf-pages-deploy` to consume it. This accepts a wider blast radius into a working deploy skill in exchange for one canonical resolver instead of a duplicated skill-local mirror.
- Fork C — Verification mode: **live `.env` preflight**. Acceptance is proven end-to-end with a real `AHREFS_API_KEY` in `.env` against the live limits-and-usage endpoint; the operator supplies the key. Automated unit-level checks still make no live call, but the acceptance gate is a live run, and the secret must stay redacted even in that run.

With these resolved, the brief carries no remaining material fuzz across scope, decision triggers, acceptance criteria, non-goals, or risk/rollout. The independent consultant positions and synthesis will be written against this sharpened brief.

## Detailed Checklist

Shared resolver extraction:

- [ ] Extract a framework-shared secret resolver to a common location (likely `.claude/shared/`): `process.env`-based resolution for a named env var with a structured missing-key halt that names `.env`/the var as the remediation surface, plus the `registerSecret`/`redact` redaction primitive.
- [ ] Decouple the extracted resolver from Cloudflare-specific contracts so both skills can use it; keep the `MISSING_ENV`-style structured halt taxonomy.
- [ ] Migrate `dev-cf-pages-deploy` to consume the shared resolver; remove or re-point its now-duplicated `env-resolver.ts`/`redact.ts` usage so there is one resolver.

Backlink leaf conversion (all six):

- [ ] Build bun HTTP-client script(s) for the Ahrefs endpoints currently called as inline `curl` prose: limits-and-usage (doctor), anchors, backlinks, referring-domains, competitor SERP (`keywords-explorer/serp-overview`), and competitor-pull.
- [ ] Each leaf resolves `AHREFS_API_KEY` via the shared resolver and authenticates from a `.env`-loaded bun context; retire inline non-interactive-shell `curl` for every authenticated call.
- [ ] Register the resolved secret so it is masked in any output (logs, manifest writes, worker output).
- [ ] Rewrite each leaf's "read from the environment" wording to "resolved from `.env` via bun/`process.env`"; update each `MISSING_API_KEY`/HALT condition to point at `.env`/`AHREFS_API_KEY`.

Convention + runtime:

- [ ] Add a tracked `.env.example` entry for `AHREFS_API_KEY`; confirm `.env` gitignore coverage (already present, lines 10-14).
- [ ] Confirm the bun script's working directory is where the project `.env` is discoverable when the leaf runs under the skill.

Verification (live):

- [ ] Live acceptance: with a real `AHREFS_API_KEY` in `.env`, run the affected blueprint preflight in API mode and reach the credentials/quota check with no shell export, `setx`, or restart.
- [ ] Prove the missing-key halt fires (no key) and names `.env`/`AHREFS_API_KEY`; confirm the secret never echoes into logs or worker output even on the live run.
- [ ] Regression: confirm no sibling leaf still reads the ambient shell environment for the same secret, and `dev-cf-pages-deploy` still resolves its Cloudflare secrets after the shared-resolver migration.

## Acceptance Criteria

- A live `.env` preflight passes: with a real `AHREFS_API_KEY` in a gitignored project `.env`, the operator runs the affected blueprint preflight in API mode and reaches the credentials/quota check with no shell export, `setx`, or session restart.
- The authenticated external call resolves its secret through a bun/`process.env` path, not shell-inherited environment in a raw `curl`.
- A missing key produces a structured halt naming `.env`/`AHREFS_API_KEY` as the remediation surface; the secret value never appears in logs or worker output, including on the live run.
- `.env.example` documents the key and `.env` is gitignored.
- The fix is contract-level: all six Ahrefs external-API leaves resolve the secret the same way through the framework-shared resolver.
- `dev-cf-pages-deploy` is migrated onto the shared resolver and still resolves its Cloudflare secrets (no regression).

## Done Means

All six Ahrefs external-API leaves resolve `AHREFS_API_KEY` from `.env` via bun/`process.env` through a framework-shared resolver + redaction + structured halt; `dev-cf-pages-deploy` consumes that same shared resolver without regression; the `.env.example`/gitignore convention is in place; leaf docs reflect the new contract; and the live `.env` preflight passes with the secret never leaked.

## Grounding Anchors

- issues/config.yaml
- .claude/skills/dev-cf-pages-deploy/scripts/libraries/env-resolver.ts
- .claude/skills/dev-cf-pages-deploy/scripts/libraries/redact.ts
- .claude/skills/dev-cf-pages-deploy/scripts/libraries/halt-codes.ts
- .claude/skills/dev-cf-pages-deploy/scripts/libraries/cf-rest.ts
- .claude/skills/test-audit-backlink-portfolio/SKILL.md
- .claude/skills/test-audit-backlink-portfolio/subroutines/prep/ahrefs-credentials-doctor.md
- .claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-anchors-pull.md
- .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md
- .gitignore
- .claude/docs/reference-index.md
- issues/.scripts/lifecycle.ts

## Doc/Code Tensions

- Seed claims a reusable "framework's existing `process.env`-based resolution and redaction path." Live surfaces `env-resolver.ts`, `redact.ts`, `halt-codes.ts` resolve secrets via `process.env[...]` with `registerSecret` redaction and a `MISSING_ENV` halt, but they are **private to `dev-cf-pages-deploy`** and coupled to Cloudflare contracts — not a framework-shared primitive. The pattern exists; the shared module does not. (diverged)
- Seed frames the fix as moving an authenticated call "from inline `curl` into a bun script," implying the script exists. Live surfaces (`prep/ahrefs-credentials-doctor.md`, `data/ahrefs-anchors-pull.md`, `analysis/competitor-discovery.md`) are markdown prose procedures executed by the agent; the only `.ts` in the skill is `scripts/smoke-promotion.ts`. The change is net-new bun HTTP-client infrastructure for this skill. (diverged)
- Seed wants a tracked `.env.example` and `.env` gitignored. `.env` is already gitignored (`.gitignore` lines 10-14); no `.env.example` exists anywhere. (confirmed gitignore; diverged on example absence)
- Seed's `MISSING_ENV`-style structured halt is the `dev-cf-pages-deploy` halt taxonomy; backlink leaves use prose `MISSING_API_KEY` halts. Adopting the structured halt means importing or mirroring another skill's halt path. (diverged)
- `prep/ahrefs-credentials-doctor.md` step 4 ("Read `AHREFS_API_KEY` from the environment") + step 5 (inline authenticated call) matches the seed's recorded tension against the `env-resolver.ts` pattern. (confirmed)
- The brief's "likely `.claude/shared/`" placement for a framework-shared resolver is weaker than the live reference index's vocabulary. `.claude/skills/_shared/libraries/` is the indexed shared skill-library lane, while `.claude/shared/` currently indexes reusable asset/catalog helpers. (diverged)

## Addendum Log

- 2026-06-09: Codex independent planning pass added a placement tension: use the indexed shared skill-library lane (`.claude/skills/_shared/libraries/`) rather than `.claude/shared/` for executable resolver code unless synthesis chooses otherwise.
- 2026-06-08: Issue created from seed via portable seed import. Grounding re-resolved against live surfaces; five doc/code tensions recorded. Planning grill invoked ("Grill me if needed") — three operator forks (scope size, resolver placement/blast radius, verification mode) raised in one batch before any independent consultant position.
- 2026-06-08: Planning grill resolved by operator — all six leaves convert now; extract a framework-shared resolver and migrate `dev-cf-pages-deploy` onto it; verify via a live `.env` preflight. Brief sharpened in place; no material fuzz remains.
- 2026-06-09: Cross-issue dependency — the seeded `issues/open/ahrefs-cost-contract.md` rewrites the **request shape** (add `limit`/`order_by`/`aggregation=1_per_domain`, trim `select`, cap competitors) inside the **same six Ahrefs leaves** this issue converts to a bun HTTP-client path. **Do this issue first**: it establishes the bun execution form that the cost trims must land in, so ahrefs-cost-contract rebases onto it rather than the inline-`curl` prose. No semantic conflict — strictly a sequencing constraint (shared files: all six `data/ahrefs-*-pull`, `prep/ahrefs-credentials-doctor`, `analysis/competitor-discovery`).
