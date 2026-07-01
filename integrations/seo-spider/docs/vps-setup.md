# SEO Spider VPS Setup

## What Is a VPS?

A VPS (Virtual Private Server) is a remote computer you rent from a hosting provider. It runs 24/7 in a data center. You connect to it over the internet to run software — in this case, Screaming Frog SEO Spider.

The SEO Spider integration works by connecting to your VPS over SSH, telling Screaming Frog to crawl a website, then downloading the results back to your local machine. You never need to install Screaming Frog locally.

If `seo-spider doctor` reports an SSH transport failure such as a connection reset, handshake reset, banner exchange failure, or timeout, use [ssh-troubleshooting.md](ssh-troubleshooting.md) instead. That means the network or SSH layer failed before the integration could determine the VPS setup state.

## What Is SSH?

SSH (Secure Shell) is a way to securely connect to a remote computer and run commands on it. Instead of typing a password every time, SSH uses a pair of key files:

- **Private key** — stays on your local machine, never shared with anyone
- **Public key** — gets copied to the VPS so it knows who you are

When you connect, the VPS checks that your private key matches the public key it has on file. No password needed.

## Before You Start

This guide assumes:
- You have a Windows VPS (HostHatch or any other provider)
- Screaming Frog SEO Spider is already installed on the VPS
- You can access the VPS through your provider's web console or Remote Desktop (RDP)

Minimum VPS specs: **4 GB RAM**, **Windows Server 2019 or later**. Screaming Frog needs RAM for crawling — 4 GB handles sites up to a few thousand pages.

## Adding a New Team Member (Fast Path)

If the VPS is already set up and running, a new team member only needs to:

1. Generate an SSH key on their local machine (see Step 1 below)
2. Send their public key to someone who already has VPS access
3. That person adds the key to `C:\ProgramData\ssh\administrators_authorized_keys` on the VPS (see Step 3)
4. Fix file permissions with the `icacls` command from Step 3
5. Fill in `.env` with the shared VPS IP, SSH username, and their local key path
6. Run `bun run integration seo-spider doctor` — should pass in 1-2 runs

If this is a brand new VPS that nobody has set up yet, follow the full guide starting at Step 1.

For day-to-day use on a shared VPS, assume one active crawl at a time. v1 does not include a built-in queue or crawl lock.

## What the Integration Expects on the VPS

These are the default paths the integration looks for. If your VPS uses different paths, update the integration config.

| What | Default path |
|------|-------------|
| Screaming Frog CLI | `C:\Program Files (x86)\Screaming Frog SEO Spider\ScreamingFrogSEOSpiderCli.exe` |
| Config directory | `C:\Users\<your-vps-username>\.ScreamingFrogSEOSpider` |
| Crawl output | `C:\data\crawls` |

## Step 1: Create an SSH Key on Your Local Machine

Open PowerShell on your local computer (not the VPS) and run:

```powershell
ssh-keygen -t ed25519 -f "$env:USERPROFILE\.ssh\id_ed25519" -N ""
```

This creates two files:
- `C:\Users\<you>\.ssh\id_ed25519` — your private key (keep this safe)
- `C:\Users\<you>\.ssh\id_ed25519.pub` — your public key (gets copied to the VPS)

If you already have these files, skip this step.

## Step 2: Enable SSH on the VPS

Connect to your VPS through Remote Desktop (RDP) or your provider's web console. Open PowerShell **as Administrator** and run these commands one at a time.

> **Note:** Some VPS providers (including HostHatch) do not pre-install OpenSSH Server. The commands below check for it and install it if missing.

**Check if SSH Server is installed:**

```powershell
Get-WindowsCapability -Online | Where-Object Name -like 'OpenSSH*'
```

**If it says `NotPresent` for `OpenSSH.Server`, install it:**

```powershell
Add-WindowsCapability -Online -Name OpenSSH.Server~~~~0.0.1.0
```

**Start the SSH service and make it start automatically on reboot:**

```powershell
Start-Service sshd
Set-Service -Name sshd -StartupType Automatic
```

**Allow SSH through the firewall (if not already allowed):**

```powershell
if (!(Get-NetFirewallRule -Name 'OpenSSH-Server-In-TCP' -ErrorAction SilentlyContinue)) {
  New-NetFirewallRule -Name 'OpenSSH-Server-In-TCP' -DisplayName 'OpenSSH Server (sshd)' -Enabled True -Direction Inbound -Protocol TCP -Action Allow -LocalPort 22
}
```

**Verify it is running:**

```powershell
Get-Service sshd
```

You should see `Status: Running`.

**Enable public key authentication:**

Some Windows Server installs have public key authentication disabled by default. Open the SSH config file:

```powershell
notepad C:\ProgramData\ssh\sshd_config
```

Find the line `#PubkeyAuthentication yes` and remove the `#` so it reads:

```
PubkeyAuthentication yes
```

Save the file and restart the SSH service:

```powershell
Restart-Service sshd
```

If the line already says `PubkeyAuthentication yes` (without the `#`), you can skip this.

## Step 3: Copy Your Public Key to the VPS

You need to put your public key on the VPS so it recognizes your local machine.

**On your local machine**, run this to see your public key:

```powershell
Get-Content "$env:USERPROFILE\.ssh\id_ed25519.pub"
```

Copy the entire line of output (it starts with `ssh-ed25519`).

**On the VPS** (still in the Administrator PowerShell session), open the authorized keys file:

```powershell
notepad C:\ProgramData\ssh\administrators_authorized_keys
```

