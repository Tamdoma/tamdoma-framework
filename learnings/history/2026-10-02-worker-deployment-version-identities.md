# Worker deployment and version identities

Case: `emdash-fleet-backup`, review B, 2026-10-02, head `8095ca722a3cd824f016f0318b2152727d56c90d`.

Mechanism: the Cloudflare deployments endpoint contains a deployment `id` and serving `versions[].version_id`. A helper preserving only `id` and `created_on` loses the serving version identity. The fleet manifest then records the deployment ID as `active_worker_version`, while a test using `id: "version-newest"` hides the distinction.

Evidence: live Worker `emdash-fleet-v0` returned deployment `d689449c-5fda-4617-89c3-6dea050340a9` serving version `056412bf-9c7f-42a4-99a6-61d1236cfc01` at 100%. The persisted V2 manifest contains the deployment ID in its version field. Recorded in `issues/open/emdash-cms/emdash-operations/emdash-fleet-backup/review-B-evidence.json` and finding F2 in `review-B.md`.

Learning: preserve the external identifier that the consuming operation needs at the API boundary. Use representative output where related IDs differ, rather than assigning a version-shaped name to a deployment ID. Cloudflare documents the active version at `deployments[0].versions[0].version_id` in its [Builds API reference](https://developers.cloudflare.com/workers/ci-cd/builds/api-reference/#redeploy-current-deployment).

Report: https://github.com/Tamdoma/tamdoma-framework/issues/1063
