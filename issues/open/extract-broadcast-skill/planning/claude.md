# Position

Option B is the right call and it is **medium-sized and almost entirely subtractive**, with one genuine fork that decides whether it stays medium or becomes large. The broadcaster's actual Discord engine is portable today: the only line tying it to the framework is the path import for locating `.env` (`.claude/skills/cast-broadcast-framework-update/scripts/discord-send.js:32`), and that import is used solely to compute two directory paths from `claudeDir()`/`repoRoot()` (`.claude/hooks/infrastructure/paths.ts`). Everything else in the 470-line sender — multi-webhook fan-out, URL validation, retry/backoff, the 2000-char guard, `--dry-run`, exit codes — is standalone. So the "extract" half is small and low-risk.

The weight of this issue is the "detangle" half, and it is real but bounded. The framework wraps this one skill in deterministic enforcement (`broadcaster-config` rule at priority 31 in `.claude/hooks/infrastructure/enforcement/engine.ts`, backed by `.claude/hooks/validation/validate-broadcaster.ts`), a per-phase validation profile (`.claude/hooks/infrastructure/validation-profile.ts`), a documented context-loading coverage row that is actively scanned (`.claude/hooks/tests/context-loading-coverage.md` via `.claude/hooks/tests/scan-context-loading.ts`), plus settings, docs, checksum, and test references. The discipline this issue demands is not cleverness — it is **completeness and atomicity**: the framework fails closed on some of these surfaces, so a half-removal is worse than no removal.

The thing I care most about getting right: removal must land as one self-consistent change, gated behind a *live-verified* global skill, and the team must consciously decide the `cast`-prefix taxonomy fork rather than let it default by accident.

# Recommended Direction

**1. Build and live-verify the global skill before touching the framework.**
Author `~/.claude/skills/broadcast-issue/` first, prove a real Discord post works reading the secret from its own subfolder `.env`, and only then remove the framework copy. The framework currently *blocks* broadcaster spawns when the webhook is misconfigured (`.claude/hooks/validation/validate-broadcaster.ts`); once we delete that guard, the global skill is the only safety net, so it must be proven before the net is removed. Sequencing this way also means that if the global skill has a problem, the framework copy still exists as a fallback during the window.

**2. Make the global sender self-contained by rooting `.env` at the skill dir.**
Replace the `require('../../../hooks/infrastructure/paths')` import (`.claude/skills/cast-broadcast-framework-update/scripts/discord-send.js:32`) with a resolution order of: skill-own-dir `.env` → process env var → input `webhook_url`. This both satisfies the user's "secret lives in the skill subfolder" requirement and removes the *only* framework dependency in one move. Keep every other behavior of the existing sender verbatim — it is already robust and there is no reason to rewrite it.

**3. Rewrite SKILL.md as a plain LLM-run skill, dropping the framework execution contract.**
A global skill gets none of the framework's machinery — no PreToolUse library injection, no handoff-v1 spawn lane, no enforcement rule, no workspace logging. So strip the handoff-v1 BLOCKING step, the subroutine/dispatch contracts, the `_shared/common-boilerplate.md` references, `workspace: broadcasting`, the `.spec/...` output paths, and `disable-model-invocation`. Inputs collapse to `summary` (<200 chars) and `whats_new` (≥3 items); the skill runs the script and optionally writes a local log. This is a deletion of contract, not an addition.

**4. Choose Path A on the prefix fork: keep the `cast` taxonomy, remove only the skill.**
`cast` is a first-class prefix wired into the skill-name pattern and category map (`.claude/hooks/infrastructure/skill-registry.ts`), the naming validator (`.claude/hooks/validation/skill-naming.ts`), spec-path validation and phase-actor category lists (`.claude/hooks/validation/validate-spec-path.ts`, `.claude/hooks/infrastructure/phase-actor.ts`), the naming doc (`.claude/docs/naming-convention.md`), the per-prefix principles file (`.claude/skills/_principles/principles-cast.md`, referenced by `.claude/workflow/orchestrator.md`), and a branch-type test (`.claude/hooks/tests/test-git-messages.ts:77`). Retiring the prefix touches all of these for a skill that is leaving anyway — high diff, real regression surface, no functional payoff. Keeping the prefix costs exactly one edit: swap the named example in the `cast` row of `.claude/docs/naming-convention.md:25` to a generic placeholder so no doc names a non-existent skill. A defined-but-currently-unused prefix is a normal, harmless state (the taxonomy is designed to hold nine prefixes regardless of how many skills currently use each).

**5. Treat the removal as a tiered checklist where Tier-2 and Tier-3 are mandatory and coupled.**
- Tier 2 (enforcement, must be consistent): delete `broadcaster-config.ts` AND remove its `'broadcaster-config': 31` entry from `RULE_PRIORITIES`, because `ALLOWED_RULE_IDS` is derived from that map (`.claude/hooks/infrastructure/enforcement/engine.ts`) and the pipeline-order test asserts the rule set; delete `validate-broadcaster.ts`; remove the `broadcaster` profile entries from `.claude/hooks/infrastructure/validation-profile.ts`.
- Tier 3 (hard verify gate): remove the row from `.claude/hooks/tests/context-loading-coverage.md` in the *same* change that deletes the skill folder, because `scan-context-loading.ts` walks the live skills directory and diffs it against that doc under `hooks:verify-libraries` — a mismatch in either direction fails `bun run hooks:verify`.
- Tier 4 (clean for correctness): `settings.json` permission + autoMode sentence; `checksums.json` entries; `reference-index.md:44`; `llm-context.md:82`; `domain-routing.md:60`; and a decision on `test-audit-deliverable/.../broadcasting.md`.

