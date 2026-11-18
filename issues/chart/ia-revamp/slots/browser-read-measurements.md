# Browser-read measurements (page-selection), 2026-11-15

Measured by A. Raw files: `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/81978408-abaa-4506-9cc6-f8be44d76457/scratchpad/bi-proof/haiku-browser/` (brief.md, brief-content.md, run1.json, run2.json, content1-3.json, price.py, compare.py).

## Setup
- 12 phrases for Buffalo Exterminators (pest control + 11 "<pest> exterminator/control/removal buffalo ny"), Google URLs with DataForSEO's `uule` for Buffalo, `hl=en&gl=US`.
- Tool: claude-in-chrome in the operator's own Chrome (extension attaches a debugger; Chrome shows "Claude started debugging this browser").
- Extractor: subagents on `claude-haiku-5-5`, one `browser_batch` per stage (navigate + fixed JS per page), then the agent retypes the JS outputs into a JSON file. Haiku does no analysis.
- SERP JS returns: organic top 10 as host+path, titles, map pack (name => site), People Also Ask, ad count, AI Overview flag, Google Guaranteed flag, BLOCKED flag for /sorry or captcha. Content JS returns: word count, schema @types, title, H1-H3 outline, capped at 900 characters.
- Pricing: Haiku 5.5 $0.10 in, $0.50 out, cache read $0.01, 5-min cache write $0.125 per MTok (claude-api skill), from each agent transcript's usage.

## Results
| Stage | Wall time | Model calls | Output tokens | Cost |
|---|---|---|---|---|
| SERP run 1 (12 searches) | 156 s | 11 | 29,400 | $0.0385 |
| SERP run 2 (12 searches) | 198 s | 12 | 30,270 | $0.0442 |
| Content, 60 unique top-10 pages, 3 Haiku agents in parallel | 177 / 260 / 274 s | 15-19 each | 25-40K each | $0.133 total |
| Full process, one run | about 7.5 min | | | about $0.17 |
| Main session (Opus 5.5, about 250K context) doing 3 searches itself | 31 s | 4 | 3,288 | $0.312 ($0.10 per search) |
| DataForSEO live + resolve_goto_urls | 45-60 s per task, 18 tasks 15 min | | | $0.002 per search |

- Most of Haiku's output tokens and time are retyping tool results into the JSON file. Run 1 repeated its batch once by mistake.
- Accuracy: SERP run 1 vs run 2 share 7.92 of 8 top pages on average across the 12 phrases. Against A's own main-session reads (4 phrases) both runs match 8 of 8.
- DataForSEO for the same 3 phrases, 5 repeats each: best single run 4 of 8 vs the browser; runs share 2.5-2.9 of 8 with each other; 2-of-3 and 3-of-5 consensus match 0-1 of 8. Consensus keeps the same wrong pages. Reading: poisoned organic results (Advanced Web Ranking, 2026-09-18, updated 2026-11-06).
- No Google CAPTCHA or /sorry page across about 40 located searches today in the operator's Chrome.
- Content stage, 60 pages: 39 usable, 8 site bot checks (Cloudflare and similar: lawndoctor, bbb, mosquitojoe x2 and others; operator: "Yeah, if it's blocked, that's fine."), 12 errors: 7 Reddit pages refused by the extension's own safety restriction, 5 refused by the extension's output filter (3 Freedom Force pages, wnyhpi, buggcontrol). 1 empty (Thumbtack).
- About 20 of the 60 pages are directories, Reddit, Yelp, BBB, Thumbtack or government pages.
- Yelp's search page with the query string dropped loads San Francisco results.
- One `browser_batch` action's output is cut at about 1,000-1,300 characters. The extension blocks JS output that looks like query strings or cookies.
- Parallel agents share one claude-in-chrome tab group; one agent's tab left the group mid-run, another left 3 tabs open.

## Framework facts
- Hook `.claude/hooks/pretool/pretool-personal-browser.ts` denies every claude-in-chrome call from a subagent or fork and points to `connectors/browser-automation` (blepsis). The operator disabled it for this test only.
- A fork-scratch hook makes subagents write files only under `scratchpad/<agent id>/`.
- Main-session claude-in-chrome calls pass the hook.
