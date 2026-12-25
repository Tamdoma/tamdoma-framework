import type { IntegrationCommand, IntegrationCommandPreparer, IntegrationContext } from '../../_internal/types';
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
import type { LensMockupFile } from '../shared';
import { LENS_MOCKUP_CONTENT_TYPES, LENS_MOCKUP_MAX_FILE_BYTES } from '../mockup-types';
import { checkMockupSupport, fetchLensSchema, formatSupportGaps } from '../mockup-support';
import { resolveHandoffPath } from './closure-proof-input';

interface PreparedUpload {
  dir: string;
  projectId: string;
  files: LensMockupFile[];
}

async function readRemoteMockupPaths(ctx: IntegrationContext, route: string): Promise<string[]> {
  const payload = await lensProvisioningRequestJson<{ files: Array<{ path: string }> }>(ctx, 'GET', route);
  return payload.files.map((file) => file.path);
}

async function uploadMockupBatches(
  ctx: IntegrationContext,
  route: string,
  files: readonly LensMockupFile[]
): Promise<{ writtenPaths: string[]; batchCount: number }> {
  const batches = splitUploadBatches(files, LENS_MOCKUP_MAX_BATCH_FILES, LENS_MOCKUP_MAX_BATCH_BYTES);
  const writtenPaths: string[] = [];
  for (const batch of batches) {
    const form = new FormData();
    for (const file of batch) form.append(file.path, Bun.file(file.absPath), file.path);
    const response = await lensRequestMultipart<{ written: string[] }>(ctx, route, form);
    writtenPaths.push(...response.written);
  }
  return { writtenPaths, batchCount: batches.length };
}

async function deleteRemoteMockups(ctx: IntegrationContext, route: string, paths: readonly string[]): Promise<void> {
  for (const stalePath of paths) {
    await lensProvisioningRequestJson<{ ok: true; path: string }>(
      ctx,
      'DELETE',
      `${route}?path=${encodeURIComponent(stalePath)}`
    );
  }
}

function assertRemoteSetEquality(projectId: string, localPaths: readonly string[], remotePaths: readonly string[]): void {
  const { missingRemotely, extraRemotely } = diffMockupSets(localPaths, remotePaths);
  if (missingRemotely.length === 0 && extraRemotely.length === 0) return;
  throw new Error(
    `Upload mirror verification failed for project ${projectId}: the remote set does not equal the local set` +
      ` (missing remotely: [${missingRemotely.join(', ')}]; extra remotely: [${extraRemotely.join(', ')}])`
  );
}

async function executePreparedUpload(ctx: IntegrationContext, prepared: PreparedUpload): Promise<Record<string, unknown>> {
  const route = lensProjectRoute(prepared.projectId, '/mockups');
  const schema = await fetchLensSchema(ctx.baseUrl!, ctx.basePath!);
  const gaps = checkMockupSupport(LENS_MOCKUP_CONTENT_TYPES, LENS_MOCKUP_MAX_FILE_BYTES, schema);
  if (gaps.length > 0) {
    throw new Error(`Upload refused: ${formatSupportGaps(gaps)}`);
  }
  const remoteBefore = await readRemoteMockupPaths(ctx, route);
  const { writtenPaths, batchCount } = await uploadMockupBatches(ctx, route, prepared.files);
  const localPaths = prepared.files.map((file) => file.path);
  const { toDelete } = diffMockupSets(localPaths, remoteBefore);
  await deleteRemoteMockups(ctx, route, toDelete);
  const remoteAfter = await readRemoteMockupPaths(ctx, route);
  assertRemoteSetEquality(prepared.projectId, localPaths, remoteAfter);

  const bytesByPath = new Map(prepared.files.map((file) => [file.path, file.bytes]));
  const result = {
    ok: true,
    action: 'upload',
    projectId: prepared.projectId,
    sourceDir: prepared.dir,
    written: writtenPaths.map((writtenPath) => ({ path: writtenPath, bytes: bytesByPath.get(writtenPath)! })),
    deleted: toDelete,
    remoteBefore,
    remoteAfter,
    batches: batchCount,
    totalBytes: prepared.files.reduce((sum, file) => sum + file.bytes, 0)
  };
  const { jsonPath } = await writeLensCommandArtifact(ctx.artifactDir, 'upload', result);
  return { ...result, artifact: jsonPath };
}

export const prepareUpload: IntegrationCommandPreparer = async (ctx) => {
  const dir = typeof ctx.args.dir === 'string' ? ctx.args.dir.trim() : '';
  if (!dir) {
    throw new Error('Upload requires --dir <folder>');
  }

  const projectId = getLensProjectId(ctx.profile, ctx.settings, ctx.envValues);
  const files = await enumerateLocalMockupFiles(resolveHandoffPath(dir));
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

  const prepared = { dir, projectId, files };
  return (sessionCtx) => executePreparedUpload(sessionCtx, prepared);
};

const upload: IntegrationCommand = async (ctx) => (await prepareUpload(ctx))(ctx);

export default upload;