Paste your public key into the file. Save and close Notepad.

Then fix the file permissions (SSH requires this):

```powershell
icacls "C:\ProgramData\ssh\administrators_authorized_keys" /inheritance:r /grant "Administrators:F" /grant "SYSTEM:F"
```

**Verify the key was pasted correctly:**

```powershell
Get-Content C:\ProgramData\ssh\administrators_authorized_keys
```

You should see a line starting with `ssh-ed25519` followed by a long string of characters. If you see placeholder text or the file is empty, go back and paste your real public key.

## Step 4: Test the SSH Connection

Back on **your local machine**, try connecting:

```powershell
ssh -i "$env:USERPROFILE\.ssh\id_ed25519" <your-vps-username>@YOUR_VPS_IP
```

Replace `YOUR_VPS_IP` with your actual VPS IP address (from your hosting provider dashboard).

The first time, it will ask you to accept the server fingerprint — type `yes`.

If you get a PowerShell prompt on the VPS, it worked. Type `exit` to disconnect.

### SSH Troubleshooting

| Problem | What to do |
|---------|-----------|
| "Permission denied (publickey)" | Your public key is not on the VPS, or the permissions are wrong. Redo Step 3. |
| "Host key verification failed" | Run the `ssh` command manually, type `yes` to accept the fingerprint. |
| "Connection refused" | SSH Server is not running on the VPS. Redo Step 2. |
| "Connection timed out" | Check your VPS IP address. Check the VPS firewall allows port 22. |
| Wrong key path error | Make sure `SEO_SPIDER_SSH_KEY_PATH` in your `.env` uses forward slashes: `C:/Users/YourName/.ssh/id_ed25519` |
| "Invalid user" or "no such user" | Wrong username. On the VPS, run `whoami` and use only the part after the backslash. |
| Key file exists but still "Permission denied" | Check `administrators_authorized_keys` permissions: rerun the `icacls` command from Step 3. Also verify `PubkeyAuthentication yes` is uncommented in `C:\ProgramData\ssh\sshd_config`. |
| SSH output shows garbled characters or `\r\n` | Normal for Windows SSH. The integration handles this automatically. |

## Step 5: Prepare Screaming Frog on the VPS

These steps happen **on the VPS** (connect via RDP or SSH).

**Check the CLI is installed:**

> **Note:** Screaming Frog often installs to `C:\Program Files (x86)\Screaming Frog SEO Spider\`. If the command below does not work, find the actual location:
>
> ```powershell
> Get-ChildItem 'C:\Program Files*\Screaming Frog*\*Cli*'
> ```

```powershell
Test-Path 'C:\Program Files (x86)\Screaming Frog SEO Spider\ScreamingFrogSEOSpiderCli.exe'
```

This should return `True`. If it returns `False`, use the discovery command above to find the actual path, then update the integration config to match.

**Create the config directory:**

> **Note:** This directory does not exist until you open the Screaming Frog GUI for the first time. Since headless VPS setups skip the GUI, you must create it manually.

```powershell
New-Item -ItemType Directory -Force -Path "$env:USERPROFILE\.ScreamingFrogSEOSpider" | Out-Null
```

**Add your licence:**

Find your licence key at [your Screaming Frog account page](https://www.screamingfrog.co.uk/seo-spider/account/). Then run:

```powershell
Set-Content -Path "$env:USERPROFILE\.ScreamingFrogSEOSpider\licence.txt" -Value "your.email@example.com`nYOUR-LICENCE-KEY"
```

Replace `your.email@example.com` with your Screaming Frog account email and `YOUR-LICENCE-KEY` with the actual key. The `` `n `` is PowerShell's newline character — it puts the email on the first line and the key on the second.

**Accept the EULA (required for headless operation):**

```powershell
'eula.accepted=11' | Set-Content -Path "$env:USERPROFILE\.ScreamingFrogSEOSpider\spider.config"
```

**Create the output directory where crawl results will be saved:**

```powershell
New-Item -ItemType Directory -Force -Path 'C:\data\crawls' | Out-Null
```

## Step 6: Test Everything on the VPS

Run these checks on the VPS to make sure everything is in place:

```powershell
Test-Path 'C:\Program Files (x86)\Screaming Frog SEO Spider\ScreamingFrogSEOSpiderCli.exe'
Test-Path "$env:USERPROFILE\.ScreamingFrogSEOSpider\licence.txt"
Select-String -LiteralPath "$env:USERPROFILE\.ScreamingFrogSEOSpider\spider.config" -Pattern '^eula\.accepted=\d+$'
Test-Path 'C:\data\crawls'
```

All four should return `True`. If any fails, go back and fix that step. If the CLI path returns `False`, find the actual path with `Get-ChildItem 'C:\Program Files*\Screaming Frog*\*Cli*'`.

**Optional: Run a test crawl** to make sure Screaming Frog works end to end:

```powershell
& 'C:\Program Files (x86)\Screaming Frog SEO Spider\ScreamingFrogSEOSpiderCli.exe' `
  --crawl 'https://example.com' `
  --headless `
  --output-folder 'C:\data\crawls\test' `
  --export-tabs 'Internal:All' `
  --timestamped-output
```

After it finishes, check that a folder appeared inside `C:\data\crawls\test\` with a CSV file in it.

## Step 7: Go Back to Doctor

You are done with VPS setup. Go back to your local machine and run:

```powershell
bun run integration seo-spider doctor
```

Doctor will verify the connection from your local machine to the VPS. Fix anything it reports and rerun until all checks pass.

