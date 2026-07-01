# SEO Spider Test Guide

This guide shows you exactly how to test the SEO Spider workflow against a target site.

It assumes:
- you are working in your project directory
- you want Claude to run the real workflow
- you want the simplest possible process

## What You Are Proving

You are proving 4 things:

1. The `seo` workspace activates correctly.
2. The crawl lands in the real repo-root SEO workspace:
   `seo/<site-slug>/crawls/<timestamp>/...`
3. The analysis writes findings into the SEO workspace deliverables area.
4. After approval, the findings are promoted into shared deliverables for another workspace to use later.

## Before You Start

Open your project root in PowerShell:

```powershell
cd <your-project-root>
```

Open 2 terminals in this same folder:

- Terminal 1 = Claude
- Terminal 2 = checking things

## Step 1: Get The 3 `.env` Values

You need these 3 values:

```env
SEO_SPIDER_SSH_HOST=...
SEO_SPIDER_SSH_USER=...
SEO_SPIDER_SSH_KEY_PATH=...
```

### 1A. Get `SEO_SPIDER_SSH_HOST`

This is your Windows VPS public IP or hostname.

How to get it:

1. Log into your hosting provider dashboard.
2. Open your VPS details page.
3. Look for one of these labels:
   - `IP Address`
   - `Public IP`
   - `IPv4`
   - `Hostname`
4. If you are unsure, use the public IP.

Example:

```env
SEO_SPIDER_SSH_HOST=123.45.67.89
```

### 1B. Get `SEO_SPIDER_SSH_USER`

This is the Windows username you will SSH into.

How to get it:

1. Open the VPS through RDP or the provider console.
2. Open PowerShell on the VPS.
3. Run:

```powershell
whoami
```

You will get something like:

```text
MYVPS\Administrator
```

or:

```text
MYVPS\john
```

Use only the username part after the slash.

Examples:

```env
SEO_SPIDER_SSH_USER=Administrator
```

or:

```env
SEO_SPIDER_SSH_USER=john
```

### 1C. Get `SEO_SPIDER_SSH_KEY_PATH`

This is the path on your local computer to your private SSH key.

On your local machine, in PowerShell, run:

```powershell
Test-Path "$env:USERPROFILE\.ssh\id_ed25519"
Test-Path "$env:USERPROFILE\.ssh\id_rsa"
$env:USERNAME
```

What this tells you:

- if `id_ed25519` exists, use that
- otherwise, if `id_rsa` exists, use that
- `$env:USERNAME` tells you your local Windows username

Example:

If your local username is `YourName` and `id_ed25519` exists:

```env
SEO_SPIDER_SSH_KEY_PATH=C:/Users/YourName/.ssh/id_ed25519
```

If only `id_rsa` exists:

```env
SEO_SPIDER_SSH_KEY_PATH=C:/Users/YourName/.ssh/id_rsa
```

### 1D. If You Do Not Have An SSH Key Yet

On your local machine, run:

```powershell
ssh-keygen -t ed25519 -f "$env:USERPROFILE\.ssh\id_ed25519" -N ""
```

Then use:

```env
SEO_SPIDER_SSH_KEY_PATH=C:/Users/YOUR_LOCAL_USERNAME/.ssh/id_ed25519
```

## Step 2: Put The Values Into `.env`

In the repo root, create or update `.env` so it contains:

```env
SEO_SPIDER_SSH_HOST=YOUR_VPS_IP_OR_HOST
SEO_SPIDER_SSH_USER=YOUR_WINDOWS_VPS_USERNAME
SEO_SPIDER_SSH_KEY_PATH=C:/Users/YourName/.ssh/id_ed25519
```

Do not continue until this is filled in.

## Step 3: Run The 3 Setup Checks

In Terminal 2, run these one by one:

```powershell
bun run integrations:verify
bun run framework:verify
bun run integration seo-spider doctor
```

What should happen:

- `integrations:verify` passes
- `framework:verify` passes
- `bun run integration seo-spider doctor` passes all required steps

If `doctor` fails:

1. stop
2. fix only the first failing thing
3. run `bun run integration seo-spider doctor` again

Keep doing that until doctor passes.

## Step 4: Start Claude

In Terminal 1:

