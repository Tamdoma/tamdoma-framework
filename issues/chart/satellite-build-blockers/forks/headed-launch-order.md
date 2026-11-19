# Headed launch order for Maps sourcing (#689)

## Question

Q1. Is the headed-launch trap removed by framework instruction text, or by changing blepsis so a listing command never starts a browser?

### Carries

- Signposts: forks/signposts.md.
- blepsis design: auto-launch on any control op is intended (blepsis issues/closed/hidden-tabs/headless-default/brief.md:10, design.md:26), tested (tests/integration/launch.test.mjs:133-170).
- Lock: never quit a browser this invocation did not launch (`search-providers.md:16`); autoMode denies `blepsis quit` (`.claude/settings.json:66`).

## Findings

Merged notes: slots/map-merged.md (Q2). Rebuttals: slots/rebuttal-{B,C,D,E}.md.

- Reproduced 2026-11-18 by C in an isolated `BLEPSIS_RUNTIME_DIR`/`CDP_PROFILE_DIR`: `blepsis list_tabs` exit 0, pin `mode: headless`; `blepsis launch --headed` exit 1 `browser_already_running`; cleanup `blepsis quit` exit 0.
- B precision: the first operation that launches the dedicated browser sets its mode; a warm `list_tabs` attaches without setting mode; `--self-check` acquires no profile (`cdp-core.mjs:494-525,734-762,3242-3257`).
- Framework doc false at head: `browser-automation.md:223` "blepsis does not auto-spawn Chrome on attach"; Typical flow starts with `blepsis list_tabs`; `chrome_not_found` rows (`:147`, `:162`) name an error blepsis defines (`cdp-core.mjs:237-245`) but never throws (C, E).
- Options 2a (B,D; C fallback), 2b (C; A withdrawn), 2c (E), 2d (rejected by A,D,E).

### Proof P689-1 (charting, free)

- Command: `BLEPSIS_RUNTIME_DIR=<scratch>/rt CDP_PROFILE_DIR=<scratch>/prof /home/ivan/Work/infra/blepsis/blepsis launch --headed`, then the same `launch --headed`, then `blepsis quit`.
- Identity: operator workstation user, local Chrome `/usr/bin/google-chrome-stable`; blepsis 324776f; date 2026-11-18T19:08Z.
- Result: first launch exit 0, `Mode: headed`, pin written; second launch exit 1 `browser_already_running` (`mode: headed, open pages: 1`); quit exit 0 "Closed the blepsis browser (1 pages)".
- Cleanup: runtime dir empty after quit, pid 24648 gone, scratch dir removed.
- Limits: proves headed-first succeeds on a cold isolated profile and that a second launch refuses even against a headed browser, so the instruction must launch exactly once. Does not prove model compliance with the instruction, nor the shared default profile's state on the operator's machine.

Final-shape check: slots/final-check-shapes.md (Round 2), returns slots/final-check-{B,C,D,E}.md, 2026-11-18. Adopted: implicit-launch wording and probe limits (B), connector lines `:39,90-95,187-191` and the canonical-ops table gate (C), stated done-criteria (C).

## Taken

A's pick (autopilot, 2026-11-18): **2a**, by signposts 2a and 3a. The framework connector doc states the opposite of blepsis's tested behavior (`browser-automation.md:223`), so correcting it removes the false claim at its source. A new blepsis command or a changed contract adds a check and a cross-repo order that the halt does not need. A's map pick 2b (low confidence) is withdrawn because it breaks a documented, tested blepsis contract.

Binding decisions:

1. `search-providers.md`: `blepsis launch --headed` runs exactly once, as the first blepsis command of the invocation. Its `browser_already_running` refusal is the status check. On refusal there is no list, no Maps read and no quit. The never-quit rule and the named recovery (wait, or the operator closes the idle browser) stay.
2. `browser-automation.md`: states that an implicit launch (any command other than `launch` with no running browser) starts the browser headless, so a caller that needs headed runs `launch --headed` first. Fix the `:39` launch usage to show `[--headed]`. Fix the Typical flow (`:90-95`) and Drive-a-live-tab (`:187-191`) steps to match. Replace the false `:223` claim, and correct the `chrome_not_found` rows (`:147`, `:162`) to errors blepsis throws. `quit` is not added to `## Canonical Operations` (`pack-registry.ts:311-372` gate).
3. No blepsis change, no new command, no hook or lint on order.
4. Done-criteria: `.claude/hooks/tests/pack-registry.test.ts` and `browser-default-chain.test.ts` pass. A reviewer reads the Maps startup sequence in `search-providers.md` on a cold profile and on an occupied profile, and confirms no blepsis command precedes `launch --headed` and no list, read or quit follows a refusal. No literal-string test pins the prose (signpost 4a). Proof P689-1 is evidence for blepsis behavior, not for the framework repair.
5. One framework leaf.

Rejected: 2b (breaks blepsis's auto-launch contract and 7 callers); 2c (new command and cross-repo order for a trap the framework text made); 2d (quits a browser whose owner cannot be proven).

Standing dissent: E holds 2c and says op order stays the failure mode and the recovery stays operator-bound. C preferred 2b.

Correction 2026-11-18 (leaf review B, C, D, E; restatement, pick unchanged): in decision 2, "any command other than `launch` with no running browser" reads "any control command that connects to the dedicated browser (`list_tabs`, `open_tab`, target commands)". `quit`, `stop`, version, self-check and render commands never launch (`blepsis:scripts/cdp-core.mjs:3243-3252,3266-3277,3422`). Both `:147` (`chrome_not_found`) and `:162` (`invalid_port_file`) rows are corrected.
