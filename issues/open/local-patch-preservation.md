# Seeded Framework Issue

## User Intent Snapshot

An operator carrying local framework patches ran the gated update path and
wanted to know, before merging, whether the update would destroy those patches.
The pre-update check answered SAFE. The answer was structurally incapable of
being anything else, and the archive it directed the operator toward could not
be written.

## Observed Symptom

Two failures on the same protection surface, found in one update run.

**1. The pre-update check reports SAFE while at-risk patches exist.**

`admin-pre-update-check` inspects `git status .claude/`. That reports only
**uncommitted** working-tree changes. Local framework patches that have been
**committed** — the normal, recommended state for work an operator wants to keep
— are invisible to it. The check reported SAFE while three committed local
patches to a framework skill were live in the tree.

The verdict is not merely wrong in this instance; it cannot be right. A
committed patch is exactly the artifact the check exists to warn about, and it
is exactly the artifact `git status` cannot see. The check's stated remedies
(`git stash`, `git checkout -- .claude/`) also address only uncommitted changes,
so both the detection and the remedy are scoped to a state the operator is
unlikely to be in.

**2. The patch archive the check names cannot be written.**

The check instructs the operator to store patches under
`/.spec/learnings/patches/` and states that patches there "are preserved even if
inline edits are lost". Writing there is **blocked** by the `.spec/` path guard,
which rejects the path as not matching `.spec/` conventions.

This is not an unrecognized directory. The framework **ships** it: the spec
template contains `learnings/patches`, so it is materialized into every
consumer project. `architecture.md` documents `/.spec/learnings/` as
"corrections and patch artifacts". The directory is created by the framework,
named by a skill, described in the architecture doc — and unwritable by the
framework's own guard. In practice it exists containing only a `.gitkeep`.

## Expected Behavior

A pre-update check that claims to detect at-risk local framework changes detects
them regardless of commit state, since commit state does not determine merge
risk. Where it cannot determine risk, it says so rather than emitting a
confident SAFE.

A documented, framework-shipped archive path is writable through the sanctioned
lane, or it is not documented and not shipped.

## Violated Framework Intent

The check exists so an operator can decide, before an irreversible merge,
whether local work is at risk. A verdict that is blind to the most common form
of that work does not serve that intent; it actively defeats it, because SAFE is
read as "checked and clear" rather than "not examined".

`architecture.md` declares `/.spec/learnings/` the home for patch artifacts.
A guard that blocks writes to a framework-declared, framework-shipped surface
contradicts the ownership model the guard exists to enforce.

## Why This Is Framework-Owned

Both failures reproduce with only the framework checkout: a committed edit to any
file under `.claude/`, then the check; and an attempted write to the shipped
`learnings/patches` path. No consumer-app internals participate.

## Broken Systemic Contract

The framework's protection surface for local patches is unsound end to end. The
detector cannot see the risk, and the escape hatch it recommends is welded shut.
An operator following the documented workflow exactly is left with neither
warning nor archive, and receives an affirmative SAFE while unprotected.

The detector's specific error is using commit state as a proxy for merge risk.
Those are unrelated properties. Merge risk is determined by whether local and
upstream both changed a path since the merge base — a question `git status`
cannot answer, and one that requires a two-tree comparison against the upstream
ref the update is about to merge.

The guard's error is a scope mismatch: the sanctioned-path allowlist was derived
from runtime-state conventions and never reconciled with the non-runtime
surfaces the framework also ships under `.spec/`. `learnings/patches` is an
operator archive, not workspace runtime state, and the allowlist has no lane
for that category.

Both failures share the family already recorded against this framework: a
checker classifies on a signal that cannot carry the meaning assigned to it, and
reports a clean result while the property it names is unprotected.

## Scope Of The Framework Problem

- The detection basis of the pre-update check.
- The check's stated remedies, which share the uncommitted-only scope.
- The `.spec/` path guard's allowlist, which has no lane for framework-shipped
  non-runtime archive surfaces.
- The consistency of the trio: architecture doc, spec template, and guard, which
  currently disagree about whether `learnings/patches` is a real surface.

## Recommended Direction

Settle during planning; do not treat as decided.

