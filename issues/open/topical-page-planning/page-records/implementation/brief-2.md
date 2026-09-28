# Brief U2: research plus skill docs

## 1. Goal

Update the agent docs that teach research and skill behavior for page records: plan C1/C2/C4/C5 doc rows (checklist 15, 17, 18). No code.

## 2. Numbered acceptance criteria

1. `search-pools-citations.md` demands page records with the exact shape, group rules, derived wording, internal `route_key`, and 3:1 / 2:1 minimums.
2. `arch-differentiate-satellite-anatomy` SKILL.md, `kit/quickref.md`, and `process.md` describe record routing, record/QA titles, hash-order parenting for record-less kinds, persisted metadata, and the new capacity halt, with no remaining sentence claiming slug pools, title-from-slug, or build-order modulo for those kinds.
3. `arch-discover-providers` SKILL.md plus `subroutines/finalize/build-pools-file.md` describe the `page-records.json` pool and every page-record halt with its detail format.
4. `contracts:verify` passes; a grep for stale claims across the seven files returns only intentionally kept legacy lines.

## 3. Read-first list

- The seven files named in section 4 (read each fully before editing)
- Plan decisions D1, D4, D5, D7, D8, D9 at `issues/open/topical-page-planning/page-records/plan.md`
- Copy pattern: the existing halt-code table rows in `process.md` and `build-pools-file.md`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns (body text only, frontmatter and manifest blocks untouched): `arch-discover-providers/subroutines/discovery/search-pools-citations.md`, `arch-differentiate-satellite-anatomy/SKILL.md`, `arch-differentiate-satellite-anatomy/kit/quickref.md`, `arch-differentiate-satellite-anatomy/process.md`, `arch-discover-providers/SKILL.md`, `arch-discover-providers/subroutines/finalize/build-pools-file.md`. Prerequisites: none. Binding facts (use verbatim where quoted):

- Record: `{subject,title,slug,group,page_kind,route_key,source_url,observed_at}`; kinds `article,topic_hub,topn_list,comparison`.
- `topic_hub` and `topn_list` declare their own group; `article` names a `topic_hub` group; `comparison` names a `topn_list` group; group match is exact string equality.
- Titles and slugs are wording derived from the sourced subject, not quotes; `route_key` stays internal and never appears in a slug.
- Minimums: at least 3 article records per `topic_hub` group, at least 2 comparison records per `topn_list` group.
- Frozen file `pools/page-records.json`, one per network; sizing sums across sharing sites.
- Halts: `POOLS_SCHEMA_INVALID` (bad value, duplicate slug/title, dangling group naming child slug and group, group below minimum naming group/have/need); `POOL_COUNT_INSUFFICIENT` as `page-records.json: have <n> need <sum>`; `POOL_SMELL_FAILED` on record titles/slugs; `PAGE_RECORD_GROUP_CAPACITY` with site, page kind, need, have.
- Sitemap: sections plus pages selected together; record titles used; QA titles from question/topic text; `provider_review`/`service_city` parents in seeded-hash order round-robin; entries persist `record_id,subject,group` (sections persist `group`).

## 5. Do-not, reasons and exceptions

- Do not touch code, schemas, fixtures, or the four writer `page-kind-*.md` files: other units own them; overlap causes conflicts.
- Do not alter YAML frontmatter, `inputs:`/`outputs:` manifests, or catalog tables beyond the edited rows: contract checks parse them.
- Do not rewrite untouched sections: minimal diffs keep review honest.
- Do not commit anything under `issues/`: the phase gate refuses it.
- On any conflict between this brief and the plan, return a mismatch with file, line, and smallest fix instead of changing scope; the exception is a revised brief from B authorizing the change.
- Restated: code and writer docs stay out because parallel waves share the lane; frontmatter stays intact because the contract gate parses it; diffs stay minimal because review must see intent; mismatches return to B because only B revises the contract.

## 6. Ordered steps

1. Rewrite the record-relevant procedure bullets in `search-pools-citations.md` (criterion 1).
2. Update the routing/title/parenting/failure passages in the three anatomy docs (criterion 2).
3. Update the pool inventory plus halt details in the two provider docs (criterion 3).
4. Grep every touched file for `slug pool`, `titleize`, `title-from-slug`, `modulo`, `index %` and fix each stale sentence about record/QA kinds; keep legacy-kind sentences (criterion 4).
5. Run section 7 commands; repair only this unit's files. About 7 files, under 24 turns; beyond that return a mismatch with evidence.

## 7. Commands

From the worktree root, after `bun install`:

```sh
export AKROGON_BASE=ce0e1b6550c7b1f96a034209234c829cf349d4f5
grep -rn "slug pool\|titleize\|title-from-slug\|modulo\|index %" .claude/skills/arch-differentiate-satellite-anatomy/SKILL.md .claude/skills/arch-differentiate-satellite-anatomy/kit/quickref.md .claude/skills/arch-differentiate-satellite-anatomy/process.md .claude/skills/arch-discover-providers/SKILL.md .claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md .claude/skills/arch-discover-providers/subroutines/finalize/build-pools-file.md
bun run hooks:parity && bun run contracts:verify
```

Run only these, never the full suite.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with the grep output plus gate result pasted. Paste one line per file saying what changed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
