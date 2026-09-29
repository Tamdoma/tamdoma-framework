# Brief-4: contract docs and surgical checksums

## 1. Goal

Cover plan D10: update the 5 agent/operator contract docs that enumerate the closed `path_class` set and the verify procedure, then surgically refresh `checksums.json` for the touched hook files. Prerequisite units 1-3 (sources, hook tests, pretool tests) have landed before this worktree was cut; checksums must follow the last hook-tree write.

## 2. Numbered acceptance criteria

1. Each of the 5 docs names `write-destination` alongside `workspace-artifact-root` with security-only, no-existence semantics, and no stale single-value claim remains in any of them (shown by grep).
2. The 2 orchestrator verify procedures state that destinations are verified security-only and stay listed in `verified_inputs`.
3. `checksums.json` entries match the landed content of exactly the touched hook files; `bun run hooks:parity` passes.
4. No other file is modified.

## 3. Read-first list

- `.claude/docs/input-manifests.md` (Schema Reference, Path Classes, Path Security Rules, Hook Validation)
- `.claude/workflow/orchestrator/handoff-schema.md` (`path_class` bullet), `input-manifest.md` (qualifier and validation sections), `input-resolution.md` (Verify step), `invoke-contract.md` (verify rule)
- `.claude/hooks/scripts/generate-checksums.ts` (the exported `generateChecksum`)
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/redirect-crawl-input/write-destination-inputs/plan.md` (D10, checklist items 10-15)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy: the existing `workspace-artifact-root` sentences in each doc (extend the sentence, match its voice). Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

Prerequisite: units 1-3 landed. Owned paths: the 5 docs below plus `.claude/hooks/checksums.json`. No shared test resource. No code or test behavior changes.

- `.claude/docs/input-manifests.md`: closed-set sentence, Path Classes paragraph, existence-validation paragraph, hook-validation step 4.
- `.claude/workflow/orchestrator/handoff-schema.md`: the `path_class` bullet.
- `.claude/workflow/orchestrator/input-manifest.md`: qualifier sentence, validation paragraph, and any example list.
- `.claude/workflow/orchestrator/input-resolution.md`: Verify step for ordinary vs classed paths.
- `.claude/workflow/orchestrator/invoke-contract.md`: the verify rule for classed paths.
- `.claude/hooks/checksums.json`: update only the entries for files this leaf changed under `.claude/hooks/` (sources from unit 1, the 2 test files from units 2-3) using the exported `generateChecksum`; never full-regenerate.

Interfaces: `generateChecksum(path)` from `.claude/hooks/scripts/generate-checksums.ts` (read the file for exact signature and entry format before use).

## 5. Do-not, reasons and exceptions

- No code, test, subroutine, skill, route, or `extension.yaml` edits. Reason: earlier units own them; this unit is docs plus generated entries. Exception: none.
- No full `checksums.json` regeneration. Reason: regen on a drifted base commits upstream noise; surgical update only. Exception: none.
- No rewording beyond the `path_class`/`verified_inputs` claims in the 5 docs. Reason: minimal diff; sibling claims are not stale. Exception: a sentence that directly contradicts the new semantics (report it).
- No new docs or index lines. Reason: nothing new to index. Exception: none.
- On any conflict between this brief and the live code, return a mismatch with evidence instead of changing scope or an interface. Exception: a revised brief from B authorizing the change.

Restated: 5 doc surfaces plus surgical checksum entries only, because everything else is landed and owned; the only way out of scope is a revised brief from B.

## 6. Ordered steps

0. `bun install` in the worktree root.
1. Read every section-3 path (criteria 1-4).
2. Edit the 5 docs, one file at a time; after each, grep it for `path_class`, `path class`, `workspace-artifact-root`, and `existence` and resolve every stale claim (criteria 1-2).
3. Final grep across all 5 docs for single-value phrasing (`only supported value is`, `only.*workspace-artifact-root`, `No other`) proving nothing stale remains; paste output (criterion 1).
4. Read `generate-checksums.ts`, update only the touched entries, `git diff checksums.json` to confirm entry-only changes (criterion 3).
5. Section-7 command (criterion 3).
6. `git status --short` to prove no other file changed, then `git add` only owned paths and commit with message `write-destination-inputs: contract docs and checksums (U4)`.

Advisory size: about 6 files, under 24 turns. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

The changed-test command only, from the worktree root:

```bash
export AKROGON_BASE=67f9c6f64ecdaa0ff577e7197f82fee6f063df53; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted grep and command outputs, and exactly one commit holds only owned paths. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
