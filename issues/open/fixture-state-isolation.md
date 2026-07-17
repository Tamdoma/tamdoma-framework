# Seeded Framework Issue

## User Intent Snapshot

An operator ran the framework's own verification pass after a routine framework
update. The verification suite deleted the root activation sentinel and reported
success. The operator wants verification to be non-destructive to runtime state.

## Observed Symptom

`bun run hooks:verify` deletes `/.spec/orchestrator/state.md` and exits `0`
with `Tests: 32 passed, 0 failed`.

Because `framework:verify` is defined as `bun run hooks:verify && ...`, the
canonical verification entry point named in `architecture.md` is destructive
too. Running documented verification destroys root-owned runtime state.

The deletion is silent. Nothing in the output mentions the sentinel. An operator
who does not separately inspect `git status` will not learn that the root
activation sentinel is gone until the next dispatch fails to resolve a workspace.

Reproduced deterministically: with the sentinel present, run the suite, and the
file is gone. Bisected to a single test in the framework's hook test corpus
(`test-phase-decomposition-rules`), which reproduces it in isolation.

Mechanism — the test's restore routine is registered twice and is not
idempotent:

```
backupRootState();                       // copies sentinel -> sibling backup
process.on('exit', restoreRootState);    // registration #1
...
} finally { restoreRootState(); }        // registration #2
```

```
if (existsSync(BACKUP))      { copy back; unlink(BACKUP); }
else if (existsSync(STATE))  { rmSync(STATE); }   // <-- second call lands here
```

The `finally` call restores correctly and unlinks the backup. The `exit` handler
then invokes the same function a second time. The backup no longer exists, so
control falls to the `else if`, which reads "no backup" as "there was no
original state" and deletes the real sentinel. Assertions complete before the
exit handler runs, which is why the suite reports success.

The same non-idempotent shape is present in the shared test-harness fixture
helper used across the corpus, so the fault is a reusable pattern rather than
one bad test.

## Expected Behavior

Running any framework verification command leaves root-owned runtime state
byte-identical. A test that needs a sentinel constructs one in an isolated
fixture root and never mutates the live path. No verification pass can destroy
operator state, and no destructive side effect can occur under a green result.

## Violated Framework Intent

`architecture.md` states `/.spec/` is "root-owned mutable runtime state" and
names `/.spec/orchestrator/` the "root activation sentinel". Ownership is the
point of that boundary: the framework's own test corpus is not the owner of root
runtime state and must not write, let alone delete, through that path.

`architecture.md` further constrains fixture placement: "Verification fixtures
live under `.claude/` or under tracked `.spec/` fixture paths." The live root
activation sentinel is neither. It is runtime state. Tests are using the
runtime-state lane as a fixture lane.

## Why This Is Framework-Owned

Reproduction requires only the framework checkout, its test corpus, and a
present root sentinel. Zero consumer-app internals participate. Every file
involved is under `.claude/`. Any consumer who runs the documented verification
command with an activated root loses the sentinel.

## Broken Systemic Contract

The fixture lane and the runtime-state lane are the same filesystem path.

The framework already owns the correct pattern — a substantial share of the hook
test corpus builds an isolated temporary root and asserts against that. A
minority instead resolve the live sentinel from the process working directory
and mutate it in place, relying on backup/restore to put it back. That
backup/restore substitute is what fails here.

The deeper contract error is the restore routine's inference. "No backup exists"
is treated as proof of "no original state existed". It is not: it is equally the
signature of a restore that already ran. Encoding an unprovable historical claim
as a delete condition means the routine cannot distinguish "nothing to protect"
from "already protected", and the two have opposite correct actions.

This is the same shape as the framework's other open checker defects: the
checker classifies on a signal that cannot carry the meaning assigned to it, and
reports green while the property it is named for is violated. Here it is
strictly worse, because the checker is destructive rather than merely blind.

## Scope Of The Framework Problem

