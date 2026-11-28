# Brief 2: copy-review schema, reader and seal command

Worktree: `/home/ivan/.akrogon/worktrees/framework/copy-review-record-u2` (created at commit `c6a2f1b9e3` — implement everything there, commit there). NOTE: your worktree starts from a lane commit that already contains worker U1's `--units`/scope implementation in `check-review-edit.ts`; do not re-implement it.

## 1. Goal

Implement plan decisions D1–D4 of the copy-review-record leaf: the copy-review record schema, the reader library, and the seal CLI. Three new files, no edits to existing files.

## 2. Numbered acceptance criteria

The planned tests already committed in `.claude/hooks/tests/review-copy-edit.test.ts` must pass (you write and edit NO test — a wrong or red planned test is a mismatch returned to me):

1. "copy review seal > a review run seals in-scope pages...": the seal CLI exits 0, writes `00-network/copy-review.json` entries keyed `site-1/alpha`/`site-1/beta` whose `body_sha256` equals the hash of the page file body, carrying the handoff id and log path; the out-of-scope gamma entry is byte-unchanged. "a handoff without unit_ids seals the whole lane": all three pages seal.
2. "copy review seal refusals": each of `check_failed`, `review_log_not_done` (two variants), `evidence_check_failed`, `scope_mismatch` prints `COPY_REVIEW_SEAL_REFUSED <reason>` and exits non-zero writing nothing; the no-record case prints a line containing `COPY_REVIEW_NO_RECORD` and exits 0 writing nothing.
3. "copy review reader": `copyReviewDue` returns `{ kind: 'checked', due: [] }` when clean, exactly `['site-1/beta']` after its reassembly, `[]` after a meta-only change, `['site-1/gamma']` when its entry is removed, `{ kind: 'no-record' }` when the file is absent.
4. The 13 pre-existing tests in that file and the whole `check-review-edit-selection.test.ts` file stay green.

## 3. Read-first list

- `.claude/skills/write-review-copy/scripts/check-review-edit.ts` — CLI conventions (usage/exit 2, findings stdout exit 1, `import.meta.main` block); the satellite `scope` the record now stores.
- `.claude/workspaces/seo/satellite-network/lib/body-binding.ts` — the walk shape the reader mirrors: `siteArtifactRoot(networkId, siteId)` + `/04-content`, manifest `pages[]` rows, `readJsonOrNull` pattern.
- `.claude/workspaces/seo/satellite-network/lib/network-paths.ts` — `siteArtifactRoot`.
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — `pageBodySha256` (~L1496).
- `.claude/skills/_shared/libraries/page-evidence.ts` — `checkPageEvidence` and its reason names.
- `.claude/hooks/infrastructure/log-facts.ts` — `parseLogFacts` (exported, L368), `UnresolvedLogFacts`. Precedent for skills importing hooks infrastructure: `.claude/skills/_shared/libraries/satellite-review-records.ts` imports `hash-canonical`.
- `.claude/skills/_shared/libraries/atomic-write/index.ts` — `writeJsonAtomic` (async).
- `.claude/skills/write-satellite-content/data/page-evidence.schema.json` — schema header conventions.
- `.claude/hooks/tests/review-copy-edit.test.ts` — the committed proof (the fixture builders tell you exactly what the seal sees).
- `ponytail.md` in `/home/ivan/.pi/agent/skills/implement-issue/`.

## 4. Change list and needed interfaces

Owned paths (all new files, nothing else):

**A. `.claude/skills/write-satellite-content/data/copy-review.schema.json`**

Record shape: `{ _schema_version: '1.0.0', entries: { "<site>/<slug>": { body_sha256, handoff_id, log_path } } }`. Same header convention as the sibling schemas: `$schema: https://json-schema.org/draft/2020-12/schema`, `$id: https://tamdoma.local/schemas/write-satellite-content/copy-review.schema.json`, `title`, `type: object`, `additionalProperties: false`. `_schema_version` const `"1.0.0"`; `entries` object whose values are objects with required `body_sha256` (string, pattern `^[0-9a-f]{64}$`), `handoff_id` (string, minLength 1), `log_path` (string, minLength 1), `additionalProperties: false`.

**B. `.claude/workspaces/seo/satellite-network/lib/copy-review.ts`**

```ts
export const COPY_REVIEW_NO_RECORD: string;
export type CopyReviewDue = { kind: 'no-record' } | { kind: 'checked'; due: string[] };
export function copyReviewDue(networkId: string, siteIds: readonly string[]): CopyReviewDue;
```

