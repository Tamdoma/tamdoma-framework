# Sub-brief 1 (U1): audit orphan rule — map-sitemap-membership.ts

## 1. Goal

Implement plan decision D4 for leaf `built-link-orphans`: the sitemap-membership
mapper stops reading `Inlinks === 0` and judges each sitemap member by its
`Hyperlink` rows. Worktree: `/home/ivan/.akrogon/worktrees/framework/built-link-orphans-u1`.

## 2. Acceptance criteria

1. `LINK_REQUIRED_COLUMNS` includes `Source`; a link export without a `Source`
   column produces exactly one `data_not_available` finding (existing gap path).
2. Per member, `hyperlinkRows` = count of link-export rows with
   `Type === 'Hyperlink'` and `Destination === <member address>`.
   `hyperlinkRows < Inlinks` (the member's `Internal:All` `Inlinks`) lists the
   member in a new `link_export_incomplete` array of the `sitemap_membership`
   section — never in `orphans`, never as a `findings[]` item.
3. Otherwise (`hyperlinkRows >= Inlinks`) the member is an orphan when no
   `Hyperlink` row has an internal Source that differs from Destination after
   stripping `#fragment` from both. "Internal" = same URL host as the
   Destination, compared via `new URL`; non-HTTP(S) schemes and unparseable
   Sources count as not-internal. Orphans keep facts `sitemap_only_orphan`,
   their `findings[]` item and `internal_all_inlinks` evidence.
4. `link_export_incomplete` entries carry facts plus `hyperlink_rows` and
   `internal_all_inlinks` evidence fields; the array is always present on the
   section (empty allowed).
5. `bun test ./.claude/skills/test-audit-technical-seo/test/sitemap-membership.test.ts`
   passes 10 tests, 0 fail. (It is red 4-fail before your change.)
6. Classification order unchanged: `member_without_internal_row` and
   non-indexable/non-200 members stay `bad_members` and never enter the orphan
   or incomplete lists (the bad-member branch `continue`s first).

## 3. Read-first list

- `.claude/skills/test-audit-technical-seo/scripts/map-sitemap-membership.ts` — the file to change
- `.claude/skills/test-audit-technical-seo/test/sitemap-membership.test.ts` — expectations (do not edit)
- `.claude/skills/test-audit-technical-seo/kit/fixtures/triage-rule-edges/raw/all_inlinks.csv`, `internal_all.csv` — real column shapes
- `.claude/skills/test-audit-technical-seo/scripts/lib/parse-csv.ts` — the CSV reader in use
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

Existing pattern to copy: the `orphans.push({...})` MemberFinding literal in
`map-sitemap-membership.ts` — the incomplete entry uses the same shape.

## 4. Change list and needed interfaces

- `map-sitemap-membership.ts`:
  - `LINK_REQUIRED_COLUMNS` gains `"Source"`.
  - `SitemapMembership` interface gains `link_export_incomplete: MemberFinding[]`.
  - In the members loop after the bad-member branches: count hyperlink rows
    per member (exact `Destination` string equality, same as member keying);
    `hyperlinkRows < inlinks` -> `link_export_incomplete.push({address,
    facts: ["link_export_incomplete"], hyperlink_rows, internal_all_inlinks})`;
    else orphan iff no row's stripped Source is internal and != stripped
    Destination.
  - Section literal gains `link_export_incomplete`.
  - `findings.findings.push(...)` keeps `...badMembers`, `...missing`,
    `...orphans` — incomplete is never appended.
- Interfaces: `MemberFinding` already allows extra evidence keys. No other
  file consumes the section in-repo.
- Chunks that must land first: none (wave 1).
- Owned paths: `map-sitemap-membership.ts` only. The test file is committed
  and owned by A — write and edit no test.
- Shared test resource: none.
- Creation commit: 1f9002f596602d03cb7943024e46539966243d2b

## 5. Do-not, reasons and exceptions

- Do not edit `test/sitemap-membership.test.ts` or any fixture bundle — tests
  are A's; a red test after correct code is a mismatch, return it with
  evidence.
- Do not change member discovery (`XML Sitemap` rows), missing-member logic,
  or the gap path semantics — only the column requirement and the
  orphan/incomplete classification.
- Do not add dependencies; `new URL` covers the internal check.
- Do not run `git stash` — stashes are shared across worktrees; commit WIP
  instead and `git reset --soft <creation commit>` before returning one
  commit.
- Return a mismatch with evidence instead of changing scope/interface; the
  exception is a revised brief from A.

## 6. Ordered steps

1. Install deps once: `bun install --frozen-lockfile --backend=copyfile`.
2. Edit `map-sitemap-membership.ts` per section 4.
3. Run `bun test ./.claude/skills/test-audit-technical-seo/test/sitemap-membership.test.ts`;
   expect 10 pass 0 fail.
4. Commit your chunk on the current branch with a conventional message; no
   `Test-Change:` trailer needed (you change no test file).

Advisory size: 1 file, under 6 turns.

## 7. Commands

- `bun test ./.claude/skills/test-audit-technical-seo/test/sitemap-membership.test.ts`

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the
`check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

10 tests pass, 0 fail, and the diff is one file. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
