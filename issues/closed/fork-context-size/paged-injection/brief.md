# Brief: paged-injection

## What
The context injector builds one deterministic context per handoff and serves it as ten ordered pages of at most 28,000 characters each, so a forked handoff skill receives up to 280,000 characters inline. Every handoff skill carries ten page lines. A context that cannot fit is refused loudly, before dispatch and on every page. Framework settings allow the page lines for every skill.

## Why
One `!` line is capped at 30,000 characters by Claude Code, so larger contexts are persisted to a file and the fork silently works without its route text (#122). Paging delivers the full context inline (P1 proof: 279,900 characters on 2.1.289 and 2.1.280). Today's framework settings refuse page lines in a trusted consumer for skills that do not list `Bash` in `allowed-tools` (11 of 72, C); `"Bash(bun:*)"` fixes that for every skill (34b proof).

## Done-criteria
1. For any handoff skill, handoff and route, the injector's `--page N` output for N = 1..10, with each page's fingerprint line removed, joins in order to exactly the full build: no gap, overlap or reorder. Each page is at most 28,000 JavaScript-length characters including its fingerprint line, and cuts at a line break.
2. Each page ends with one fingerprint line naming its page number, the full-build length and the full-build sha256. A page past the end of the content prints only that line.
3. A context that needs more than ten pages, or holds one line longer than the page's usable payload (28,000 minus the fingerprint line and separators) (B), or whose handoff alone exceeds 280,000, is refused at handoff validation before dispatch and by every page line: exit 1, nothing on stdout, one stderr line with the reason word (`context-over-limit`, `line-over-page`, `handoff-over-limit`), skill, route or batch, size, pages_needed and max_pages=10.
4. A batch slot render is paged the same way: the slot's ten page lines print the ten pages of the rendered slot, and a worker with anything other than exactly ten ordered page lines is refused by name.
5. Every handoff SKILL.md has exactly ten page lines in order 1..10, each a strict injector call on bare `$ARGUMENTS` plus its page number, starting with `bun `. No other inject line remains.
6. Framework `.claude/settings.json` `permissions.allow` contains `"Bash(bun:*)"`, and the framework static check fails when the rule is missing or a page line does not start with `bun `.
7. The framework static check runs every route, every blueprint × phase × attached-extension binding and every fixture batch case through the real pager: more than ten pages fails naming the case, needing the tenth page prints a warning with route and page count and passes, and any injected source file line over the usable payload fails. (B)
8. `skill-shape-contract.md` states the ten-page, ordered, loud-abort contract and the Claude Code only sentence, the dead marker rule at `:79` is gone, and no "single `!` line" wording remains.
9. The build-and-page stage runs in the spine (`bun run hooks:selftest`) on a real skill and handoff, and the exported page constants and fingerprint format are the only copy. (B)

Not covered here (C): a handoff path matching a settings deny rule (`Bash(*secrets/*)`, `Bash(*credentials.json*)`) is refused by the host before any fork, and delivery-live-check criterion 5 reports it.
