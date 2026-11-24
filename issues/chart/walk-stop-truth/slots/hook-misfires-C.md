# Fork notes: walk-stop-truth / hook-misfires (Slot C)

Read date: 2026-11-23 (repo HEAD).

---

## Q1 (#801) — Declared `approval_skill` in a user phase without reopening self-approval

**Loop/stock:** *Duplicate truth + bypass loop (spend-guard asymmetry).* `checkpoint-gate.ts:175-177` and `hook-state-checkpoint.ts:486` instruct running `approval_skill` (`admin-satellite-approve`), while `user-phase-gate.ts:53-68` blocks every `Skill` during `actor: user` because `getCurrentPhaseActor()` (`phase-actor.ts:787-818`) never exposes `approval_skill`. Agents bypass the skill via Bash (`resolve-gate.ts`), exposing a live self-approval gap.

**What stops agent self-approval of spend today (verified at HEAD):**
- **Skill path (`Skill(admin-satellite-approve, ...)`):** Only `user-phase-gate.ts:53-68`'s blanket block on all skills during `actor: user` stops it — blocking legitimate operator-approved runs equally. `checkpoint-gate.ts:71-188` ignores skills absent from `phases` (`requestedPhaseIndex === -1`), and no pretool rule checks `prompt_stamp`.
- **Direct script call (`bun .claude/skills/admin-satellite-approve/scripts/resolve-gate.ts ...`):** **Nothing stops an agent today.** `pretool-bash-lease.ts:27` matches only `/(select-mockup|approve-checkpoint)\.ts/` (not `resolve-gate.ts`, and allows main-session callers anyway). `resolve-gate.ts:209-214` calls `resolveCheckpointGate({ action: 'approve', phase: 'network-human-gate', owner: 'admin-satellite-approve', expectedBinding })` without checking `gate.prompt_stamp` or passing `stampedGate`. `hook-state-checkpoint.ts:433` checks `prompt_stamp` *only* when `opts?.stampedGate` is supplied. Any main-session or forked agent can currently approve domain spend via Bash with zero operator prompt.

**Pick (Signposts 3a, 4a):**
1. **Enforce `prompt_stamp` at the single transition (`hook-state-checkpoint.ts:433`):** Require `persistedGate.prompt_stamp !== undefined` for `outcome === 'approved'` on any `awaiting_user` gate (with `resolve-gate.ts` reading and passing `stampedGate`, matching `approve-checkpoint.ts:42-56`, and an explicit verified-intent carve-out only if `--from-recorded-intent` must run without a prompt). Because only `UserPromptSubmit` (`userprompt-controls.ts:269-292`, ignoring `<task-notification>`) writes `prompt_stamp`, this closes self-approval on **both** the Skill path and direct script calls in one executable contract.
2. **Admit `approval_skill` in `user-phase-gate.ts` only when stamped:** Carry `approval_skill` on `getCurrentPhaseActor()` (`phase-actor.ts:806-816`). In `user-phase-gate.ts`, resolve the invoked skill's canonical name via `skill-registry.ts` (handling aliases like `satellite-approve`). Allow it when it matches `phaseInfo.approval_skill` **and** `getCheckpointGate()` is `awaiting_user` with a non-null `prompt_stamp`; otherwise block naming `approval_skill` / awaiting operator confirmation.
- **Reason:** Removes the misfire and closes the real spend-approval bypass in the single state-transition chokepoint rather than stacking regex Bash blocks.
- **Cost:** Small edits in `phase-actor.ts`, `user-phase-gate.ts`, `hook-state-checkpoint.ts`, `resolve-gate.ts`, plus seeding `prompt_stamp` in `resolve-gate.test.ts` (matching commit `064b5f046c`).

**Rejected:**
- *Exempt `approval_skill` in `user-phase-gate.ts` alone:* Leaves both `Skill(admin-satellite-approve)` and direct `resolve-gate.ts` open to zero-prompt agent self-approval of real domain spend.
- *Add `resolve-gate.ts` to `pretool-bash-lease.ts:27`:* Breaks `admin-satellite-approve` itself (`context: fork`, `SKILL.md:16`, must run `resolve-gate.ts` from a fork) and still lets main-session Bash self-approve.
- *Delete `user-phase-gate.ts`:* Violates 4a — still needed to stop skills from fabricating operator inputs in `info-gathering` (no `approval_skill`).

**Evidence (2026-11-23):**
- `better-than-training`: `user-phase-gate.ts:38-70`; `phase-actor.ts:787-818`; `checkpoint-gate.ts:71-188`; `hook-state-checkpoint.ts:420-490`; `pretool-bash-lease.ts:26-39`; `userprompt-controls.ts:269-292`; `approve-checkpoint.ts:42-56`; `admin-satellite-approve/SKILL.md:3-20`; `admin-satellite-approve/scripts/resolve-gate.ts:190-217,253-279`; `admin-satellite-reject/scripts/resolve-gate.ts:49-56`; `satellite-network-v2.md:76-80`; `git show 1c28106cfc` (2026-11-22).

