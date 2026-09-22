# Brief 7: C3 live-search evidence run (R-B/F2, R-A/F1)

## 1. Goal

Execute the `discovery/search-providers` procedure manually with real live search, keep the observations file under `test/evidence/`, run the real script over it, and record the outcome. Closes the C3 evidence gap without weakening the criterion.

## 2. Numbered acceptance criteria

1. Real searches run from this environment against the fixture config's review cities using: `curl -s -m 20 -A "<desktop Chrome UA>" -H "Accept-Language: en-US,en;q=0.9" "https://search.brave.com/search?q=<query>&source=web"`. Queries follow the skill template `<client.industry> in <target_city>` plus follow-ups until each city reaches 12 providers.
2. `.claude/skills/arch-discover-providers/test/evidence/provider-observations.2026-09-22.json` exists, validates against `schemas/provider-observations.schema.json`, and holds at least 12 observations per review city including exactly one client record; every `source_url` is a URL returned by the searches in criterion 1 (business homepage preferred, search-result page accepted for directories), `observed_at` is `2026-09-22`, ratings genuinely unavailable are `null`, and no value is invented.
3. The real CLI runs over the evidence file and the fixture config; the verbatim outcome (halt line + table, or written file) is captured in `.claude/skills/arch-discover-providers/test/evidence/run-2026-09-22.log`, plus the per-query result-URL lists in `test/evidence/queries-2026-09-22.txt`.
4. No test file, fixture, schema, or script is modified; the skill suite stays green.

## 3. Read-first list

- `W/.claude/skills/arch-discover-providers/subroutines/discovery/search-providers.md` (execute this procedure exactly)
- `W/.claude/skills/arch-discover-providers/test/fixtures/config-two-review-cities.json` (network_id, client, review cities)
- `W/.claude/skills/arch-discover-providers/schemas/provider-observations.schema.json` (output shape)
- This skill folder's `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

`W` = `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/provider-dossier`.

## 4. Change list and needed interfaces

Create exactly three files under `W/.claude/skills/arch-discover-providers/test/evidence/`: `provider-observations.2026-09-22.json`, `queries-2026-09-22.txt`, `run-2026-09-22.log`. No other writes.

Binding facts: review cities and client come from the fixture config (Austin, Denver; client fictional, so its record uses `client.primary_site` as website source with `null` ratings marked genuinely unavailable — never invent a rating). Brave HTML result links are the `source_url` values; extract with grep/python, dedupe, exclude brave.com/cdn/status/talk/hackerone footer hosts. Validate the observations file with the repo's Ajv (`bun -e` one-liner compiling the schema) before running the CLI. CLI: `bun scripts/build-providers.ts --network-config <config> --observations <evidence> --output-dir <tempdir>` from the skill dir; capture exit code, stdout, stderr into the run log. A halt is an acceptable honest outcome; record it verbatim, do not force a pass.

## 5. Do-not, reasons and exceptions

- Do not invent providers, URLs, ratings, or review counts; null genuinely unavailable data. Reason: fabricated evidence is worse than none. Exception: none.
- Do not modify code, tests, fixtures, schemas, or docs. Reason: evidence-only unit. Exception: none.
- Do not use Bing/DDG/Google/Mojeek/Startpage/Ecosia/YellowPages curl (all bot-walled here) or any API needing a key. Reason: proven dead ends. Exception: Brave failing mid-run, in which case return a mismatch with the failing output, not a different engine.
- Do not write under the worktree `issues/` tree. Reason: the implement gate rejects it. Exception: none.
- Restated: three new evidence files from real Brave results only; code untouched; engine problems return as mismatch; no `issues/` writes.

## 6. Ordered steps

1. Read the config; derive review cities, industry, client (criteria 1, 2).
2. Run template + follow-up Brave queries per city; save per-query URL lists to `queries-2026-09-22.txt` (criterion 1).
3. Build the observations file per the subroutine (12+/city incl. client, sourced, nulls honest); Ajv-validate it (criterion 2).
4. Run the real CLI over config + evidence; capture the verbatim outcome into `run-2026-09-22.log` (criterion 3).
5. Run the skill suite green (criterion 4), then the section 7 command.

Advisory size: about 3 new files, under 20 turns. Work clearly beyond returns a mismatch with evidence.

## 7. Commands

Run from `W` only:

```bash
export AKROGON_BASE=e75bc9a6147f0e7624f1b2f78bb826083c2672b3; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Unit check: `bun test ./.claude/skills/arch-discover-providers/test/build-providers.test.ts` from `W` (note `./`).

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted validation + CLI + suite output plus the section 7 result. Name the three evidence paths. Report limitations and unverified criteria explicitly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
