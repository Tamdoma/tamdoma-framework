# Fix brief R2: F2+F4 — client-voice capture lifecycle + failure-holder routing

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/check-scratch-r2

## 1. Goal

Repair review-B F2 and F4 for the `client-voice-spine` capture scripts and `variant-geometry.test.ts`: owned scratch (consumer trees, default mkdtemp evidence roots) is removed after the run, kept evidence lands under the caller's `--evidence-root` holder — including on failure — and retained dirs are printed.

## 2. Numbered acceptance criteria

1. `capture-review.ts`/`capture-verify.ts`/`capture-stage-4-pitch.ts`: after a `record`/`pin-test` run finishes (success or failure), consumer trees inside `EVIDENCE_ROOT` are removed (`cleanup()` exists for this); when `--evidence-root` was omitted (default mkdtemp), on success the whole root is removed, on failure it is kept and printed as the kept-evidence holder. `--case cleanup --evidence-root <dir>` keeps working for caller-named roots.
2. `failureDir()` in `capture-landing.ts`, `capture-local.ts`, `capture-website.ts`, `capture-research.ts`: failure recordings go to `<evidenceRoot>/failure-<case>-<stamp>` (inside the caller's holder); when no `--evidence-root` was given, the default mkdtemp root is kept on failure and its path printed. On success with a default root, it is removed.
3. `variant-geometry.test.ts:332`: retained `trace.zip`/`boxes.json` land in a printed, named dir (e.g. `<testRoot>/retained/` or the test's own mkdtemp kept dir printed in output) — not an unreported random path.
4. Trust entries under a default mkdtemp root are removed when the root is removed (reuse `removeTrustEntries`/`cleanup` in `capture-shared.ts`).
5. Every kept path is printed (`evidence root:`, `failure evidence kept at`) — already the local convention; keep it.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `issues/open/worktree-isolation/check-scratch/review-B.md` §F2 §F4
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts` (`cleanup`, `removeTrustEntries`, `prepareConsumer` contract)
- `capture-landing.ts:50-70` (`failureDir`), `:655-700` (main/evidence root/cleanup call)
- `capture-local.ts`, `capture-website.ts`, `capture-research.ts` same sites
- `capture-review.ts:580-604` (main switch), `:455-530` (`prepareConsumer`, `runPinTest`)
- `capture-verify.ts`, `capture-stage-4-pitch.ts` same structure
- `client-voice-spine.test.ts` usages of the scripts (contract check)

## 4. Change list and interfaces

Owned paths (edit only these):

- `capture-landing.ts`, `capture-local.ts`, `capture-website.ts`, `capture-research.ts` — `failureDir(evidenceRoot)` variant writing under the root; default-root kept-on-failure/removed-on-success; print paths.
- `capture-review.ts`, `capture-verify.ts`, `capture-stage-4-pitch.ts` — post-run consumer cleanup + default-root lifecycle per AC1.
- `capture-shared.ts` — only if a shared helper is needed (e.g. a `disposeDefaultRoot(evidenceRoot)`); keep `cleanup`/`removeTrustEntries` signatures.
- `.claude/skills/dev-render-satellite/test/variant-geometry.test.ts` — per AC3.
- `client-voice-spine.test.ts` — only if script contracts change in a way the test asserts (prefer not to).
- The four `client-voice-spine` `README.md` files — one line each if cleanup behavior changed.

Prerequisites: none. Shared resource: `capture-shared.ts` (W-R1 does not touch it). Owned paths: the list above.

## 5. Do-not, reasons, exceptions

- Do not remove the `--case cleanup` route — caller-named roots still need it.
- Do not change what evidence is recorded or its JSON shape — only where it lands and what is deleted.
- Do not delete caller-named `--evidence-root` content beyond what `cleanup()` already did.
- `.temp` strings inside recordings/handoffs stay verbatim.
- `bun test` needs the `./` prefix.
- A needed file outside §4 = return mismatch with evidence.

## 6. Ordered steps

Advisory size: 7-9 files, ≤45 turns.

1. `failureDir(evidenceRoot)` + default-root lifecycle in the 4 simple captures. AC2.
2. `capture-review`/`capture-verify`/`capture-stage-4-pitch` post-run cleanup + default-root lifecycle. AC1, AC4.
3. `variant-geometry.test.ts` retained-artifact dir. AC3.
4. README lines if behavior text changed. Run `bun test ./.claude/hooks/tests/client-voice-spine.test.ts` green.

## 7. Commands

```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'
AKROGON_BASE=35bd4ce02db82187c70f687f8e65d9fcc378eecf bun run hooks:parity && bun run contracts:verify
bun test ./.claude/hooks/tests/client-voice-spine.test.ts
bun test ./.claude/skills/dev-render-satellite/test/variant-geometry.test.ts
bun run hooks:typecheck
```

## 8. Done-when, evidence and report

Owned lifecycle covered per AC; capture tests green; `Test-Change:` trailers on changed test files. Then fill:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none>
Unverified criteria: <criterion and why, or none>
