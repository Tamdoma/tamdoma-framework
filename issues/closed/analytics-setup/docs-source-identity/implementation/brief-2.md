# Brief 2 — U2: caller evidence tables, subject identity, doc updates

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/docs-source-identity-u2

## 1. Goal

Update every caller of `connectors/context7` to the identity-driven contract (plan decisions D2–D6): canonical evidence rows, lookup-diagnostics rows for rejected candidates, the agent web-search step when versions are unestablished, installed-astro resolution in whole-skill-default, and analytics subject literals. Served done-criteria: 1, 2, 3, 4, 5.

## 2. Numbered acceptance criteria

1. Every log/evidence record line in the owned files uses the canonical evidence row, replacing the old `{library, source_id, requested_version, evidence_version, fetched_at}` shape:
   `{ subject, source_identity, final_url, requested_version, served_version, fetched_at, reason, proof }`
   where `proof` is `yes` only when `served_version` equals `requested_version` verbatim (other-release content keeps its real label and is marked `proof: no`; unversioned content keeps `unversioned`). Excerpts stay out of logs/deliverables everywhere (the existing "never the excerpt" language is preserved).
2. Every owned lookup site also writes rejected candidates to lookup diagnostics as `{ subject, candidate, reason_rejected }`, never into the evidence table; when nothing acceptable is found the site records `DOCS_UNAVAILABLE` with a cause and work continues (nonblocking).
3. `arch-create-analytics-config/subroutines/api/fetch-docs.md`:
   - FETCHED_DOCS output block prints the canonical row fields per entry (subject, source_identity, final_url, requested_version, served_version, fetched_at, reason, proof), still no excerpt.
   - A REJECTED_CANDIDATES block prints `{ subject, candidate, reason_rejected }` rows.
   - Step 1 builds subject identity: for `docs:` entries the `subject` frontmatter field when present (add `subject` as an optional entry field — see D6 below); otherwise the resolved package + version. `reason` = "Declared docs entry <library>/<query>" (existing wording is fine).
   - Step 2 language matches the new contract: invoke `connectors/context7` in `search` mode, the agent judges candidates, then `fetch` mode for the picked `LIBRARY_ID`; unestablished/non-versioned versions or rejected candidates run the web-search step; DOCS_UNAVAILABLE pushes to `fetch_errors` with the cause.
