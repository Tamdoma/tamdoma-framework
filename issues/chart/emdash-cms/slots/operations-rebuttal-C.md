none

Checked and agreed: a failed scheduled run is caught and logged only (packages/cloudflare/src/worker.ts:114-115), the CLI ships in the `emdash` package (core/package.json:2-8), R2 has no object versioning (GetBucketVersioning and PutBucketVersioning are unimplemented, developers.cloudflare.com/r2/api/s3/api), and a transfer package leaves out users and secrets (site-transfer.mdx:16-21). I withdraw 1b: the same script on a daily schedule is the only way a deleted or replaced image is recoverable, since R2 keeps no history.
