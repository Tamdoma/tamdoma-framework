import fs from 'node:fs/promises';
import path from 'node:path';
import type {
  AppliedAnnotationsManifest,
  ClosureDisposition,
  ClosureProofRemediation,
  EditEvidence,
  EvidenceRoot,
  ObservedEvidence,
  ObservedFile
} from '../closure-proof';
import {
  LensClosureProofError,
  isMockupContentEvidence,
  locateEvidencePaths,
  observeFile,
  parseAppliedAnnotationsManifest,
  unreadableFile
} from '../closure-proof';
import { REPO_ROOT_MARKERS, resolveRepoPathField } from '../../../.claude/skills/_shared/libraries/repo-paths';

/** A handoff path whose first folder is `.spec`, `.claude` or `.temp` (written `/.spec/...` and similar) names that folder in the repository; every other value keeps `path.resolve` meaning. */
export function resolveHandoffPath(value: string): string {
  const firstSegment = value.replace(/^\/+/, '').split('/')[0] ?? '';
  return value.startsWith('/') && !value.startsWith('//') && REPO_ROOT_MARKERS.has(firstSegment)
    ? resolveRepoPathField(value)
    : path.resolve(value);
}

interface ClosureProofInputContext {
  commandName: 'Resolve' | 'Verify-closures';
  annotationId?: string;
}

const REMEDIATION_BY_COMMAND: Readonly<Record<ClosureProofInputContext['commandName'], ClosureProofRemediation>> = {
  Resolve: 'connectors/resolve',
  'Verify-closures': 'connectors/verify-closures'
};

export async function loadClosureProofInput(
  args: Record<string, string | boolean>,
  context: ClosureProofInputContext
): Promise<{ appliedAnnotationsPath: string; manifest: AppliedAnnotationsManifest }> {
  const remediation = REMEDIATION_BY_COMMAND[context.commandName];
  const manifestArgument = typeof args['applied-annotations'] === 'string'
    ? args['applied-annotations'].trim()
    : '';
  if (!manifestArgument) {
    throw new LensClosureProofError({
      code: 'LENS_CLOSURE_PROOF_REQUIRED',
      message: `${context.commandName} requires --applied-annotations <path> naming the supplied proof manifest.`,
      annotationId: context.annotationId,
      remediation
    });
  }
  const appliedAnnotationsPath = resolveHandoffPath(manifestArgument);
  let manifestText: string;
  try {
    manifestText = await fs.readFile(appliedAnnotationsPath, 'utf8');
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new LensClosureProofError({
      code: 'LENS_CLOSURE_PROOF_INVALID',
      message: `Cannot read applied-annotations manifest "${appliedAnnotationsPath}": ${message}`,
      appliedAnnotationsPath,
      annotationId: context.annotationId,
      remediation
    });
  }
  let manifest: AppliedAnnotationsManifest;
  try {
    manifest = parseAppliedAnnotationsManifest(manifestText, appliedAnnotationsPath);
  } catch (error) {
    if (!(error instanceof LensClosureProofError)) throw error;
    throw new LensClosureProofError({
      code: error.code,
      message: error.detail,
      appliedAnnotationsPath: error.appliedAnnotationsPath,
      annotationId: context.annotationId ?? error.annotationId,
      disposition: error.disposition,
      remediation
    });
  }
  return {
    appliedAnnotationsPath,
    manifest
  };
}

/** Same `win32` case normalization `comparablePath` applies in the connector-lane enforcement rule. */
function comparablePath(value: string): string {
  return process.platform === 'win32' ? value.toLowerCase() : value;
}

export function requireDeliverableRoot(
  args: Record<string, string | boolean>,
  context: ClosureProofInputContext
): string {
  const deliverableArgument = typeof args['deliverable-dir'] === 'string' ? args['deliverable-dir'].trim() : '';
  if (!deliverableArgument) {
    throw new LensClosureProofError({
      code: 'LENS_CLOSURE_PROOF_REQUIRED',
      message: `${context.commandName} requires --deliverable-dir <path> naming the deliverable the evidence is checked against.`,
      annotationId: context.annotationId,
      remediation: REMEDIATION_BY_COMMAND[context.commandName]
    });
  }
  return resolveHandoffPath(deliverableArgument);
}

/** `--content-dir` names the writer folder refine received as `content_path`; absent means a single-root closure. */
export function optionalContentRoot(args: Record<string, string | boolean>): string | null {
  const contentArgument = typeof args['content-dir'] === 'string' ? args['content-dir'].trim() : '';
  return contentArgument ? resolveHandoffPath(contentArgument) : null;
}

/**
 * The root `source` locations read under. `--repo-root` exists for invocation from another cwd;
 * in production the commands already run from the repository root, so cwd is the default.
 */
export function repoRootFromArgs(args: Record<string, string | boolean>): string {
  const repoArgument = typeof args['repo-root'] === 'string' ? args['repo-root'].trim() : '';
  return repoArgument ? path.resolve(repoArgument) : process.cwd();
}

