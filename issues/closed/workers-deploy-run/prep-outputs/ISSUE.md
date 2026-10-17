# Issue: prep-outputs

- [headers-single-writer](headers-single-writer/brief.md): write-policy writes the whole `_headers` (CSP, baseline security headers, workers.dev noindex), the post-build gate checks it whole, and prep checks the shipped copy instead of writing it
- [prep-docs](prep-docs/brief.md): the prep docs, quickref and blueprint seed state the repo-root `output_dir` form and that deploy.yaml is machine-written, and the halt names the expected form
