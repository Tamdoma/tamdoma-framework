# Crawl Profiles

## What Are Crawl Profiles?

A crawl profile is a saved set of Screaming Frog settings — things like which pages to include or exclude, how deep to crawl, what user agent to use, and whether to render JavaScript. Instead of configuring these every time, you save them once as a `.seospiderconfig` file and reuse them.

Profiles live on the VPS, not on your local machine.

## Why Use Profiles?

Without a profile, every crawl uses Screaming Frog's defaults. That works for basic audits, but you will likely want to:

- Exclude admin pages, staging URLs, or tracking parameters
- Set a consistent user agent across audits
- Limit crawl depth for large sites
- Enable JavaScript rendering for single-page apps (React, Vue, Angular)

## Where Profiles Live

Profiles go in this folder on your VPS:

```
C:\Users\<your-vps-username>\.ScreamingFrogSEOSpider\
```

Each profile is a file ending in `.seospiderconfig`. For example:

```
C:\Users\<your-vps-username>\.ScreamingFrogSEOSpider\recommended.seospiderconfig
```

## How to Create a Profile

1. Connect to the VPS via Remote Desktop (RDP)
2. Open Screaming Frog (the GUI version, not the CLI)
3. Configure the crawl settings you want
4. Go to **File > Save As** and save it as `recommended.seospiderconfig` in the config directory above

### Suggested Settings for a First Profile

- **Crawl mode**: Spider (standard website crawl)
- **Crawl depth**: Start with 5 or less for your first run
- **URL exclusions**: Remove admin paths, preview URLs, tracking parameters
- **Rendering**: Text-only (switch to JavaScript only if the site needs it)
- **User agent**: Pick one and stick with it across audits
- **Analysis**: Enable title, meta description, H1, canonicals, directives, and image alt text checks

## Suggested Profile Set

Keep it simple — a few focused profiles instead of one giant config:

| Profile name | When to use |
|-------------|-------------|
| `recommended` | Default crawl for normal websites |
| `js-rendered` | Same as recommended, but with JavaScript rendering on |
| `authenticated` | For sites that require login (paired with an auth config) |

## Using a Profile

Once a profile exists on the VPS, use it with `--config`:

```powershell
bun run integration seo-spider pull --url https://your-site.com --config recommended
```

For a JavaScript-heavy site:

```powershell
bun run integration seo-spider pull --url https://your-site.com --config js-rendered
```

You do not need the `.seospiderconfig` extension — just the name.

## Approved Profiles

A profile name listed in `settings.approved_profiles` in `config.yaml` is bound by digest, not by name alone:

```yaml
settings:
  approved_profiles:
    technical-audit-v1: <64-hex sha256 of the committed file>
```

For each approved name the integration expects the exact bytes at `integrations/seo-spider/profiles/<name>.seospiderconfig` in this repo. Before any SSH call it hashes that file and refuses to pull when the digest differs, naming both digests. On a match it uploads the committed file into the run's `profile\` folder on the VPS and passes that copy to `--config`; the run's `config_sha256` provenance therefore proves which bytes configured the crawl.

A profile name not in `approved_profiles` keeps the behavior above: `--config` resolves under `sf_config_dir` on the VPS and nothing is uploaded.

Changing an approved profile means new bytes, a new digest, and a new `approved_profiles` entry — the two are updated together. The audit profile `technical-audit-v1` enables structured-data extraction (JSON-LD, Microdata, RDFa) and validation, which is what makes the `structured_data_extraction: enabled` manifest state possible.

## What Profiles Should NOT Control

The integration already handles export settings (which CSV files to generate and where to save them). Your profile should focus on **crawl behavior**:

- What to crawl (inclusions, exclusions, depth)
- How to crawl (user agent, rendering, robots behavior)

The integration controls:

- Which exports are generated
- Where output files go
- Whether this is a regular `pull` or a verification `resolve`

## Testing a Profile

Before using a profile through the integration, test it directly on the VPS to make sure it works:

```powershell
& 'C:\Program Files (x86)\Screaming Frog SEO Spider\ScreamingFrogSEOSpiderCli.exe' `
  --crawl 'https://example.com' `
  --headless `
  --config 'C:\Users\<your-vps-username>\.ScreamingFrogSEOSpider\recommended.seospiderconfig' `
  --output-folder 'C:\data\crawls\test' `
  --timestamped-output
```

If the crawl runs and produces output files, the profile works.

> **Note:** If Screaming Frog is installed somewhere else on your VPS, use that path instead. To find the actual location, run:
>
> ```powershell
> Get-ChildItem 'C:\Program Files*\Screaming Frog*\*Cli*'
> ```

## Troubleshooting

**`project` does not show your profile?**
- Check the file ends with `.seospiderconfig`
- Check it is in the right folder on the VPS (`C:\Users\<your-vps-username>\.ScreamingFrogSEOSpider\`)
- Check the name you pass to `--config` matches the filename without the extension

**Profile works in the GUI but fails with the CLI?**
- Re-check the rendering mode
- Make sure the profile does not depend on something that only exists in a desktop session
- Test the same profile directly with the CLI command above