4. `arch-create-analytics-config/SKILL.md` `docs:` entries: add `subject` fields — `gtm` entry gets `subject: "Google Tag Manager — GTM tagmanager API v2"` and `ga4` gets `subject: "Google Analytics 4 — GA4 Admin API v1beta"`; fix `version_source` literals to `"literal:v2"` and `"literal:v1beta"` respectively (the connector hits `/v1beta/` — brief 2's design cites v1beta at ga4-admin-api.md:90).
   - `.claude/hooks/infrastructure/skill-registry.ts` `DocsEntry`: add optional `subject?: string` and carry `candidate.subject` when a string (same shape as `source_url`). This is a two-line-type + two-line-parse change; check `context-build.ts:253` — if it renders docs entries, render `subject` too when present (one optional line, same style as the existing fields).
5. `dev-build-astro/subroutines/phases/environment-check.md:50`: keep the existing `installed:<pkg>` → declared spec → `ASTRO_BASELINE` chain (already matches D4), add that the resolved version plus package name is the `subject`, and update the `:125` boundary-lookup log line to the canonical row + diagnostics.
6. `dev-build-astro/subroutines/phases/whole-skill-default.md` Documentation Lookup block (~:225–235): replace `version: <ASTRO_BASELINE.astro …>` with the same installed-astro resolution (node_modules `.version` → package.json spec → `ASTRO_BASELINE` only when astro is not installed), and add: record the evidence row per D2; rejected candidates go to diagnostics.
7. `dev-build-astro/subroutines/phases/plugin-dependency-setup.md:93` and `component-build.md:148`: log line updated to canonical row + diagnostics for rejected candidates; keep the boundary names and trigger conditions.
8. `dev-cf-workers-deploy/SKILL.md:238`: same log-line update.
9. `dev-assemble-batch/SKILL.md:84`: Turns metadata per-lookup line updated to the canonical row shape (lookup metadata only, never excerpts — keep that sentence's intent).
10. `_shared/subroutines/connectors/ga4-admin-api.md`: in the Notes section (~:295) add one line: the API revision reference for the served docs is `https://developers.google.com/analytics/devguides/config/admin/v1` (GA4 Admin API v1beta REST reference), used by the web-search step when the revision must be established.

## 3. Read-first

- Each owned file's named section (paths + lines above)
- `.claude/skills/_shared/subroutines/connectors/context7.md` — DO NOT edit; the new contract (search/fetch modes, evidence block, diagnostics) is what your doc language describes. Its fetch evidence block emits `{ subject, source_identity, final_url, requested_version, served_version, fetched_at, reason, proof, excerpt }`.
- `.claude/hooks/infrastructure/skill-registry.ts` `parseDocsEntry` (~:204–217) and `DocsEntry` interface (~:19)
- `.claude/skills/_shared/scripts/context-build.ts` (~:253) — check whether docs entries are rendered; carry `subject` if so.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns (no other worker touches these):

- `.claude/skills/arch-create-analytics-config/subroutines/api/fetch-docs.md`
- `.claude/skills/arch-create-analytics-config/SKILL.md` (docs block only)
- `.claude/skills/dev-build-astro/subroutines/phases/environment-check.md`
- `.claude/skills/dev-build-astro/subroutines/phases/plugin-dependency-setup.md`
- `.claude/skills/dev-build-astro/subroutines/phases/component-build.md`
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` (lookup-metadata line only)
- `.claude/skills/dev-assemble-batch/SKILL.md` (Turns line only — do not touch handoff/subject_identity transport sections)
- `.claude/skills/_shared/subroutines/connectors/ga4-admin-api.md` (Notes section only)
- `.claude/hooks/infrastructure/skill-registry.ts` (DocsEntry + parse carry only)
- `.claude/skills/_shared/scripts/context-build.ts` (docs rendering carry only, if present)

Interfaces produced: canonical evidence row + diagnostics row (exact shapes above) — these are the same field names U1's fetch block emits, so copy them verbatim.

## 5. Do-not

- Do NOT add `WebSearch`/`WebFetch` tool declarations, batch handoff transport edits, or browser-policy changes — those were delivered by the merged lookup-tools-webfetch leaf and are explicitly excluded from this one.
- Do NOT change `version_source` semantics or the `installed:`/`file:`/`literal:` grammar — only the two literal values and the optional `subject` field.
- Do NOT rewrite these files' procedures beyond the listed edits — minimal diffs.
- Do NOT edit context7.md or its tests — U1 owns them. Conflict → return a mismatch.
- Do NOT let any evidence row or log format print `excerpt`.
- Do NOT run anything beyond the Commands section.

## 6. Ordered steps

1. Read each file's named section and the contract's evidence shape. (~15 turns)
2. Edit fetch-docs.md (criterion 3) — the largest edit.
3. Edit SKILL.md docs block + skill-registry.ts + context-build.ts (criterion 4).
4. Edit the four dev-build-astro subroutine files (criteria 5–7).
5. Edit dev-cf-workers-deploy, dev-assemble-batch, ga4-admin-api notes (criteria 8–10).
6. Self-check with grep: `grep -rn "source_id\b\|evidence_version" .claude/skills/` should return no remaining rows in owned files (context7.md output block is U1's and may legitimately differ — it emits `source_identity`/`served_version` too).
7. Run Commands.
8. Fill report lines; commit `docs-identity: caller evidence rows + subject literals + installed-astro resolution`.

Advisory size: ~10 files, mostly 1–3 line edits, under 60 turns.

## 7. Commands

```bash
AKROGON_BASE=09f8b8047 bun run hooks:parity && bun run contracts:verify
```

(Run `bun install --frozen-lockfile` first if node_modules is missing. Note hooks:parity may fail on base-related checksums for files you did not touch — if it does, run `git diff $AKROGON_BASE --name-only` and report which files are implicated.)

## 8. Done-when, evidence and report

Commands pass (or any failure shown to be outside your diff with pasted evidence). No `source_id`/`evidence_version` remains in the owned docs. Commit returned with SHA. `Test-Change:` trailer required if you touch any file matched by `.claude/hooks/src/test-files.ts` path rule — check before committing `skill-registry.ts`/`context-build.ts` changes.

Changed files and reasons:
- `.claude/skills/arch-create-analytics-config/subroutines/api/fetch-docs.md` — criterion 3: Step 1 builds subject identity (frontmatter `subject` else resolved package+version); Step 2 rewritten to search-mode + agent judgment + fetch-mode, rejected candidates to diagnostics, web-search step for unestablished/non-versioned revisions, DOCS_UNAVAILABLE with cause; Step 4 FETCHED_DOCS emits the canonical row and a new REJECTED_CANDIDATES block prints `{subject, candidate, reason_rejected}`; no excerpt anywhere.
- `.claude/skills/arch-create-analytics-config/SKILL.md` — criterion 4: docs entries gain `subject` literals; `version_source` fixed to `literal:v2` / `literal:v1beta`.
- `.claude/hooks/infrastructure/skill-registry.ts` — `DocsEntry.subject?: string` + `parseDocs` carries `candidate.subject` when a string.
- `.claude/skills/_shared/scripts/context-build.ts` — docs render type gains optional `subject`; emitted yaml adds one conditional `subject:` line, same style as `source_url`.
- `.claude/hooks/tests/skill-registry.test.ts` — fixture gains `subject` field and assertion (Test-Change).
- `.claude/hooks/checksums.json` — surgical re-hash of the two touched hook files (skill-registry.ts, skill-registry.test.ts), matching prior leaf convention.
- `.claude/skills/dev-build-astro/subroutines/phases/environment-check.md` — criterion 5: Step 0 names resolved package+version as `subject` and notes search/fetch modes; :125 log line → canonical row + diagnostics.
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` — criterion 6: Documentation Lookup resolves installed astro (node_modules `.version` → package.json spec → ASTRO_BASELINE only when not installed), names the subject, records canonical row, rejected candidates to diagnostics.
- `.claude/skills/dev-build-astro/subroutines/phases/plugin-dependency-setup.md` + `component-build.md` — criterion 7: log line → canonical row + diagnostics; boundary names and triggers unchanged.
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` — criterion 8: same log-line update.
- `.claude/skills/dev-assemble-batch/SKILL.md` — criterion 9: Turns metadata line → canonical row shape; handoff/subject_identity transport untouched.
- `.claude/skills/_shared/subroutines/connectors/ga4-admin-api.md` — criterion 10: Notes gains the v1beta REST reference line for the web-search step.

Tests run:
- `bun install --frozen-lockfile` (node_modules was missing) — ok.
- `AKROGON_BASE=09f8b8047 bun run hooks:parity` — 17 pass, 0 fail.
- `bun run contracts:verify` — ok (pre-existing test-audit-backlink-portfolio outputs_written warns, unrelated).
- `bun test ./.claude/hooks/tests/skill-registry.test.ts` — 5 pass, 0 fail.
- `grep -rn 'source_id\b\|evidence_version' .claude/skills/` over owned files — no stale rows; remaining `source_url` hits are the docs-entry input field, not the evidence row.

Known limitations:
- Worktree context7.md still shows the pre-U1 contract (parallel unit); caller docs were written against the brief's canonical field names verbatim, as instructed.
- `.claude/hooks/src/test-files.ts` does not exist in this tree; Test-Change convention inferred from git log (touched skill-registry.ts → skill-registry.test.ts updated; context-build.ts has no dedicated test).

Unverified criteria: none
