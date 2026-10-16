# Builds Wiring

Connect the GitHub repository to Cloudflare Workers Builds, create production and preview triggers, and trigger the first production build. Do not create the repository. The first production build request is pinned to the pushed and verified source commit (`commit_hash`), and the build record's recorded commit is checked before anything is recorded live.

Both triggers carry `worker.repo_subdirectory` as the Cloudflare root-directory descriptor.

Under `runtime: emdash`, builds wiring audits triggers and deletes previews instead of creating them.
