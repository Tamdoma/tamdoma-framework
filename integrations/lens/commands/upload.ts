import type { IntegrationCommand } from '../../_internal/types';
import {
  LENS_MOCKUP_MAX_BATCH_BYTES,
  LENS_MOCKUP_MAX_BATCH_FILES,
  LensMockupSubpathSafetyError,
  diffMockupSets,
  enumerateLocalMockupFiles,
  getLensProjectId,
  lensProjectRoute,
  lensProvisioningRequestJson,
  lensRequestMultipart,
  splitUploadBatches,
  validateMockupFiles,
  writeLensCommandArtifact
} from '../shared';

const upload: IntegrationCommand = async (ctx) => {
  const dir = typeof ctx.args.dir === 'string' ? ctx.args.dir.trim() : '';
  if (!dir) {
    throw new Error('Upload requires --dir <folder>');
  }

  const projectId = getLensProjectId(ctx.profile, ctx.settings, ctx.envValues);
  const files = await enumerateLocalMockupFiles(dir);
  if (files.length === 0) {
    throw new Error(
      `Upload refuses to mirror the empty folder "${dir}": mirroring an empty local set would wipe the remote mockup set`
    );
  }

  const violations = await validateMockupFiles(files);
  if (violations.length > 0) {
    if (violations.some((violation) => violation.kind === 'subpath-reference')) {
      throw new LensMockupSubpathSafetyError(violations);
    }
    throw new Error(
      `Upload pre-validation failed with ${violations.length} violation(s):\n${violations
        .map((violation) => `- ${violation.path}: ${violation.reason}`)
        .join('\n')}`
    );
  }

  const route = lensProjectRoute(projectId, '/mockups');
  const remoteBeforePayload = await lensProvisioningRequestJson<{ files: Array<{ path: string }> }>(ctx, 'GET', route);
  const remoteBefore = remoteBeforePayload.files.map((file) => file.path);

  const batches = splitUploadBatches(files, LENS_MOCKUP_MAX_BATCH_FILES, LENS_MOCKUP_MAX_BATCH_BYTES);
  const writtenPaths: string[] = [];
  for (const batch of batches) {
    const form = new FormData();
    for (const file of batch) {
      form.append(file.path, Bun.file(file.absPath), file.path);
    }
    const response = await lensRequestMultipart<{ written: string[] }>(ctx, route, form);
    writtenPaths.push(...response.written);
  }

  const localPaths = files.map((file) => file.path);
  const { toDelete } = diffMockupSets(localPaths, remoteBefore);
  for (const stalePath of toDelete) {
    await lensProvisioningRequestJson<{ ok: true; path: string }>(
      ctx,
      'DELETE',
      `${route}?path=${encodeURIComponent(stalePath)}`
    );
  }

  const remoteAfterPayload = await lensProvisioningRequestJson<{ files: Array<{ path: string }> }>(ctx, 'GET', route);
  const remoteAfter = remoteAfterPayload.files.map((file) => file.path);
  const { missingRemotely, extraRemotely } = diffMockupSets(localPaths, remoteAfter);
  if (missingRemotely.length > 0 || extraRemotely.length > 0) {
    throw new Error(
      `Upload mirror verification failed for project ${projectId}: the remote set does not equal the local set` +
        ` (missing remotely: [${missingRemotely.join(', ')}]; extra remotely: [${extraRemotely.join(', ')}])`
    );
  }

  const bytesByPath = new Map(files.map((file) => [file.path, file.bytes]));
  const result = {
    ok: true,
    action: 'upload',
    projectId,
    sourceDir: dir,
    written: writtenPaths.map((writtenPath) => ({ path: writtenPath, bytes: bytesByPath.get(writtenPath)! })),
    deleted: toDelete,
    remoteBefore,
    remoteAfter,
    batches: batches.length,
    totalBytes: files.reduce((sum, file) => sum + file.bytes, 0)
  };
  const { jsonPath } = await writeLensCommandArtifact(ctx.artifactDir, 'upload', result);
  return { ...result, artifact: jsonPath };
};

export default upload;
