# Brief-3: shared-write overlap list (U3, wave 2)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/verify-lanes-u3` (detached at the leaf HEAD after U1+U2 land; starts only when A spawns it).

## 1. Goal

Produce the C5 shared-write overlap list: every fixed path each lane's scripts write, showing no two lanes write the same one. Plan decision D7 (static report artifact, not a gate; fixed paths only, excluding `mkdtemp`/`os.tmpdir`/pid-suffixed scratch; per-lane write-indicator sweep). Starting points from the design: the audit fixed `.temp` root is used by one script only, variant-review cases have unique `outDir`, the mojibake scanner reads markdown only and skips `node_modules`.

## 2. Numbered acceptance criteria

- AC1: The draft lists, per lane (four heavies plus rest), every fixed write path found by sweeping each reachable leaf script body and its directly-invoked files for `--output`/`--out` args, `outDir`, `.temp/`, `.e2e-evidence`, `writeFile`/`writeFileSync`/`mkdir` targets, and `>` redirects. Each path carries the evidence pointer (`script name` plus `file:line`).
- AC2: The draft states the disjointness verdict across the five lanes with the comparison shown (each fixed path appears under exactly one lane), or names every shared path with both lanes and the evidence pointers when the sweep finds one.
- AC3: Excluded scratch (per-run temp dirs, pid-suffixed files, Playwright default output dirs scoped to one suite) is listed separately with one-line reasons, not silently dropped.
- AC4: Every quoted search command in the draft was rerun verbatim and its hit set reproduced (no `|` without `-E`, no unquoted globs).

## 3. Read-first list

- `package.json` (landed `framework:verify:core` and `framework:verify:rest` bodies in this worktree)
- Plan D7 (copied into section 1, not pointed at)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy: sweep one lane fully before starting the next; record evidence pointers as found. Open the docs index only for a gap in this list.

## 4. Change list and needed interfaces

- Deliverable: untracked draft at `<worktree>/u3-artifacts/overlap.md`. A moves it to `<leaf>/implementation/overlap.md` after validation.
- Lane expansion: the five lane roots are the core body tokens; rest members are the rest body tokens; each token's script body is the sweep root.
- Owned paths: `u3-artifacts/` only. Shared test resource: none (static inspection, no runs). Lands first: U2 (final lane membership, already in this worktree's HEAD).

## 5. Do-not, reasons and exceptions

- Do not commit anything: the deliverable is a leaf artifact, not branch code, and any commit pollutes the lane. Exception: none.
- Do not edit repo files: this unit only reads. Exception: none.
- Do not run suite commands: the sweep is static; live behavior is U4's unit. Exception: `grep`/`rg`/read-only inspection only.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface. Exception: a revised brief from A authorizing that change.
- Restated: no commits so the lane stays clean; no edits so the inspected HEAD is the landed one; no runs so this static unit cannot perturb later timing; scope changes come back as mismatches unless A revises this brief.

## 6. Ordered steps

1. Read the landed core/rest bodies; expand the five lane member lists (AC1).
2. Sweep lane by lane for write indicators; record path plus evidence pointer per hit (AC1).
3. Cross-compare the five lists; write the verdict with the comparison shown (AC2).
4. List excluded scratch with reasons (AC3); rerun each quoted search verbatim (AC4).
5. Write the draft to `u3-artifacts/overlap.md`; confirm `git status` shows no tracked modification.

Advisory size: about 1 deliverable and under 12 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

The resolved changed-test command is not applicable: this unit modifies no repo file. If that changes, run from the worktree root with the base exported:

```sh
export AKROGON_BASE=9a2eaadc195c06c31229ab4c9e572044fb8bf18e
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Otherwise record section 7 as not run with the reason.

## 8. Done-when, evidence and report

Done when AC1-AC4 hold, the draft sits untracked at `u3-artifacts/overlap.md`, and no commit was made. Return the draft's absolute path. The report links C5 to the draft with the verdict and the rerun-verbatim searches pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
