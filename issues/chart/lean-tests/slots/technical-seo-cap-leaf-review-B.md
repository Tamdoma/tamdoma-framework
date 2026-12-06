# technical-seo-cap leaf review, slot B (2026-12-06)

## 1. Rebuttal

- R1. "About 386 KB" (merged Q2, repeated at `brief.md:15`). My `gzip -9` sizes sum to 388,051 bytes. Small, but the brief states it as fact.
- No merged line misstates my notes.

## 2. Leaf defects

- L1. `brief.md:21` forbids any change under `.claude/skills/test-audit-technical-seo/scripts/`. `brief.md:23` requires both capture paths to stage unpacked files. One of them is `scripts/capture-page-inventory-ingest.ts:113` (`stageBundle`, copy at `:120`), inside that folder. The two criteria cannot both pass. Fix: criterion 3 names the ingest and sitemap scripts, or excepts this capture script.
- L2. `brief.md:21` says each reader stages through the helper. `brief.md:11` lists `stop-recordings.test.ts`, which reads only recordings (`stop-recordings.test.ts:20-21`, `:61-66`) and stages no bundle. The criterion cannot be met literally. Fix: "each reader that copies a bundle's `raw/` folder".

Checked and fine: `ingest-spider-findings.test.ts:692` and `:708` read the staged copy, and `validate-handoff-schema.test.ts:6218-6226` checks file presence in the staged folder. The release keeps `.claude/hooks/tests`, so a helper under `design.md:20`'s folder resolves for the capture script.