Behavior: reads `<network_root>/00-network/copy-review.json` where the network root is `dirname` of `siteArtifactRoot(networkId, <first walked site>)` — no: mirror `staleBodyBindings` exactly: for each site, `join(siteArtifactRoot(networkId, siteId), '04-content')`; the record file path is derived from the same artifact root's network dir (the parent of the site dir). The tests assert: file absent → `{ kind: 'no-record' }` (nothing checked); file present → walk each site's current `weave-manifest.json` `pages[]` in order, collecting `<site>/<slug>` where the entry is missing, the entry's `body_sha256` differs from `pageBodySha256(join(contentDir, 'pages', slug + '.md'))`, or the page file is unreadable (treat as due — fail closed). `COPY_REVIEW_NO_RECORD` is the exact string constant the seal prints; the tests only assert `.toContain('COPY_REVIEW_NO_RECORD')` on the seal output, so shape the constant as a single line starting with that marker and describing that no copy review record exists and nothing was checked. Validate the record against the schema (compile with Ajv2020 from the sibling pattern in page-evidence.ts); a corrupt or schema-invalid record throws — never reads as absent. Sites without `04-content` or a pages array walk nothing. Meta description and non-body bytes never compare.

**C. `.claude/skills/write-review-copy/scripts/seal-copy-review.ts`**

CLI: `seal-copy-review.ts <network_root> <before.json> <log_path> <handoff_path>` (positional, `check-review-edit.ts` conventions; usage errors print usage to stderr and exit 2). Order of operations:

1. Validate args.
2. `<network_root>/00-network/copy-review.json` absent → print the reader's `COPY_REVIEW_NO_RECORD` line to stdout, exit 0, write nothing. (Import the constant from `../../../workspaces/seo/satellite-network/lib/copy-review.ts` — compute the correct relative path.)
3. Spawn the real check: `bun <absolute path of check-review-edit.ts> check satellite <network_root> <before.json>` plus `--units <comma-joined scope>` when the before record carries `scope` (read the record JSON; `scope` is the sorted id array U1 writes). Non-zero exit → refuse `check_failed` quoting its output lines.
4. Parse `<log_path>` with `parseLogFacts(content, null)`; unparseable (UnresolvedLogFacts or any throw), `outcome` not DONE, or coverage kind not `complete` → refuse `review_log_not_done` with a short detail.
5. Scope equality as sets: `handoff.inputs.unit_ids` (array, may be absent) vs the before record's `scope`. Both absent → whole lane, matches. One absent or different sets → refuse `scope_mismatch` naming both sides.
6. Scope pages: whole lane — every `<site>/<slug>` from each `<site>/04-content/weave-manifest.json` `pages[]` under the network root (glob `*/04-content/weave-manifest.json`; `00-network` never matches, it holds no `04-content`); scoped — the scope ids, splitting site at the first slash. For each page in order: `checkPageEvidence({ slug, evidencePath: <site>/04-content/evidence/<slug>.json, pageBodySha256 })` where the hash is `pageBodySha256(<site>/04-content/pages/<slug>.md)` or `null` when the file is unreadable (wrap in try). Not ok → refuse `evidence_check_failed` naming `<site>/<slug>` and the reasons.
7. Merge: read the existing record, replace/write `entries[<site>/<slug>]` = `{ body_sha256: pageBodySha256 of the page file, handoff_id: handoff.id, log_path: <log_path argument> }` for each in-scope page, leave all other entries untouched; write with `writeJsonAtomic` validated against the schema in A. Print `COPY_REVIEW_SEALED <count>` to stdout (the tests assert only `.toContain('COPY_REVIEW_SEALED')`), exit 0.

Refusals print `COPY_REVIEW_SEAL_REFUSED <reason> <detail>` (stderr or stdout) and exit 1, writing nothing — no writes happen before step 7.

The handoff JSON carries `id` and `inputs.unit_ids`; the test fixtures write exactly that shape.

## 5. Do-not, reasons and exceptions

- Do not write or edit any test — tests are locked; a wrong or red planned test is a mismatch, return it with evidence. Exception: none.
- Do not edit `check-review-edit.ts` or any other existing file — U1 owns it and it is already correct in your worktree. Exception: none.
- Do not duplicate the log-facts parsing rules — one contract, `parseLogFacts` is it. Exception: none.
- Do not use `pageBodySha256` on body files (`bodies/*.body.md`) — it throws on frontmatter-less files; the seal only ever hashes `pages/*.md`. Exception: none.
- Do not make `copyReviewDue` async or change its signature — the plan locks the sync shape. Exception: none.
- Return a mismatch with evidence instead of changing scope or interfaces. Exception: a revised brief from A.
- Never run any `git stash` subcommand — every worktree shares one stash. To set work aside: commit as WIP and, before returning, `git reset --soft c6a2f1b9e3` and make the unit's single returned commit.

## 6. Ordered steps

1. Read the files in section 3.
2. Write the schema (A).
3. Write the reader (B).
4. Write the seal (C).
5. Install deps in your worktree (`flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`), run the section-7 commands, iterate until green.
6. Commit one commit in your worktree, message starting `feat(copy-review-record): copy review record schema, reader and seal`.

Advisory size: 3 files, under 30 turns.

## 7. Commands

- `bun test --timeout=30000 ./.claude/hooks/tests/review-copy-edit.test.ts` — must end with every test passing (23 tests total: 13 pre-existing + 10 new).
- `bun test ./.claude/hooks/tests/check-review-edit-selection.test.ts` — 6 pass 0 fail.

Keep command output through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

All tests green, one commit exists in your worktree, and you return the commit id plus this report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
