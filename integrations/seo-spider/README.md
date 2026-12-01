# SEO Spider Integration

This integration lets you run SEO crawls on a remote Windows server (VPS) and pull the results back to your local project. You do not need Screaming Frog installed on your own machine.

## Quick Start

```powershell
bun run integration seo-spider doctor
```

Doctor walks you through setup one step at a time. Fix whatever it tells you, then run it again. Repeat until all checks pass.

Once doctor passes, run your first crawl:

```powershell
bun run integration seo-spider pull --url https://your-site.com
```

## Two Setup Tracks

**Your team already has a VPS set up?** You only need three things: the VPS IP address, the SSH username, and your SSH key registered on the VPS. Fill in `.env`, run doctor, and you should pass in 1-2 runs. See the [fast path](docs/vps-setup.md#adding-a-new-team-member-fast-path) in the VPS setup guide.

**Setting up a brand new VPS?** Follow the full [VPS setup guide](docs/vps-setup.md) from the beginning. This takes 15-30 minutes and only needs to happen once per VPS.

## Commands

### `bun run integration seo-spider doctor`

Checks that everything is set up correctly: your `.env` file, SSH connection to the VPS, Screaming Frog installation, licence, and disk space. Stops at the first problem and tells you how to fix it.

### `bun run integration seo-spider pull --url <site>`

Runs a crawl on the VPS and downloads the results to your local project. This is the main command you will use.

Options:
- `--config <name>` — use a saved crawl profile (see [spider-config.md](docs/spider-config.md)). A name listed in `settings.approved_profiles` uploads the committed `profiles/<name>.seospiderconfig` into the run's `profile\` folder and binds `structured_data_extraction`; any other name resolves on the VPS as before.
- `--export-tier <core|extended|full>` — control how much data to export (default: `full`)
- `--list <file>` — crawl only the URLs in a local file instead of a whole site (Screaming Frog list mode): the file is uploaded to the run's `list\` folder, `provenance.json` and `manifest.json` record its base name as `crawl_list`, and the run does not move `latest.json`. Refused when combined with `--skip-crawl`, when bare or empty, or when the path is missing, not a file, or empty. Unrelated to `.claude/skills/test-audit-technical-seo/scripts/build-redirect-inventory.ts --url-list`, a different tool.
- `--skip-crawl <run-id>` — reuse a named prior run: download that run and write the manifest from its original `provenance.json`; a bare `--skip-crawl` or a missing remote run fails.

### `bun run integration seo-spider project --url <site>`

Shows your VPS configuration and the last crawl results for a specific site. Useful for checking what happened on your last crawl.

### `bun run integration seo-spider resolve --url <site>`

Runs a fresh verification crawl after you have fixed SEO issues. This is a write-protected command — you must add `--agent-acknowledged-write true` to confirm you want to run it. This exists so you do not accidentally overwrite results.

## Setup

These steps are for first-time setup. If your team already has a working VPS, see [Two Setup Tracks](#two-setup-tracks) above.

### 1. Add these to your `.env` file

```env
SEO_SPIDER_SSH_HOST=your-vps-ip-address
SEO_SPIDER_SSH_USER=your-vps-username
SEO_SPIDER_SSH_KEY_PATH=C:/Users/YourName/.ssh/id_ed25519
```

Replace the values with your actual VPS details. The key path should point to your SSH private key (see [VPS setup guide](docs/vps-setup.md) if you do not have one yet).

### 2. Set up the VPS

Follow the [VPS setup guide](docs/vps-setup.md) to prepare your Windows server.

### 3. Run doctor

```powershell
bun run integration seo-spider doctor
```

## Team Setup

The VPS is shared by the whole team. Each team member needs:

- Their own SSH key pair (generated on their local machine)
- Their public key registered on the VPS (added to `administrators_authorized_keys`)
- Their own `.env` file with the shared VPS IP, the shared SSH username, and their local key path
- One active crawl at a time on the shared VPS. v1 does not add a queue or lock file.

The Screaming Frog licence is per-machine, not per-user. Once installed and licensed on the VPS, every team member uses the same installation.

## How the Agent Handles Setup

When you start a technical SEO audit blueprint, the agent runs `bun run integration seo-spider doctor` automatically as part of preflight. If doctor fails, the agent reads the error and tries straightforward fixes it can safely perform over SSH or in the project.

The agent only asks you when it needs something it cannot get on its own:

- VPS IP address (you get this from your hosting provider)
- Licence key (you get this from your Screaming Frog account)
- Manual firewall or provider dashboard changes

On an existing VPS with your SSH key already registered, preflight usually passes immediately. On a new VPS, expect the agent to walk you through setup step by step.

## Where Crawl Results Go

When you run `pull`, the integration creates this structure in your project:

```
seo/
  your-site-com/
    latest.json                          <- points to the last complete spider crawl pulled or reused, if any
    crawls/
      <run-id>/
        manifest.json                    <- crawl metadata (date, file list, URL count)
        provenance.json                  <- run provenance (run id, profile, digest, Screaming Frog version, crawl times)
        raw/
          internal_all.csv               <- the actual crawl data files
          response_codes_client_error_(4xx).csv
          page_titles_all.csv
          ...
```

On the VPS the run folder also holds `profile\<name>.seospiderconfig` — the uploaded copy when `--config` names an approved profile. Only `crawl/` (downloaded as `raw/`) and `provenance.json` come back locally.

The Screaming Frog project file (`*.seospider`, and its `*.dbseospider` companion) stays on the server and is never downloaded into the local `seo/` tree. If a run pulled before this change left an untracked `raw/crawl.seospider`, move the file out of the repo. If a project file is already in an unpushed commit, fixing that history is the operator's call.

`manifest.json` `structured_data_extraction` is `enabled` when the run's own provenance digest is in `approved_profiles` and both `structured_data_all.csv` and `structured_data_error_report.csv` downloaded; otherwise it stays `not_captured`.

The site name in the folder (`your-site-com`) is automatically derived from the URL you pass to `--url`.

Each run id is `<UTC timestamp>-<8 hex>` chosen by the integration, and `provenance.json` records the run id, profile and digest, Screaming Frog version and crawl times.

## Troubleshooting

**Doctor fails on the first step?** That is expected — fix what it says and run doctor again. It is designed to guide you through setup one step at a time.

**VPS not set up yet?** Follow [docs/vps-setup.md](docs/vps-setup.md).

**Want reusable crawl settings?** See [docs/spider-config.md](docs/spider-config.md).

**Want to validate the full workflow end to end?** See [docs/test-guide.md](docs/test-guide.md).