```powershell
claude
```

Then inside Claude run:

```text
/admin-project-init
/admin-activate-workspace seo
```

## Step 5: Confirm The SEO Workspace Exists

In Terminal 2, run:

```powershell
Test-Path seo
Test-Path .spec/workspaces/seo/orchestrator
Test-Path .spec/workspaces/seo/deliverables
Test-Path .spec/workspaces/seo/logs
```

All 4 should say `True`.

If they do not, stop there.

## Step 6: Select The Blueprint

In Claude:

```text
/admin-select-blueprint technical-seo-audit
```

## Step 7: Tell Claude Exactly What To Do

In Claude, paste this (replace the URL with your target site):

```text
Use https://www.example.com as the target URL. Use the default SEO Spider config unless preflight requires otherwise. Run the technical-seo-audit flow through analysis and stop at review so I can inspect the outputs before approval.
```

## Step 8: Wait For Preflight And Crawl

While Claude is working, go to Terminal 2 and check whether the crawl files appear.

Run:

```powershell
Get-ChildItem seo
```

You should see a folder for the site. For example:

```powershell
Get-ChildItem seo\example-com
Get-ChildItem seo\example-com\crawls
Get-Content seo\example-com\latest.json
```

If the slug is slightly different, use whatever folder name actually appeared under `seo\`.

## Step 9: Open The Newest Crawl Folder

After a crawl folder appears, inspect it:

```powershell
Get-ChildItem seo\example-com\crawls\<timestamp>
Get-ChildItem seo\example-com\crawls\<timestamp>\raw
Get-Content seo\example-com\crawls\<timestamp>\manifest.json
```

Replace `<timestamp>` with the real folder name.

What you want to see:

- a `raw` folder
- CSV/export files inside `raw`
- `manifest.json` beside `raw`

## Step 10: Let Claude Stop At Review

Do not approve yet.

When Claude says it has reached review, inspect the findings pack in Terminal 2:

```powershell
Get-ChildItem .spec\workspaces\seo\deliverables\seo\technical-seo-audit\example-com
Get-Content .spec\workspaces\seo\deliverables\seo\technical-seo-audit\example-com\findings.json
Get-Content .spec\workspaces\seo\deliverables\seo\technical-seo-audit\example-com\remediation-plan.md
```

Replace `example-com` with your actual site slug if different.

What you want to see:

- `findings.json` exists
- `remediation-plan.md` exists
- the remediation plan looks like real instructions

## Step 11: Approve In Claude

If the outputs look good, go back to Claude and say:

```text
I reviewed it. Approve and continue.
```

## Step 12: Check Shared Promotion

Back in Terminal 2, run:

```powershell
Get-ChildItem .spec\shared\deliverables\seo\technical-seo-audit\example-com
Get-Content .spec\workspaces\seo\deliverables\seo\technical-seo-audit\example-com\promoted-to.txt
```

Replace `example-com` with your actual site slug if different.

What you want to see:

- files under `.spec\shared\deliverables\seo\technical-seo-audit\<your-site-slug>`
- a `promoted-to.txt` file in the workspace-local deliverable folder

## Step 13: Final Success Check

The test is successful if all of these are true:

1. `seo\<your-site-slug>\crawls\...` exists
2. raw crawl files are inside that crawl folder
3. `.spec\workspaces\seo\deliverables\seo\technical-seo-audit\<your-site-slug>\` exists
4. `.spec\shared\deliverables\seo\technical-seo-audit\<your-site-slug>\` exists after approval
5. nothing touched `website\`

## Step 14: If Something Breaks

### If `doctor` fails

- stop
- fix the first failing step only
- rerun `bun run integration seo-spider doctor`

### If crawl files never appear in `seo\...`

The VPS crawl did not complete correctly.

### If findings files never appear in `.spec\workspaces\seo\deliverables\...`

The analysis phase failed.

### If shared files never appear in `.spec\shared\deliverables\...`

Promotion failed after review.

## What Stays The Same No Matter What

Even after the Windows fixes:

- crawls still go into the repo-root SEO workspace
- the raw crawl evidence is still the real SEO workspace output
- shared findings still go into `.spec/shared/deliverables/...`
- website fixes still belong to a different website-workspace blueprint later
