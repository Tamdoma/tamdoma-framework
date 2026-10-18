# Brief: unit-runtime

## What
schedule-install renders both fleet service units so they run from any repo path and before login. ExecStart quotes and escapes each argument behind the `:` prefix, WorkingDirectory doubles `%`, and each unit carries a quoted `Environment="PATH=..."` captured at install with Bun's directory first. Install refuses a backslash path and a PATH missing bun, node, python3 or git, and checks each service before enabling any timer. The procedure says to re-run schedule-install after the runtime moves (A,B).

## Why
Unquoted ExecStart splits a repo path with a space, and `%` or `$` are expanded by systemd (#198). The units set no PATH, so at boot the children cannot find bare `bun`, and backup's python3 and git and Wrangler's `node` depend on the same PATH (#200). Install verified the services after login, under the login PATH, so it passed on hosts that fail at boot. That sensor checked the wrong environment.

## Done-criteria
1. From a repo and fleet path holding a space, `%`, `"`, `$`, `#` and `+`, a disposable unit rendered by the real renderer starts its script with the exact argv and working directory.
2. The rendered unit carries exactly the captured PATH, and a cleaned child (`env -i`) given that PATH launches bun, node, python3 and git through the existing child environment. With a restricted PATH that omits node and cannot reach it through manager or system directories, the pinned Wrangler launch fails by name (B F1).
3. Install fails by name, before writing any unit, on a repo or fleet path containing a backslash and on a captured PATH where bun, node, python3 or git does not resolve.
4. The install enables neither timer until both service checks succeed. If either check fails, it issues no timer-enable command. Timers enabled before the invocation are not disabled (B F3).
5. The schedule-install procedure states the re-run after a runtime move, before the old runtime is removed.
