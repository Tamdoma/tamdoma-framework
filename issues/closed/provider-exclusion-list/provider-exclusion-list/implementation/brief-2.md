# Brief 2: provider exclusion docs (unit U2)

## 1. Goal

Tell the provider search session and the skill's routing about the repo-level exclusion list and the new `--check` verdict. Plan decision D11 in `/home/ivan/Work/infra/tamdoma/framework/issues/open/provider-exclusion-list/provider-exclusion-list/plan.md`.

## 2. Acceptance criteria

Skill dir `S=.claude/skills/arch-discover-providers`.

1. `$S/subroutines/discovery/search-providers.md` has a step before any WebSearch or Maps read (before current step 4) that:
   - names the list path: `<root>/excluded-providers.json` where `network_config_path` is `<root>/<network_id>/satellite-network-config.json`;
   - states both conditions verbatim: the config file is named `satellite-network-config.json` and its parent folder name equals `network_id`; otherwise, or when the file is absent, the list is empty;
   - says never to record a business matching an entry: domain entries match the website host or any subdomain of it, `www.` stripped, case-insensitive; name entries match the name exactly, case-insensitive, after trimming and collapsing whitespace;
   - says the build drops listed businesses anyway, so the list is also enforced by the script.
2. The same file has a top-up rule: on a provider-check `MISSING providers <city>` verdict, keep every recorded observation in `provider-observations.json` and add providers for the named city only, still skipping listed businesses. Its Output section names `EXCLUDED_PROVIDER_IS_CLIENT` among the build-owned halts.
3. `$S/subroutines/finalize/build-providers-file.md`: says the script reads the exclusion list itself from the config path (no flag); adds `EXCLUDED_PROVIDER_IS_CLIENT` to the exit-1 code list (an entry matches the network's own client; the remedy is an operator edit of `excluded-providers.json`, so it stops and is not a skill-written record repair); says a successful build prints one `excluded <city>: <name> (<website>) by domain|name <value>` line per dropped business before the `wrote` line. Keep every existing pin: `common-boilerplate.md#halt-protocol`, `CLIENT_NOT_RANKABLE`, `PROVIDER_SEARCH_INSUFFICIENT`, `PROVIDERS_SCHEMA_INVALID`, `PROVIDERS_GBP_INVALID`.
4. `$S/SKILL.md`:
   - Process step 2: exit `3` lists `MISSING providers <city>` beside the two existing verdicts and routes it to `discovery/search-providers` (top-up of the named city) then `finalize/build-providers-file`.
   - Validation checklist line beginning ``- `build-providers.ts --check` ran before`` names the same.
   - Input Rules gains one sentence: the provider build also reads `excluded-providers.json` beside the network folders (path rule as above), no handoff input.
   - Do not change frontmatter or `_schema_version`.
5. `$S/kit/quickref.md`: Flow paragraph's exit 3 parenthetical adds `MISSING providers <city>` (top-up of the named city); Halts table gains a row `EXCLUDED_PROVIDER_IS_CLIENT` | an `excluded-providers.json` entry matches the network's own client; detail names the entry.
6. `bun test ./.claude/hooks/tests/repair-rule-text.test.ts` passes and `bun run skills:scan` passes.

## 3. Read first

- The four files above, whole.
- `$S/scripts/build-providers.ts` lines 506-555 (`runCheck`) for the verdict context. Do not edit it.
- `.claude/hooks/tests/repair-rule-text.test.ts` lines 162-175 (pins).
- `/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

Owned paths: `$S/subroutines/discovery/search-providers.md`, `$S/subroutines/finalize/build-providers-file.md`, `$S/SKILL.md`, `$S/kit/quickref.md`. No shared test resource. No prerequisite. Another worker is implementing the script in parallel with exactly these literals: verdict line `MISSING providers <city>` (exit 3), halt code `EXCLUDED_PROVIDER_IS_CLIENT` (exit 1), fresh-build under-minimum halt `PROVIDER_SEARCH_INSUFFICIENT` with ` (<n> excluded by excluded-providers.json)` appended when exclusions applied, unparsable website with a domain entry present halts `PROVIDERS_SCHEMA_INVALID` naming the provider. File shape: `{ "entries": [ { "domain"?: string, "name"?: string, "reason"?: string } ] }`, at least one of domain or name per entry. Worktree created at commit: `85292e20fb81798f193759e32f2cfda5c51568f6`.

Style: plain, short sentences, match each file's existing voice. Add the minimum text. Do not rewrite unrelated text.

## 5. Do-not, reasons and exceptions

- Do not edit any test or script. Reason: tests are A's; the script belongs to the other worker. Exception: none.
- Do not touch other skills' docs or AREA files. Reason: scope. Exception: a revised brief from A.
- Do not claim the search session's compliance is verified. Reason: no search recorder exists; the build filter is the guarantee. Exception: none.
- Never run any `git stash` subcommand. Reason: all worktrees share one stash. To set work aside, commit a WIP commit; before returning, `git reset --soft <creation commit>` and make the unit's single returned commit.
- Return a mismatch to A with evidence instead of changing scope or an interface. Exception: a revised brief from A.
- No commit co-author lines.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Edit search-providers.md (criteria 1, 2).
3. Edit build-providers-file.md (criterion 3).
4. Edit SKILL.md (criterion 4).
5. Edit quickref.md (criterion 5).
6. Run section 7 commands (criterion 6).
7. One commit: `docs(provider-exclusion-list): name the exclusion list and the MISSING providers verdict`.

Advisory size: 4 files, under 16 turns.

## 7. Commands

- `akrogon run-check --name u2-repair-text -- bun test ./.claude/hooks/tests/repair-rule-text.test.ts`
- `akrogon run-check --name u2-skills-scan -- bun run skills:scan`

## 8. Done-when, evidence and report

Done when criteria 1-6 hold on your commit. Cite each `check <label>: <exit> <path>` line. Return the commit ID and quote each added or changed sentence.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
