# Deploy guide — {{site}}

Runtime: {{runtime_versions}}
Source commit: {{commit}}
Export date: {{date}}

## Before you build

{{placeholders}}

## Deploy steps

```bash
git clone <repo-url>
cd <project-dir>
bun install --frozen-lockfile
SITE={{site}} bun run build
```

Deploy the `dist/` output. Build command: {{build_command}}

## Oversize media

{{oversize_media}}

## Inventory

{{inventory}}