- The non-idempotent restore routine in the bisected test.
- The identical shape in the shared test-harness fixture helper, which
  generalizes the fault to any adopting test.
- The population of hook tests that resolve live runtime state from the process
  working directory instead of an isolated fixture root.
- The verification chain that lets a destructive side effect pass green.

## Recommended Direction

Settle during planning; do not treat as decided.

1. Make restore idempotent and unambiguous. Do not infer prior existence from
   backup presence. Capture existence explicitly at backup time and restore
   against that captured fact, so repeated invocation is a no-op.
2. Remove the double registration. A routine registered on `exit` must not also
   be called explicitly, or must be guarded by a run-once latch.
3. Prefer isolation over restoration. Migrate tests that resolve the live
   sentinel from the working directory onto the isolated temporary-root pattern
   the corpus already uses. Restoration is a weaker guarantee than never writing
   the live path — any crash between backup and restore still corrupts state.
4. Consider a suite-level invariant: assert root-owned runtime state is
   unchanged across a verification pass, so a destructive test cannot report
   green. This closes the detection gap rather than one instance of it.

## Acceptance Criteria

- [ ] Running the documented verification entry points leaves `/.spec/orchestrator/state.md` byte-identical, verified by an automated check rather than inspection.
- [ ] Invoking the restore routine twice in succession is a no-op and never deletes the source.
- [ ] No test resolves the live root activation sentinel from the process working directory as a fixture surface.
- [ ] The shared fixture helper cannot delete a source file it did not create.
- [ ] A deliberately destructive test fails the suite instead of passing it.

## Constraints And Exclusions

- Do not "fix" this by removing the affected tests; the assertions are valid and
  the coverage is wanted. The fault is the fixture lane, not the test intent.
- Do not resolve it by gitignoring or untracking the sentinel. Recoverability is
  not the issue; destruction under a green result is.
- Do not make restore best-effort or wrap it in a swallow-all handler. That
  converts a loud fault into a silent one.
- Consumer-local recovery (restoring the sentinel from version control) is out
  of scope for this issue.

## Sanitized Evidence Summary

- The framework's documented verification entry point deleted the root
  activation sentinel and exited zero with all tests reported passing.
- Deletion was reproduced deterministically and bisected to one test, which
  reproduces it alone.
- The cause is a non-idempotent restore routine registered both as a process
  exit handler and as an explicit call; the second invocation interprets the
  consumed backup as evidence that no original state existed and deletes it.
- The same shape exists in the shared test-harness fixture helper.
- The corpus already contains the correct isolated-temp-root pattern; the
  destructive tests opt out of it by resolving the live path from the process
  working directory.

## Framework Context Anchors

### Skills

- `.claude/skills/admin-factory-update/` — the update path whose verification step surfaced the defect.

### Documentation

- `.claude/docs/architecture.md` — `/.spec/` ownership model, "root activation sentinel", fixture-placement rule, and the `framework:verify` entry point.
- `.claude/docs/reference-index.md` — lookup map; consulted for hook and test-corpus surfaces.

### Workflow

- None consulted.

### Principles

- None consulted.

### Root Artifacts

- `package.json` — composition of `framework:verify`, `hooks:verify`, and `hooks:selftest`, establishing that the canonical entry point inherits the destructive step.

## Doc/Code Tensions

- `architecture.md` names `bun run framework:verify` the main verification entry
  point and declares `/.spec/` root-owned runtime state. The live composition of
  that command deletes root-owned runtime state. The doc's ownership boundary
  and the command's behavior contradict.
- `architecture.md` restricts verification fixtures to `.claude/` or tracked
  `.spec/` fixture paths. Part of the hook test corpus uses the live root
  activation sentinel as a fixture surface, which is neither.
- Terminology resolved against `architecture.md`: the deleted artifact is the
  **root activation sentinel**, not "the project state file". The precise term
  matters here because the defect is an ownership-boundary violation, and the
  sentinel is the artifact that boundary exists to protect.
