# Read Google

## Purpose

Run every planned read in the operator's Chrome, one step at a time, exactly as the scripts print them. This subroutine copies. Scripts choose every search, the order, retries and the stop.

## Procedure

1. Load the Chrome tools in one call: ToolSearch with query `select:mcp__claude-in-chrome__tabs_context_mcp,mcp__claude-in-chrome__tabs_create_mcp,mcp__claude-in-chrome__browser_batch,mcp__claude-in-chrome__navigate,mcp__claude-in-chrome__javascript_tool,mcp__claude-in-chrome__tabs_close_mcp`.
2. Call `tabs_context_mcp`, then create one tab with `tabs_create_mcp`. Keep its `tabId` for every step.
3. Put the tab in iPhone 16 emulation before the first read. Navigate the tab to `https://www.google.com/robots.txt#tamdoma-mobile-read`. Then run through Bash:

```bash
bun "$(git rev-parse --show-toplevel)/.claude/skills/arch-extract-competition-data/scripts/emulate-mobile.ts" --marker tamdoma-mobile-read
```

Chrome asks "Allow debugging?" once per reads tab; the operator clicks it. The helper prints `mobile: iPhone 16 on <targetId>`. If it exits 1, close the tab and return `HALT` with the helper's message copied unchanged. Never retry the helper.
4. Print the first step:

```bash
bun "$(git rev-parse --show-toplevel)/.claude/skills/arch-extract-competition-data/scripts/next-read.ts" --run <run>
```

5. A step is a `read <id> page <n>` line, a `do:` instruction line, a `url <url>` line, four lines `js1 <code>` to `js4 <code>`, and a `save` command with a `<<'RAW'` heredoc. For each step:
   1. Make exactly one `browser_batch` call holding 5 items in this order. First, `navigate` with `{url: <url>, tabId}`. Then 4 `javascript_tool` items, each `{action: "javascript_exec", text: <code>, tabId}`, with the js1, js2, js3 and js4 code in that order. Pass the url and the code exactly as printed.
   2. Run the printed save command through Bash in its own call. Paste the 4 `javascript_tool` outputs unchanged between the `<<'RAW'` line and the closing `RAW` line, one per line, in js1 to js4 order. If it prints `RAW_INVALID: ... checksum mismatch`, the pasted text differs from the outputs, and nothing was saved: run the same save command again with the 4 outputs pasted exactly as shown.
   3. The save command prints a `next bun ... wait-next.ts --run <run>` command. Run it through Bash unchanged in its own call, with no `timeout`. Each call waits at most 100 seconds. While pause is left, it prints a `wait <seconds> s left` line and the same `next` command: run that command again at once. Never add `sleep` or chain commands with `&&`, and never end your turn while a command is still running. Once the pause has passed (about 30 seconds between loads, about 4 minutes before the first load of a new office), it prints the next step. Repeat from 5.1 with the printed step.
6. Stop the loop when a script prints `DONE` or `STOP: CAPTCHA at <id> page <n>`. `save-page.ts` exits 3 with the STOP line. Copy the DONE or STOP line to the execution log at `outputs.log_path`.
7. Close the tab with `tabs_close_mcp`.

## Rules

- Copy only. Never edit, judge, reorder, skip or retry a step, and never change the url, the code or the page output.
- The one allowed change to browser settings is running `emulate-mobile.ts` in step 3, and the one profile file that may be read is `DevToolsActivePort`, which it reads. Never search Google or open any page that no step printed, except the marker page in step 3.
- At STOP, stop searching at once. Never solve, retry or bypass a CAPTCHA, and never call `next-read.ts` again in this run.
- The save command checks the footer place: it accepts the office's English city or any `city_names` form from `phrases.yaml`, accents ignored, a name in Chinese characters starting a part of the line, and it asks for the state only in the United States. A footer naming another place saves `FOOTER_MISMATCH`; never edit a read or its footer yourself.
- A script exit 1 prints `<script>: <CODE>: <detail>`. Close the tab, then return `HALT: <CODE>: <detail>` with the code and detail copied unchanged.

## Output

`<run>/reads/` and `<run>/pending/` written by the save command, with the host, path and title of each result, and the DONE or STOP line in the log.
