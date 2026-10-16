# Builds Wiring

Connect the GitHub repository to Cloudflare Workers Builds, create production and preview triggers, and trigger the first production build. Do not create the repository.

Both triggers carry `worker.repo_subdirectory` as the Cloudflare root-directory descriptor.

Under `runtime: emdash`, builds wiring audits triggers and deletes previews instead of creating them.