**Pitfalls & removals:**
- *Skill alias mismatch (`satellite-approve` vs `admin-satellite-approve`, `SKILL.md:3-6`):* **Option part** — compare canonical registry name (`getSkillByName`).
- *`--from-recorded-intent` (`resolve-gate.ts:253`) and `admin-satellite-reject` (`admin-satellite-reject/scripts/resolve-gate.ts:49-56`, calls `action: 'approve', owner: 'admin-satellite-approve'` on 0.3.0 partial reject):* **Charting probe** — check `run-satellite-update-replay.ts` and `resolve-gate.test.ts` to see if either runs without `prompt_stamp`; if `--from-recorded-intent` is unattended, pass an explicit verified `gate_intent` proof rather than leaving `stampedGate` optional for all callers.
- *`prompt_stamp` stamps any user prompt (even "no"), not semantic approval:* **Existing boundary** (`1c28106cfc`); spend caps (`--max-network-spend`/`--max-account-spend`, `resolve-gate.ts:200`) remain required for new domains. **Done-criterion:** test proves `Skill(admin-satellite-approve)` and direct `resolve-gate.ts` both refuse when `prompt_stamp` is absent, and `Skill(admin-satellite-approve)` (plus alias) succeeds once stamped.

**Questions not asked:** Should `admin-satellite-reject` also be admitted during `network-human-gate` (it is equally blocked by `user-phase-gate` today)? And why is `admin-satellite-approve` `context: fork` when `approve-checkpoint.ts` runs in main session?

**Leaf & deps:** **L6 (`approval-skill-gate`)**. Depends on: **none**.

---

## Q2 (#836) — Segment test replacing `includes('..')` in `validatePathSecurity`

**Lock (`forks/seed-836.md`):** Fix in framework; make builds cheaper and catch mistakes earlier by removing/simplifying rather than adding another check.

**Loop/stock:** *Over-broad syntactic proxy (false-positive refusal).* `path-security.ts:55` tests `inputPath.includes('..')`, while sibling `validate-spec-path.ts:566` already tests path segments (`normalized.split('/').includes('..')`). Astro's own catch-all route files (`[...home].astro`) contain `..` inside a filename segment and fail every handoff naming them (`handoff-resolver.ts:192,197`; `validate-handoff-schema.ts:772,1021,1395`).

**Pick (Signposts 3a, 5a; #836 lock):** Replace `inputPath.includes('..')` at `path-security.ts:55` with a slash/backslash segment test:
`if (inputPath.split(/[/\\]/).includes('..'))`
Apply the same 1-line fix to the identical sibling check in `blueprint-resolution.ts:356` (`trimmed.includes('..')`, past mistake #3).
- **Reason:** Same code size (0 added checks, 0 extra I/O), aligns with `validate-spec-path.ts:566`, admits `[...home].astro` and `a..b.md`, and keeps every true traversal refused (`../secret.md`, `a/../b`, `foo/..`, `..\secret.md`, `.spec/admin/../admin/deliverables/x`).
- **Cost:** 2 single-line edits (`path-security.ts:55`, `blueprint-resolution.ts:356`) + done-criterion assertions in `path-security.test.ts`.

**Rejected:**
- *`path.resolve` containment check alone:* Allows internal `..` segments like `.spec/admin/../admin/deliverables/x` that stay inside repo root yet evade raw-string prefix guards (`LESSONS.md:96`), and couples a pure string validator to filesystem root.
- *Exempt `[...*.astro]` before `includes('..')`:* Violates #836 lock (adds a check to guard a broken check) and still breaks on `[...slug].ts` or `v1..v2.md`.

**Evidence (2026-11-23):**
- `operator`: `forks/seed-836.md` `## Taken` (Ivan Juras, 2026-11-22).
- `better-than-training`: `path-security.ts:46-96` (`:55` substring check); `validate-spec-path.ts:566` (existing segment check); `blueprint-resolution.ts:356` (sibling `includes('..')`); `handoff-resolver.ts:192,197`; `validate-handoff-schema.ts:772,1021,1395`; `path-security.test.ts:25`; `learnings/LESSONS.md:96`.

**Pitfalls & removals:**
- *Backslash traversal `..\secret.md` slipping past `split('/')`:* **Option part** — split on `/[/\\]/` (matching `path-security.ts:59,63,68-72`); **done-criterion** — `path-security.test.ts` proves `../secret.md`, `a/../b`, `foo/..`, `..\secret.md` fail while `/website/src/pages/[...home].astro` passes.
- *Other `includes('..')` checks downstream:* **Charting probe** — grep `.claude/hooks/` and `.claude/skills/` for `includes('..')` before planning L7.

**Questions not asked:** Does any downstream skill script (e.g., `dev-build-astro`, `test-audit-deliverable`, or `step-baseline.ts`) also reject `[...home].astro` after admission? (Check in the same grep.)

**Leaf & deps:** **L7 (`path-traversal-segment`)**. Depends on: **none**.
