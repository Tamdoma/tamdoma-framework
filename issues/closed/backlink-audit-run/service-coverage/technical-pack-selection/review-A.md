# Review A — technical-pack-selection

- reviewed base: `48367c333` (AKROGON_BASE)
- reviewed head: `caf2a59a8`
- verdict: **fix**

## Verification evidence

- Diff read end-to-end: 22 files, `git diff 48367c333..HEAD`.
- `bun run test:backlink-pack-selection` → 16 pass / 0 fail (done-criteria 1–4 all exercised at the real CLI boundary).
- `bun run test:ahrefs-env-runner` → 47 pass / 0 fail (sibling coverage unaffected).
- `bun run test:integrations` → 406 pass / 0 fail (step-7 ingest sentence the contract test greps is verbatim).
- Live probe: `bun select-technical-pack.ts select --pack-root /tmp/does-not-exist-xyz/ --target-host mdconsultingny.com` → `HALT: USAGE: pack root not found` exit 1.
- `output/findings.json` in the recording parses with `provenance.target_host == "mdconsultingny.com"`; `meta.json`/`session.json` carry source, revision, date, command per the recording rule.
- AREA.md sweep: `.claude/skills/AREA.md`, `.claude/workflow/AREA.md` — all named paths exist; `.spec/workspaces/<workspace>/` is a template placeholder, not a dead pointer.
- No `Test-Change:` trailer issues: the empty citation commit names every frozen/added test-file path on the branch.
- `quickref.md` correctly untouched — it is a scaffold doc, no script enumeration.

## Findings

### F1 — Fix: a missing pack-root halts the whole audit instead of taking the absence route

`select` throws `USAGE: pack root not found` (exit 1) when `--pack-root .spec/shared/deliverables/seo/technical-seo-audit/` does not exist (`select-technical-pack.ts:131`).

- Realistic source: a real user action — running the backlink audit for a site that never had a technical SEO audit (the Arimed motivation). The deliverables dir only exists after a technical audit co-promotes packs, so a missing dir is the *default* "zero packs" case, not an edge.
- Consequence today: setup step 3 (`whole-skill-setup.md`) propagates `USAGE` refusals as HALT, so the audit stops at init instead of writing `status:none`'s absence route — a regression vs. the pre-leaf flow, where a no-pack site ran init and coverage fell back to sitemap (`shared-pack-missing` → sitemap → `unavailable`).
- Criterion hit: done-criterion 2 / design "None takes the existing absence route (sitemap, then `unavailable`, with today's reason precedence)". The `none` status exists for the zero-match case; a missing pack root makes it unreachable for the most common instance of that case.
- Repair shape (small, in-leaf): when the pack-root dir does not exist, emit `status:none` with empty `packs` (the scan root is a fixed path the subroutine supplies, never user input, so there is no typo to protect). Add the matching `select` leg; `whole-skill-setup.md` needs no change — its `status:none` path then covers the default case.

### N1 — Nit: unused `dirname` import in `pack-selection.test.ts:27`

No consequence today (lint does not flag it; cheap is green). Promote if lint coverage widens to enforce it.

### N2 — Nit: `findings.json` as a directory crashes `select` with EISDIR instead of `unreadable`

`loadFindings` checks `existsSync` then `readFileSync` unguarded. No realistic pack layout produces a directory there today; promote if one does.

### N3 — Nit: report's "Repo red entries opened via `akrogon phase --compare`" did not happen

No `--compare` was admissible at the phase move (records bound to the pre-rebase head/base; only `known-red` units are admissible and the post-rebase failures were `inconsistent`). The base-run logs remain in `implementation/`; the wording is a report inaccuracy only.

## Confirmed non-issues

- Resume re-verifies recorded `findings_sha256` and refuses retro-binding a pack (`checkResume`); fresh init refuses before any manifest write (verified: no manifest left on `PACK_WRONG_SITE`/`LEGACY_PACK`).
- `verifyPack` is the single refusal path imported by init — record-time and read-time checks are the same code, per D2.
- Folder spelling is never inspected: legacy pack under dir named `mdconsultingny.com` is reported `legacy`, never matched (test covers).
- `service-page-coverage.md` precedence preserved: verify refusal → `shared-pack-refused:<CODE>` + never enters sitemap; usable-but-empty pack still falls to sitemap.
- `whole-skill-analysis.md` step 11 forwards `manifest.technical_pack.root` or omits `shared_pack_root` (D5).
- Recording is a real `claude -p` capture via `launchSkillSession`/`createReplayConsumer`, not hand-built.