1. Base the check on merge risk, not working-tree cleanliness. It runs inside a
   gated flow that has already captured the pre-merge ref and can fetch the
   upstream ref; a two-tree comparison can identify paths changed on both sides
   since the merge base — the actual at-risk set — and paths changed locally
   only, which merge cleanly. This run is a concrete case: three committed local
   patches were at zero risk because upstream had not touched those files since
   the merge base, and a truthful check could have said exactly that instead of
   an unfounded SAFE.
2. Do not emit SAFE for "not examined". Distinguish "no at-risk paths, verified
   against upstream" from "risk not determined".
3. Reconcile `learnings/patches` in one direction. Either open the guard lane so
   the shipped, documented archive is writable through the sanctioned path, or
   remove the directory from the spec template, drop the architecture-doc claim,
   and delete the skill's instruction to use it. The present three-way
   disagreement is the worst option.
4. Whichever direction is chosen, the skill's promise that patches there
   "survive updates" must be true or absent.

## Acceptance Criteria

- [ ] The check reports at-risk local framework changes that exist only as commits, not just as working-tree modifications.
- [ ] The check's verdict distinguishes verified-clear from not-determined, and never reports SAFE for the latter.
- [ ] Risk is computed against the upstream ref the update will merge, not from local working-tree state alone.
- [ ] Any archive path the framework ships and documents is writable through the sanctioned lane, or is removed from the template, the docs, and the skill's instructions together.
- [ ] Following the documented workflow exactly leaves an operator with either a real archive or an explicit statement that none is available.

## Constraints And Exclusions

- Do not resolve the archive tension by instructing operators to bypass the
  guard or write outside the sanctioned lane. The guard is correct to enforce a
  single allowlist; the allowlist is what needs settling.
- Do not widen the `.spec/` guard to a blanket allow. The runtime-state
  conventions it enforces are load-bearing.
- Do not weaken the check to a warning that always prints. An advisory that
  cannot be trusted is worse than none, because it trains operators to skip it.
- App-local remediation (how any one consumer stores its own patches) is out of
  scope.

## Sanitized Evidence Summary

- During a gated framework update, the pre-update check returned SAFE while
  three committed local patches to a framework skill were live. The check
  inspects only uncommitted working-tree changes, so committed patches are
  outside its detection basis entirely.
- The merge subsequently preserved those patches — but not because the check
  established that. Upstream had not modified the files since the merge base, so
  no conflict arose. The SAFE verdict and the safe outcome were unrelated.
- The archive path the check recommends, and which the framework ships via its
  spec template and documents in its architecture doc, is rejected by the
  `.spec/` path guard as non-conventional. It exists in consumer projects
  containing only a placeholder file.

## Framework Context Anchors

### Skills

- `.claude/skills/admin-pre-update-check/` — the detection basis and the archive instruction.
- `.claude/skills/admin-factory-update/` — composes the check as its advisory step and owns the merge range.
- `.claude/skills/admin-fetchmerge/` — establishes the upstream-preferred resolution the check exists to warn about.

### Documentation

- `.claude/docs/architecture.md` — `/.spec/learnings/` declared as "corrections and patch artifacts"; `/.spec/` ownership model.
- `.claude/docs/reference-index.md` — lookup map; consulted for the admin update surfaces.

### Workflow

- `.claude/workflow/.spec-template/` — ships `learnings/patches`, establishing it as a framework-materialized surface.

### Principles

- None consulted.

### Root Artifacts

- None consulted.

## Doc/Code Tensions

- `admin-pre-update-check` promises patches under `/.spec/learnings/patches/`
  "are preserved even if inline edits are lost", and `architecture.md` declares
  that path the home for patch artifacts. The `.spec/` path guard blocks writes
  to it. Three framework surfaces — doc, template, guard — disagree about
  whether the path is real.
- `admin-pre-update-check`'s description claims it reports "a SAFE verdict when
  the tree is clean". Its consumers read SAFE as "local changes are not at
  risk". Tree-clean and not-at-risk are different propositions, and the skill's
  own remedies assume the former while its purpose implies the latter.
- Terminology resolved: this issue concerns **local framework patches** — edits
  to `.claude/` framework software carried by a consumer — not `.spec/`
  corrections and not consumer app changes. The distinction matters because the
  three live under different ownership rules and only the first is subject to
  upstream-preferred merge resolution.