export interface EvidenceRoots {
  deliverable: string;
  content: string | null;
  /** Repository root `source` locations read under; absent means process.cwd(), the `--repo-root` default. */
  repo?: string;
}

export interface ClosureEvidenceToRead {
  annotationId: string;
  disposition: ClosureDisposition;
  evidence: EditEvidence;
}

async function realDirectory(candidate: string, root: EvidenceRoot, context: ClosureProofInputContext): Promise<string> {
  try {
    return await fs.realpath(candidate);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new LensClosureProofError({
      code: 'LENS_CLOSURE_EVIDENCE_UNREADABLE',
      message: `Cannot resolve ${root} directory "${candidate}": ${message}`,
      annotationId: context.annotationId,
      remediation: REMEDIATION_BY_COMMAND[context.commandName]
    });
  }
}

function assertContained(
  realEvidencePath: string,
  realRoot: string,
  root: EvidenceRoot,
  evidencePath: string,
  context: ClosureProofInputContext
): void {
  const containedPrefix = `${comparablePath(realRoot)}${path.sep}`;
  if (!comparablePath(realEvidencePath).startsWith(containedPrefix)) {
    throw new LensClosureProofError({
      code: 'LENS_CLOSURE_PROOF_INVALID',
      message: `Evidence path "${evidencePath}" resolves to "${realEvidencePath}", outside the ${root} root "${realRoot}".`,
      annotationId: context.annotationId,
      remediation: REMEDIATION_BY_COMMAND[context.commandName]
    });
  }
}

/**
 * Refuses a mockup content entry when no content root was supplied: its writer file lives beside
 * the deliverable, never inside it, so reading it under the deliverable root would refuse for the
 * wrong reason.
 */
function assertContentRootSupplied(
  proofs: readonly ClosureEvidenceToRead[],
  roots: EvidenceRoots,
  context: ClosureProofInputContext
): void {
  if (roots.content !== null) return;
  const mockupEntry = proofs.find((proof) => isMockupContentEvidence(proof.disposition, proof.evidence));
  if (mockupEntry === undefined) return;
  throw new LensClosureProofError({
    code: 'LENS_CLOSURE_PROOF_REQUIRED',
    message: `${context.commandName} requires --content-dir <path> naming the writer folder: annotation "${mockupEntry.annotationId}" pairs a rendered surface with a writer file.`,
    annotationId: context.annotationId ?? mockupEntry.annotationId,
    disposition: mockupEntry.disposition,
    remediation: REMEDIATION_BY_COMMAND[context.commandName]
  });
}

/**
 * Reads each located evidence file once under its own root and pairs it with its entity-decoded
 * view. UTF-8 decodability is a gate, never a filter: an unreadable or undecodable file is recorded
 * as unreadable with its reason, so `verifyEditEvidence` refuses on it rather than silently checking
 * a smaller candidate set. Only a containment or symlink escape throws here, because that is a
 * path-safety refusal rather than a fact about the deliverable, and it must stop the read before it
 * happens.
 */
export async function loadObservedContent(
  roots: EvidenceRoots,
  proofs: readonly ClosureEvidenceToRead[],
  context: ClosureProofInputContext
): Promise<ObservedEvidence> {
  assertContentRootSupplied(proofs, roots, context);
  const contentRootSupplied = roots.content !== null;
  const observed = new Map<EvidenceRoot, Map<string, ObservedFile>>([['deliverable', new Map()], ['content', new Map()], ['source', new Map()]]);
  const realRoots = new Map<EvidenceRoot, string>([
    ['deliverable', await realDirectory(roots.deliverable, 'deliverable', context)]
  ]);
  for (const proof of proofs) {
    for (const location of locateEvidencePaths(proof.disposition, proof.evidence, contentRootSupplied)) {
      const rootFiles = observed.get(location.root)!;
      if (rootFiles.has(location.path)) continue;
      const rootDirectory = location.root === 'content' ? roots.content! : location.root === 'source' ? roots.repo ?? process.cwd() : roots.deliverable;
      const realRoot = realRoots.get(location.root) ?? await realDirectory(rootDirectory, location.root, context);
      realRoots.set(location.root, realRoot);
      const realEvidencePath = await fs.realpath(path.resolve(realRoot, location.path)).catch(() => null);
      if (realEvidencePath === null) {
        rootFiles.set(location.path, unreadableFile(`no file resolves under "${rootDirectory}"`));
        continue;
      }
      assertContained(realEvidencePath, realRoot, location.root, location.path, context);
      const bytes = await fs.readFile(realEvidencePath).catch((error: unknown) => {
        return error instanceof Error ? error : new Error(String(error));
      });
      rootFiles.set(location.path, bytes instanceof Error ? unreadableFile(bytes.message) : decodeEvidence(bytes));
    }
  }
  return observed;
}

function decodeEvidence(bytes: Buffer): ObservedFile {
  try {
    return observeFile(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } catch {
    return unreadableFile('the file is not valid UTF-8, so its literals cannot be checked');
  }
}
