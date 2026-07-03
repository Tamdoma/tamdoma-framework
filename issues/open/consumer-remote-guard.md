# Seeded Issue

## User Intent Snapshot

The framework is distributed by cloning and consumed inside downstream consumer projects (websites, apps). The operator's intent: a consumer checkout must never be able to push project work back to the canonical framework repository, and the framework-update skills should establish and preserve that invariant with the most elegant, least complicated mechanism — interactive re-pointing, not hard failure walls.

## Observed Symptom

`admin-fetchmerge` Step 1 sets up remotes only when they are *missing*: it adds `tamdomasource` if absent and prompts for a project `origin` URL only if `origin` is absent. An operator who obtained the framework the way the getting-started guide instructs — a direct `git clone` of the canonical framework repo — arrives with `origin` already present and pointing at the framework. The skill detects nothing, proceeds, and its Step 3 summary then explicitly reminds the operator to `git push origin main` — actively steering consumer-project commits (runtime state, app code, merged framework updates) into the canonical framework repository. `admin-factory-update` composes `admin-fetchmerge` unmodified, so the gated entrypoint inherits the same blind spot.

## Expected Behavior

Remote setup in `admin-fetchmerge` treats `origin` pointing at the canonical framework repo as a detectable misconfiguration, not a satisfied precondition. When detected (matching the canonical repo identity in both HTTPS and SSH URL forms), the skill re-points interactively: rename `origin` to `tamdomasource` (or drop it when `tamdomasource` already exists), prompt for the operator's project repo URL — the same prompt the skill already has for the missing-origin case — and set `origin` to it. Additionally, the `tamdomasource` remote is made pull-only by disabling its push URL, so a direct `git push tamdomasource` fails loudly at any time, not just during skill runs. The push reminder in the summary is only ever emitted against a verified project `origin`. The documented consumer install path produces this correct state from the start.

## Violated Intent

The framework's distribution model (declared in the repo's ignore rules: consumer projects track their own runtime state; the framework repo has none) implies a directional contract: framework changes flow *down* from the canonical source into consumers, never back up. The update skills are the only components that touch consumer remotes, so they own establishing that direction — and today they not only fail to establish it for the most common clone path, they recommend the polluting push.

## Why This Is Systemic

This is not one operator's misconfigured checkout. The documented install path itself (`git clone` of the canonical repo) creates the misconfigured state for every consumer, the shared update command fails to correct it, and the shared command's own output recommends the harmful action. Every consumer following the docs, and every framework maintainer with write access who consumes the framework in a project, hits the same trap. The failure lives in the shared command contract and the documented onboarding contract, not in any local file.

## Broken Systemic Contract

Remote-setup invariant of the framework-update command family: after any run of `admin-fetchmerge` (directly or composed behind `admin-factory-update`), the checkout must satisfy — `tamdomasource` = canonical framework source, pull-only; `origin` = the consumer's own project repo, never the canonical framework. The current contract only checks remote *existence*, which is satisfiable by the wrong remote.

## Scope Of The Problem

- `admin-fetchmerge` remote setup (detection, interactive re-point, pull-only `tamdomasource`) and its summary's push reminder.
- `admin-factory-update` only insofar as verifying it inherits the corrected behavior unchanged — it invokes `admin-fetchmerge` as-is and should require no logic of its own.
- The getting-started consumer install path, which currently instructs the exact clone that creates the bad state and says nothing about re-pointing remotes for consumer use.

## Recommended Direction

Smallest change that restores the invariant, in the existing skill's own idiom:

1. In `admin-fetchmerge` remote setup, replace the two existence checks with an invariant check. `tamdomasource`: add if missing, and (re-)assert a disabled push URL so the remote is pull-only. `origin`: if missing → existing prompt; if present and its URL matches the canonical framework repo identity (HTTPS or SSH form — the same URL the skill already pins for `tamdomasource`) → rename it to `tamdomasource` when that remote is absent, otherwise remove it, then run the same project-URL prompt. Any other `origin` URL is accepted as the project repo.
2. Gate the Step 3 `git push origin main` reminder on `origin` having passed the invariant check.
3. No changes to `admin-factory-update`: it composes `admin-fetchmerge` unmodified and inherits the guard; verify its wording does not contradict the new setup step.
4. Extend the getting-started install guidance with the consumer path: clone, run the update skill (which now establishes correct remotes interactively), or the equivalent manual remote commands.

The guard fires unconditionally: there is no legitimate run of the update skills inside the framework development checkout itself (framework developers use git directly), so no escape hatch or dev-checkout detection is needed.

## Acceptance Criteria

- Running `admin-fetchmerge` in a checkout whose `origin` points at the canonical framework repo (either URL form) ends with `origin` = operator-provided project repo and `tamdomasource` = canonical framework, without manual git surgery.
- `git push tamdomasource <anything>` fails loudly after any run of the remote-setup step.
- The skill never emits a push-to-origin reminder while `origin` points at the canonical framework repo.
- `admin-factory-update` behavior is corrected purely by composition; its skill text requires no new remote logic.
- The documented consumer install path yields the correct remote state for a fresh consumer.
- A checkout with a correctly configured project `origin` passes through remote setup untouched (idempotent for healthy consumers).

## Constraints And Exclusions

- Server-side enforcement (GitHub branch protection on the canonical repo's main) is out of scope — it is a hosting-settings action with nothing to implement in this codebase; record it as a maintainer follow-up.
- No git `pre-push` hooks or new validation infrastructure; the fix stays inside the two skills' markdown contracts and the install doc.
- No changes to the merge logic itself (upstream-preferred conflict resolution, delta scan, reconciliation gating all stay as-is).
- Remediating any existing already-polluted checkout or repo history is out of scope.
- The framework development checkout keeps `origin` = framework legitimately; it is out of scope because the update skills are never run there.

## Sanitized Evidence Summary

During framework-update remote setup, the command treated "an origin remote exists" as equivalent to "the consumer's project origin is configured," so a consumer checkout created by directly cloning the canonical framework source passed setup with its push target still aimed at the framework — and the command's own completion summary then recommended pushing to it.

## Grounding Anchors

- `.claude/skills/admin-fetchmerge/SKILL.md`
- `.claude/skills/admin-factory-update/SKILL.md`
- `.claude/docs/reference-index.md`
- `.claude/docs/getting-started.md`
- `.claude/docs/llm-context.md`
- `.gitignore`

## Doc/Code Tensions

- `getting-started.md` instructs a direct clone of the canonical framework repo as the install path, while the distribution model (per the repo ignore-rule comment that consumer projects track `.spec/`) presumes consumer checkouts have their own origin; the documented onboarding creates the exact state the update skills fail to detect.
- `admin-fetchmerge` Step 3 reminds the operator to `git push origin main` while its own Step 1 can leave `origin` pointing at the canonical framework — the skill's summary contradicts the invariant its setup step exists to establish.
- The configured grounding vocabulary (`llm-context.md`) contains no consumer-distribution terms at all — `tamdomasource`, consumer checkout, and the pull-only invariant exist only inside the two skills and one gitignore comment; resolved here by naming the invariant explicitly in this seed.
- Adjacent, excluded from scope: `getting-started.md` says consumer `.spec/` "remains local and gitignored" while the framework `.gitignore` comment says `.spec/` "is tracked in consumer projects" — a direct contradiction about consumer runtime-state tracking, worth its own seed.