**6. Verify with the real gates, not just typecheck.**
After removal run `bun run hooks:verify` and then the broadcast-relevant `framework:verify` sub-targets — at minimum `hooks:verify-libraries` (the context-loading scan), `hooks:selftest` (which includes `test-rule-pipeline-order.ts` and `test-git-messages.ts`), and `docs:check-merge-recipe-coverage` — then grep the tree for `cast-broadcast`/`broadcast-framework-update` to confirm nothing dangling survives.

# Risks

- **Half-removed framework state fails closed.** The single biggest risk. Deleting the skill folder while leaving the `context-loading-coverage.md` row (or vice versa) fails `scan-context-loading.ts`; deleting `broadcaster-config.ts` while leaving its priority key risks the pipeline-order assertion. Mitigation: land Tier-2 + Tier-3 + folder deletion as one atomic commit and run `hooks:verify` before declaring done. (`.claude/hooks/tests/scan-context-loading.ts`, `.claude/hooks/infrastructure/enforcement/engine.ts`)
- **Removing the webhook BLOCK guard before the replacement is proven.** `validate-broadcaster.ts` is the only thing that today prevents a misconfigured broadcast from spawning. Mitigation: live-verify the global skill first (Recommended Direction 1). (`.claude/hooks/validation/validate-broadcaster.ts`)
- **Secret handling.** Moving the secret into `~/.claude/skills/broadcast-issue/.env` is correct, but the `.env` must never be committed and the webhook never printed. Note the framework's `settings.json` denies `Read(**/.env)` for the Read tool, but the sender reads `.env` itself via `fs` inside `bun`, not via the Read tool, so functionality is unaffected — the deny only blocks the agent from opening it directly. (`.claude/settings.json`)
- **Scope creep into the `cast` taxonomy.** If Path B is chosen casually, the diff balloons into the naming/validation core (`skill-registry.ts`, `skill-naming.ts`, `validate-spec-path.ts`, `phase-actor.ts`, `principles-cast.md`, `test-git-messages.ts`) for zero functional gain. Mitigation: make the fork an explicit, approved decision.
- **Codex/Claude global mirror drift.** The skill must be byte-identical in `~/.claude/skills/` and `~/.codex/skills/`, the same invariant the merge-issue copies hold. A drifted mirror means Codex-run merges broadcast differently. Mitigation: author once, copy, `diff -q` to confirm.
- **Stale-but-unenforced cleanup mistaken for blocking.** `checksums.json` hook entries and the `broadcasting.md` audit rules are not consumed by any `package.json` verify target (`.claude/hooks/checksums.json`, `package.json`), so they will not fail verify if missed — but leaving them is dead reference debt. Risk is low; the cost of skipping is hygiene, not breakage.

# Simpler Alternative

If the goal is strictly "broadcasting works globally and the framework still passes verify," the minimal viable Option B is: (1) the self-contained global skill, (2) delete the skill folder, (3) the Tier-2 enforcement removals, (4) the Tier-3 `context-loading-coverage.md` row, (5) the `settings.json` entries, and stop there — leaving the genuinely non-enforced Tier-4 cosmetic references (`checksums.json`, the `broadcasting.md` audit rules, the dead literal in `check-merge-recipe-coverage.ts:27`) inert. This is a smaller, faster diff that still passes `bun run hooks:verify`. I do **not** fully recommend it, because dead references that name a non-existent skill are exactly the kind of rot this issue exists to remove, and finishing the docs rows (`reference-index.md`, `llm-context.md`, `domain-routing.md`) is cheap. But it is the correct fallback if time-boxed: it draws the line at "enforced gates + the docs a human reads first," and defers pure dead-code hygiene.

# Checklist

- [ ] Author `~/.claude/skills/broadcast-issue/scripts/discord-send.js` from the existing sender with the `paths` import replaced by own-dir `.env` → env var → input resolution.
- [ ] Author `~/.claude/skills/broadcast-issue/SKILL.md` as a plain LLM-run skill (inputs `summary`, `whats_new`); drop all framework contract sections.
- [ ] Add `setup-guide.md` and the `.env` secret home; document the var, commit no secret.
- [ ] Mirror to `~/.codex/skills/broadcast-issue/`; `diff -q` both trees identical.
- [ ] Live-verify: `--dry-run`, then a real broadcast reading the own-dir secret; confirm `merge-issue` resolves `broadcast-issue`.
- [ ] Decide and record the prefix fork (default Path A).
- [ ] Atomic framework removal commit: delete skill folder; delete `validate-broadcaster.ts`; delete `broadcaster-config.ts` + remove its `RULE_PRIORITIES` entry; remove `validation-profile.ts` broadcaster entries; remove `context-loading-coverage.md` row.
- [ ] Remove `settings.json` allow + autoMode entries; remove `checksums.json` entries (regenerate if canonical); remove `reference-index.md:44`, `llm-context.md:82`, `domain-routing.md:60`.
- [ ] Apply prefix-fork outcome to `naming-convention.md` (Path A: swap example) — and the taxonomy core only if Path B.
- [ ] Resolve `test-audit-deliverable/.../broadcasting.md` (delete vs leave inert) and the dead literal in `check-merge-recipe-coverage.ts:27`.
- [ ] Run `bun run hooks:verify` + broadcast-relevant `framework:verify` sub-targets; grep for residual `cast-broadcast` references.

## Rebuttal Addendum

Pending rebuttal addendum. Codex has not yet written an independent planning position to respond to.

## Addendum Log

- 2026-06-08: Initial independent Claude planning position written from `planning/plan.md` and a host-codebase grounding scan. Default recommendation: Option B via Path A (keep `cast` taxonomy), global skill verified before atomic framework removal. Codex independent position pending.
