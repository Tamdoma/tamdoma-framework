# When no CDP browser answers, does the adapter launch one itself?

## Question
Q2: `launch` exists at HEAD as an explicit operation with a dedicated profile. On chrome_not_found, attach then launch automatically inside the adapter (A), or keep launch explicit and return the prerequisite (B)?

### Carries
- Reporter: "allow use on the default open browser; and if that doesn't exist, then start a new browser with the existing profile."

## Findings
- (both, practitioner) Chrome 136+ ignores `--remote-debugging-port` on the default user-data-dir (Will Harris, developer.chrome.com/blog/remote-debugging-port, read 2026-09-18). Ordinary Chrome cannot be launched with these switches against its default data directory, so "start a new browser with the existing profile" contradicts Chrome. (B, rebuttal R4) Attach stays possible whenever an already-open browser exposes usable CDP; discovery searches several profiles (cdp-core.mjs:245-278).
- (B) cdp-core.mjs:430-435 launch already uses a persistent dedicated profile; an open browser without CDP is not attachable and must not be killed to satisfy discovery.

## Taken

## Findings (round 2, 2026-09-18)
- (A) Reshaped by `dedicated-profile.md`: attach only to browser-core's own instance on the dedicated directory, else launch there. Personal-profile scanning at cdp-core.mjs:245-278 is deleted. Answering Q4 in dedicated-profile.md takes this fork.
