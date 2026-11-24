# Design: path-segment-check

## Binding decisions, verbatim

### Signposts (forks/signposts.md), heading `## Taken`

A's picks under full autopilot (signposts: A), 2026-11-23: 1a, 2a, 3a, 4a, 5a, 6a, 7a, 8a, 9a.

Reason: the operator asked for removal over addition, systems first, and no flaky or redundant tests. Each pick removes a copy, a second checker or a growth path. 1a and 3a remove the duplicate truths behind #860, #861 and #835. 4a removes misfiring hook layers. 5a adds the missing outflow to the test stock: tests flow in with every leaf and nothing flows out, so suite time and load-driven reds grow. 6a refuses to stack a fix on a cause another repo just removed. 7a keeps every commitment visible without changing what a run buys. 9a works the constraint every other leaf pays first.

Gives up: per-leaf full-suite feedback, migration of live networks, renewal-off safety by default, and fast handoff of merge-timeout fixes before HEAD is measured.

Drops A would make: none.

### hook-misfires (forks/hook-misfires.md), heading `## Taken`, A's pick under full autopilot, 2026-11-23

A's pick under full autopilot, 2026-11-23, after blind notes, merge, rebuttals and one final-shape check. Signposts that decided: 3a (one approval rule in one transition), 4a (the stamp is a spend guard; the path check is a safety guard), and the operator's "remove before add".

Q2 traversal test (#836). `validatePathSecurity` splits the path once on `/` and `\`, lowercases the segments, and refuses: a segment `..`; a segment `.git`; a segment starting `.env` (keeps `.envrc` refused, B P7); a non-final segment `secret` or `secrets` (C). The `credentials` pattern is deleted: it names no protected file and refuses a client page. `blueprint-resolution.ts` name check: recorded only (B,C).
Rejected: resolved-path containment (a second rule beside the prefix allowlist, filesystem in a string check); a `[...` exemption (guards a broken check, against the #836 lock); passing the folder (site-only, against the lock).

- Correction 2026-11-23 after the leaf review (A's pick, one batch):
  - Q2 `.env` rule now: refuse a segment equal to `.env`, `.envrc` or `.env.local`, or matching `.env.<x>.local`, the set `.gitignore` names, plus `.envrc` kept from today's root refusal (B K4). Reason: `dev-build-astro/kit/README.md` commits `.env.production`, `.env.development` and `.env.example` (URL-only, no secrets), so "a segment starting `.env`" would refuse every Astro build handoff that names them, #836 with new names (B leaf review X1, correcting B's own P7). Replaces "a segment starting `.env`".
  - Q1 part 2: the helper prints the runnable command alone on one line, with the blueprint's binding values in declared order, and names the caps flags in a separate sentence; a placeholder inside the command is not runnable (B G1, G2; C).

### Seed decision #836 (forks/seed-836.md), heading `## Taken`

#### Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.
- The fix must make builds cheaper and catch the mistake earlier, by removing or simplifying a step rather than adding another check.

seed decision from Tamdoma/tamdoma-framework#836, taken at import on 2026-11-23, not asked, decided by ivanjuras

Exclusions: Q1 belongs to gate-approval-one-rule. The `blueprint-resolution.ts` name check is recorded only.

### Standing design

/home/ivan/.akrogon/releases/14774a0ecf72de2e2b12c6bb0ae94e25f7b1098d/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: proven bugs: the rest-route cases and the nested `.env` cases fail before and pass after. Cases live in the existing path-security test file. No machinery. The leading-slash form needs an active-workspace fixture set inside the test (A, B).

## Leaf architecture

- Owned surfaces: `.claude/hooks/infrastructure/path-security.ts` `validatePathSecurity`, `.claude/hooks/tests/path-security.test.ts`.
- Callers that inherit the change: `handoff-resolver.ts` (compose time) and `validate-handoff-schema.ts` (three sites). None is edited.
- The prefix allowlist after the sensitive check is unchanged; `isActiveNamedWorkspaceArtifactPath` admits the leading-slash website form only with an active named workspace, and a bare leading-slash path outside it stays refused by the prefix rule (C).
- `dev-build-astro/kit/README.md` commits `.env.production`, `.env.development` and `.env.example`; `.gitignore` names `.env`, `.env.local`, `.env.*.local` (B).
- Today's patterns are case-insensitive; lowercased segments keep that (B,C).
- Open for the plan: `activeWorkspace()` caches its answer (`paths.ts` `cachedWorkspace`); name how the test sets the active workspace (B).
