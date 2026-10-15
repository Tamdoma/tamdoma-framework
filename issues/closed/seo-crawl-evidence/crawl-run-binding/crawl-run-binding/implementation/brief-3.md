# Sub-brief 3: seo-spider integration docs — run-id layout and --skip-crawl

## 1. Goal

Land plan decision D11: `README.md` documents `--skip-crawl <run-id>` and the run-id folder layout; `docs/test-guide.md` names crawl folders `<run-id>`.

## 2. Numbered acceptance criteria

1. `integrations/seo-spider/README.md` option line becomes: `- `--skip-crawl <run-id>` — reuse a named prior run: download that run and write the manifest from its original `provenance.json`; a bare `--skip-crawl` or a missing remote run fails.` 
2. `README.md` "Where Crawl Results Go" tree shows `crawls/<run-id>/` containing `manifest.json`, `provenance.json`, `raw/` (keep `latest.json` line; add one line: run id is `<UTC timestamp>-<8 hex>` chosen by the integration and `provenance.json` records the run id, profile and digest, Screaming Frog version and crawl times).
3. `integrations/seo-spider/docs/test-guide.md`: the three `crawls/<timestamp>` mentions (`~:16`, `~:257-259`, `~:262` "Replace `<timestamp>` with the real folder name") use `<run-id>`. Nothing else changes there.
4. No test asserts these files; verification is reading them end-to-end once after edit.

## 3. Read-first list

- `integrations/seo-spider/README.md` (`:38` option line, layout block at the bottom)
- `integrations/seo-spider/docs/test-guide.md`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths: the two files only. Wave 1, no prerequisites, no shared test resource.

## 5. Do-not, reasons and exceptions

- Do NOT touch `docs/spider-config.md` or `docs/vps-setup.md` — their `--timestamped-output` examples are manual operator commands, not integration behavior (design decision D11; the brief names only lines describing `--skip-crawl` or the output folder).
- Do NOT touch `whole-skill-crawl.md`, `redirect-inventory.md`, `SKILL.md` — unchanged by this leaf.
- Do NOT describe `profile\` contents or schema-capture behavior — sibling leaf owns it.
- Minimal diff, no rewording outside the named lines. Conflicts return a mismatch with evidence; a revised brief authorizes scope changes. Restated: doc edits outside the two files, and any claim beyond D11, are out of scope except via a revised brief.

## 6. Ordered steps

1. Read the two files' relevant sections.
2. Edit `README.md` option line and layout block.
3. Edit `test-guide.md` three spots.
4. Read both files end-to-end once (docs are the deliverable; there is no test).
5. Commit your chunk.

Advisory size: 2 files, under 12 turns.

## 7. Commands

```
akrogon run-check --name 'test_changed' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run test:changed'\'''
```
AKROGON_BASE=`5870a83d16328d25fd878834351dea6dce837eb6`. No unit-specific test exists; run the command once and report its actual exit — red only on other units' unlanded tests is expected if it runs early; let it finish, never kill it.

## 8. Done-when, evidence and report

Both files updated per criteria, read-through done, commit made. Paste results and commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
