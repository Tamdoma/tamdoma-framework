# Brief U7: competition reads skill docs for the read-scope cut

## 1. Goal

Make the `arch-extract-competition-data` skill text match the cut read scope and the new step format. A Haiku reader copies these docs literally, so each instruction must say exactly what to do. Plan decisions D2 (routes and subroutines unchanged), D6, D9, D11, D17, D20 and note N5 (`plan.md` in the leaf folder `/home/ivan/Work/infra/tamdoma/framework/issues/open/ia-revamp/competition-read-skill/`).

## 2. Acceptance criteria

1. `SKILL.md` frontmatter `description` no longer says "office or town place". It says city pages are read at their office place: the office home read plus up to `read_services_per_office` services per office, one office at a time. It also says results save the host, path and title. It stays one paragraph of dense prose. Keep the other frontmatter keys unchanged.
2. The `SKILL.md` subroutine table row `prep/city-reads` says "at its office place", with no town.
3. `subroutines/prep/city-reads.md` Purpose plans one read per page head term at its office place: the main office's home read, then each office's city page and first `read_services_per_office` services. The rest are listed as unread (`service_limit`, `hub_term`). No town.
4. `subroutines/search/read-google.md` step format and procedure match the new script output (section 4).
5. `subroutines/targeted/resume-reads.md` says the operator solves the CAPTCHA in Chrome and then starts this rerun. It also says a page whose head term changed since the stop plans as a new missing read, and the old saved file stays but is not used.
6. These pass: `bun run contracts:verify`, `bun run skills:scan`, `bun run lint`, and `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t "criterion 8"`.

No planned test reads these docs' wording. The recordings A makes after this wave are the real check: a Haiku reader runs these steps.

## 3. Read first

- `.claude/skills/arch-extract-competition-data/SKILL.md`
- `.claude/skills/arch-extract-competition-data/subroutines/{prep/city-reads,prep/area-reads,search/read-google,targeted/resume-reads,output/write-report}.md`
- `.claude/agents/arch-competition-reader/agent.md`. It does not name one script per page, so it needs no change. Leave it.
- `.claude/skills/arch-extract-competition-data/scripts/competition-reads.ts` `nextStep` (the current step text). U6 changes it in parallel to the format in section 4.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Owned paths: `SKILL.md`, `subroutines/prep/city-reads.md`, `subroutines/search/read-google.md` and `subroutines/targeted/resume-reads.md`, all under `.claude/skills/arch-extract-competition-data/`. No prerequisite unit. No shared test resource.

New step printed by `next-read.ts` and `wait-next.ts` (U6 builds it):

```text
read <id> page <n>
do: <one instruction line>
url <url>
js1 <code>
js2 <code>
js3 <code>
js4 <code>
save bun ".../save-page.ts" --run <run> --read <id> --page <n> <<'RAW'
<paste the 4 javascript_tool outputs here, one per line, in order>
RAW
```

`read-google.md` step 4:
1. Make exactly one `browser_batch` call holding 5 items in this order. First, `navigate` with `{url: <url>, tabId}`. Then 4 `javascript_tool` items, each `{action: "javascript_exec", text: <js1..js4>, tabId}`, in order. Pass the url and the code exactly as printed.
2. Run the printed save command through Bash. Paste the 4 `javascript_tool` outputs unchanged between the `<<'RAW'` line and the closing `RAW` line, one per line, in js1-js4 order.
3. The save command prints a `next bun ... wait-next.ts --run <run>` command. Run it through Bash unchanged, with a Bash `timeout` of 600000 ms. It waits about 30 seconds between loads, and about 4 minutes before the first load of a new office, then prints the next step. If the Bash call times out, run the same command again. Repeat from 4.1 with the printed step.

Keep everything else in `read-google.md`: the tool load line, one tab, the `DONE`/`STOP` handling, the rules, and the HALT line. The saved read now holds titles. Mention that only in Output, if anywhere.

`resume-reads.md` Purpose: the operator solves the CAPTCHA in Chrome by hand and then starts this rerun. The reader never solves it. Saved reads are kept and not read again. If a page's head term changed since the stop, its read gets a new id and plans as `to-read`. The old saved file stays in `reads/`, and the plan and report do not use it.

## 5. Do-not, reasons and exceptions

- Do not edit scripts, tests, fixtures, `agent.md` or blueprints. U6 owns the scripts. Tests are locked. `agent.md` needs no change, and a byte change would need a schema version bump.
- Do not change routes, subroutine ids, frontmatter keys other than `description`, or the HALT and return formats. D2 keeps them, and consumers parse them.
- Do not add rules the plan does not name, such as retries, selectors or extra waits. The scripts own order, retries and stops, and the reader only copies.
- Do not write "solve the CAPTCHA" as a reader action. Only the operator solves it (readiness stop_line).
- Reasons and exceptions, restated: other paths are owned or locked, and the exception is a revised brief from A. Formats are parsed downstream, with no exception. Scope stays at the plan's decisions. CAPTCHA solving is never a reader action, with no exception.

## 6. Ordered steps

1. Install: `bun install --frozen-lockfile --backend=copyfile`.
2. `SKILL.md` description and table row (criteria 1, 2).
3. `prep/city-reads.md` (criterion 3).
4. `search/read-google.md` (criterion 4).
5. `targeted/resume-reads.md` (criterion 5).
6. Checks (criterion 6). If `contracts:verify` or `skills:scan` asks for a skill `version` bump, make the bump it names, and nothing else.

Advisory size: 4 files, under 16 turns.

## 7. Commands

Run each through `akrogon run-check --name <label> -- <cmd>`:
- `bun run contracts:verify`
- `bun run skills:scan`
- `bun run lint`
- `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t "criterion 8"`

## 8. Done-when, evidence and report

All criteria hold, with each `check <label>: <exit> <path>` line cited. Commit only your owned paths in one commit, for example `docs: competition reads skill text for the read-scope cut`. Add no co-author line. Return the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
