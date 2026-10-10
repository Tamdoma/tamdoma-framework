# Design: manifest-deterministic

## Binding decisions, verbatim
From `issues/chart/verify-speed/forks/verify-shape.md`, Taken round 3, operator 2026-10-08: "1a | 2a | 3a | 4a |"
- 2a: framework leaf. Binding order: reproduce a timestamp-only `checksums.json` rebase conflict on synthetic revisions, list causes of recent solo merges from `issues/` evidence, make the manifest deterministic (drop `_generated`), keep real hash differences and genuine conflicts (no auto-resolve), record leaves per verify after. Find the manifest's consumers before changing entries.
- 1a: no dependency map or selector at merge. Every merge runs the full verify; one run covers the batch.
Excluded here: 3a lanes (verify-lanes), 4a pile rules (verify-pile-rules), round 4 1b (hot-suite-concurrency), round 4 3 (akrogon merge-covers).

Standing design: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`. Interpretation for this leaf: the reproduction is a real `git rebase` on throwaway revisions, not a mock (git mechanics checked by probe P3 in the fork); the fail-first rule applies (criterion 1 shows the conflict before the change and the clean rebase after); no test asserts a count of manifest entries; LESSONS.md 2026-09-26 "surgical checksum updates beat full regen on a drifted base" still holds and is not changed here.

## Leaf architecture
- Owned: `.claude/hooks/scripts/generate-checksums.ts` (drop `_generated` from `ChecksumData` and the written object; keep `_version` and sorted-or-walk-order `files` stable), the committed `.claude/hooks/checksums.json` regenerated once without the field, a test under `.claude/hooks/tests/` (runs in `hooks:selftest`, a blocking `checks` command) for criteria 1-3, and the report section for criterion 4.
- Consumers inspected at charting, 2026-10-08: no runtime reader of `.claude/hooks/checksums.json` was found; `checksum-utils.ts:13` and `checksum-utils.test.ts` use `.spec/checksums.json`, a different file; `validate-spec-path.ts:60` also names `.spec/checksums.json`. The hook manifest is named only in `generate-checksums.ts:11`, `AREA.md:27` and `README.md:49,202` (C). The leaf re-checks this before editing and keeps any reader it finds working.
- File order: if `getTsFiles` walk order can differ between machines, sort the keys so identical inputs give identical bytes.
- Exclusions: no change to which files are hashed, no change to akrogon, no merge driver or `.gitattributes` auto-resolve.
