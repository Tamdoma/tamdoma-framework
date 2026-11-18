# Combination and profile seeding: slot D

2026-11-15. No paid call, no browser call, no `.env` opened, nothing read under `~/.config/google-chrome`. `B` = `/home/ivan/Work/infra/blepsis`.

## 1. Combination

- 1.1 Located SERP lists: real browser through blepsis, one Bash loop, no model. About 2 minutes for 12 phrases (estimate), about $0.
- 1.2 Competitor marking: smart model, one call per client over hosts, titles and map pack.
- 1.3 Competitor page content: DataForSEO `content-parsing`, the existing command. $0.00015 per page, and it returned 4 pages the browser could not read (P28). About 40 pages cost $0.006 and about 105 seconds (estimate). It never touches Google, so it runs beside the SERP loop. A script takes headings from the markdown.
- 1.4 Search volume: DataForSEO, new `search-volume` command, $0.09 per office.
- 1.5 GBP facts: DataForSEO `business-info`, $0.0054 per office.
- 1.6 Per client, one office: about $0.10 to DataForSEO plus one smart-model call, about 2-3 minutes wall (estimate).
- 1.7 Haiku does nothing in page selection. Every extraction is a script or an API answer. Haiku stays only where text must be read for facts, which is wireframing's question.
- 1.8 Competitor sites see DataForSEO, not the operator's IP. The browser visits Google only (3.3).

## 2. Profile seeding

- 2.1 Chrome's rule: from Chrome 136 the remote-debugging switches "will no longer be respected if attempting to debug the default Chrome data directory", and must be paired with `--user-data-dir` pointing "to a non-standard directory" (Will Harris, 2025-03-17, https://developer.chrome.com/blog/remote-debugging-port). So seeding has to be a copy.
- 2.2 The variable already exists: `CDP_PROFILE_DIR` (`B/scripts/cdp-core.mjs`, `resolveProfileDir`) is where blepsis runs. Add one variable for the source profile folder, set by each colleague.
- 2.3 Lock: a running Chrome holds its profile. The seed refuses while the source is in use. Pattern: `blepsis migrate`, which "refuses while anything uses them" (`B/README.md`, Runtime state).
- 2.4 Copy by allow-list, never by exclusion: `Local State` from the data-dir root, and `Cookies` plus `Preferences` from the profile folder.
- 2.5 Never copied: `Login Data` (passwords), `Web Data` (autofill and cards), sync data, extensions and their storage, sessions.
- 2.6 Cookie decryption (unverified here):
  - Linux: the key sits in the user's keyring, so a copy decrypts for the same OS user and the same browser brand. blepsis passes no `--password-store` flag (`B/scripts/cdp-core.mjs`, launch arguments).
  - macOS: key in the user's Keychain. Same rule.
  - Windows: the key is in `Local State`, and app-bound encryption ties cookies to the same Chrome install.
- 2.7 Other machines: a copy does not decrypt elsewhere and must never be shared.
- 2.8 Re-seed only when the proof search comes back signed out or on a consent page. Not per run.
- 2.9 Shape: one new command beside `migrate`, with typed errors like `ProfileUnusableError`.

## 3. Risks of a signed-in profile, and stop rules

- 3.1 Automated searches then carry the account, not only the IP. No source gives the likelihood of an account action.
- 3.2 Signed-in results are personalised. That can make the data less objective. Proof 4.1 compares signed-in against signed-out.
- 3.3 The copy holds live sessions for every site in that profile. A competitor page read in it could steer an agent into those sessions. So the loop loads Google search URLs only and refuses any other host.
- 3.4 Safer source: a separate Chrome profile the operator keeps for this, with real use and no bank or mail sessions. The variable allows it.
- 3.5 Stop rules: the first block or "verify it's you" page stops the run, with no retry and no re-seed that day. The loop never types credentials.

## 4. Smallest proofs

- 4.1 Seeded profile: seed once, read 3 phrases, compare the top 8 with the saved `run1.json`. Repeat the same 3 with the unseeded blepsis profile. If unseeded already passes with no block, do not seed at all.
- 4.2 List the seeded folder and confirm it holds only the three allow-listed files.
- 4.3 Combination: run `content-parsing` on the competitor URLs from the saved run, count usable pages against the browser's 39 of 60, and record time and cost. About $0.006.
