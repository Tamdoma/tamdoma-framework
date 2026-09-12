---
name: admin-pre-update-check
model: claude-opus-4-8
effort: medium
description: |
  Analyzes committed, staged, unstaged, and untracked local .claude/ divergence against an exact upstream commit. Returns VERIFIED_CLEAR, LOCAL_DIVERGENCE, AT_RISK, or NOT_DETERMINED and owns the blocking halt or aggregate confirmation policy before a framework update.
lane: script
user-invocable: true
argument-hint: "[upstream_ref]"
---

!`cat "$(git rev-parse --show-toplevel)/${ARGUMENTS#/}"`

<!-- BEGIN INJECTED LIBRARIES -->

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-pre-update-check "$ARGUMENTS"`

<!-- END INJECTED LIBRARIES -->

# admin-pre-update-check

Determine whether an exact upstream framework revision overlaps local `.claude/`
work before any merge starts.

## Invocation

- **No arguments:** list staged, unstaged, and untracked `.claude/` changes
  plus archived patches. Report `NOT_DETERMINED` because no upstream
  object was analyzed; never report `VERIFIED_CLEAR`.
- **One upstream ref:** resolve `local_sha=$(git rev-parse HEAD)` and
  `upstream_sha=$(git rev-parse --verify <upstream_ref>^{commit})`, then run the
  analyzer with those two exact object IDs.
- **Two exact SHAs:** transaction-owned composition mode for
  `admin-fetchmerge`; pass the captured local and upstream object IDs directly.
- Any other arity is a usage error and halts.

The analyzer CLI itself always has exact two-SHA arity:

```bash
bun .claude/skills/admin-pre-update-check/scripts/run-risk-scan.ts "$local_sha" "$upstream_sha"
```

It emits a typed result with `verdict`, exact SHAs, `merge_base`,
provenance-separated at-risk path sets, their sorted union, local-only paths,
`confirmation_required`, and `indeterminate_reason`.

## Blocking Policy

1. Run the analyzer and retain stdout, stderr, and exit status.
2. If it exits nonzero with a typed `NOT_DETERMINED` result on stdout, show the
   result and **HALT**. If it exits nonzero with a structured diagnostic on
   stderr, show the entire diagnostic and **HALT**. Never infer empty changes
   from a failed command.
3. For `VERIFIED_CLEAR`, proceed without prompting.
4. For `LOCAL_DIVERGENCE`, proceed without prompting and say: "Local `.claude/`
   divergence does not overlap upstream changes for the analyzed SHAs only;
   this is not a general safety promise."
5. For `AT_RISK`, inspect `staged_at_risk_paths`, `unstaged_at_risk_paths`, and
   `untracked_at_risk_paths`:
   - If any is non-empty, **HALT**. Show each provenance set, require the
     operator to commit, archive, stash, move, or discard the mutable overlap,
     and require a fresh preflight after cleanup. Do not offer confirmation.
   - If all three are empty, show the sorted `at_risk_paths`, `local_sha`, and
     `upstream_sha` in one aggregate **BLOCKING** confirmation. Ask whether to
     merge the exact upstream object over this committed local divergence.
     Proceed only on explicit acceptance; decline or ambiguity halts.

`confirmation_required` must be true only for that committed-only `AT_RISK`
case. A confirmation belongs to one exact SHA pair and is never reusable.

## Preservation Remedies

Before cleanup or acknowledgement, offer explicit choices:

1. Export one commit to an operator-chosen lowercase archive filename:

   ```bash
   git format-patch -1 <sha> --stdout > .spec/patches/<lowercase-name>.patch
   ```

2. Export the complete committed `.claude/` delta from the reported merge base:

   ```bash
   git diff <base>..HEAD -- .claude/ > .spec/patches/<lowercase-name>.patch
   ```

3. Preserve the work on a named branch before updating.

Do not use bare `git format-patch -o` in the archive lane: subject-derived
filenames can contain uppercase characters and are rejected by the lane grammar.

For a consumer adopting the patch lane for the first time, park the enabling
patch at `/.spec/user/framework-patch-bootstrap.patch` before updating. After
the update, move it to `/.spec/patches/<lowercase-name>.patch`.
Detection does not depend on the archive lane already existing.

List existing files under `/.spec/patches/` when reporting remedies.
Patches are safe - they're stored in /.spec/patches/ (gitignored).

## Invariants

- `.claude/` is Git-tracked framework code.
- `/.spec/` is gitignored mutable user state.
- No result authorizes a symbolic or newly fetched upstream ref; callers merge
  the exact analyzed `upstream_sha`.
- No acknowledgement token or cross-skill resume state is persisted.
