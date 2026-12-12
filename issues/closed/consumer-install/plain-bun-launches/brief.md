# Brief: plain-bun-launches

## What

Every line that tells a client's agent or operator to start a key-reading script becomes plain `bun <script>`, with no key-file flag. The approve command the checkpoint refusal prints changes the same way. Two authoring skills end with a check that works in a client project.

## Why

The lines name `<framework>/.env`, which nothing defines. Two workers searched the disk for it, and a safety check stopped one during a paid domain purchase (#1038). Bun reads a project's `.env` and `.env.local` by itself, and naming any file switches that off. The blueprint-writing skill demands a check that a client with its own skills can never pass, and the extension-writing skill runs a file that does not exist.

## Done-criteria

1. No line under `.claude` that a client's agent or operator runs, and no command the framework prints for them, passes `--env-file` or names `<framework>`. What `git grep` still finds is a capture or live-proof line only a framework developer runs, or the 1Password example.
2. Started as plain `bun` from the project root, the domain check finds a token held only in the project's `.env.local`, and names the token when neither project file holds it.
3. The approve command a checkpoint refusal prints approves the waiting gate when it is run as printed.
4. In the key setup doc, `## Satellite Network Registrar Tokens` says scripts run from the project root read keys from the project's `.env`, then `.env.local`, the later one winning, and gives no other file in that order. (B)
5. `meta-create-blueprint` and `meta-create-extension` each end by running `bun run contracts:verify`, and count it as passed when it names nothing about the files just written.
