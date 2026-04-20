/**
 * DELIVERABLE VERIFICATION UTILITY
 *
 * Called by orchestrator after sub-agent Task completes.
 * Verifies all expected deliverables exist at declared paths.
 */

import * as fs from 'fs';
import * as path from 'path';
import { resolveInRepo, workspaceSpecRelative } from './paths';

interface SimpleYamlResult {
  [key: string]: unknown;
  total_batches?: number;
  completed_batches?: number;
  current_batch?: number | null;
  status?: string;
}

interface BatchVerifyResult {
  verified: boolean;
  manifestPath: string;
  batches: { found: string[]; missing: string[] };
  issues: string[];
  manifest: SimpleYamlResult | null;
}

interface DeliverableExpectations {
  deliverables?: string[];
  qaLogs?: string[];
  requireQa?: boolean;
}

interface DeliverableVerifyResult {
  verified: boolean;
  deliverables: { found: string[]; missing: string[] };
  batchedDeliverables: BatchVerifyResult[];
  qaLogs: { found: string[]; missing: string[] };
  message: string;
}

interface ExpectedPathContext {
  agent: string;
  deliverableType: string;
  deliverableName: string;
  taskDate?: string;
  taskName?: string;
}

function parseSimpleYaml(content: string): SimpleYamlResult {
  const result: SimpleYamlResult = {};
  const lines = content.split('\n');

  for (const line of lines) {
    const match = line.match(/^(\w+):\s*(.+)?$/);
    if (match) {
      const key = match[1];
      let value: unknown = (match[2] || '').trim().replace(/^['"]|['"]$/g, '');

      if (value === 'null') value = null;
      else if (value === 'true') value = true;
      else if (value === 'false') value = false;
      else if (typeof value === 'string' && /^\d+$/.test(value)) value = parseInt(value, 10);

      result[key] = value;
    }
  }

  return result;
}

/**
 * Verify a single file exists.
 */
export function fileExists(filePath: string): boolean {
  try {
    const absolutePath = path.isAbsolute(filePath)
      ? filePath
      : resolveInRepo(filePath);
    return fs.existsSync(absolutePath);
  } catch {
    return false;
  }
}

/**
 * Check if a path is a batched deliverable (directory with _batch.yaml).
 */
export function isBatchedDeliverable(deliverablePath: string): boolean {
  try {
    const absolutePath = path.isAbsolute(deliverablePath)
      ? deliverablePath
      : resolveInRepo(deliverablePath);
    const manifestPath = path.join(absolutePath, '_batch.yaml');
    return fs.existsSync(manifestPath);
  } catch {
    return false;
  }
}

/**
 * Verify a batched deliverable.
 */
export function verifyBatchedDeliverable(manifestPath: string): BatchVerifyResult {
  const results: BatchVerifyResult = {
    verified: true,
    manifestPath,
    batches: { found: [], missing: [] },
    issues: [],
    manifest: null
  };

  try {
    const absolutePath = path.isAbsolute(manifestPath)
      ? manifestPath
      : resolveInRepo(manifestPath);

    if (!fs.existsSync(absolutePath)) {
      results.verified = false;
      results.issues.push(`Manifest not found: ${manifestPath}`);
      return results;
    }

    const manifestContent = fs.readFileSync(absolutePath, 'utf8');
    const manifest = parseSimpleYaml(manifestContent);
    results.manifest = manifest;

    const requiredFields = ['total_batches', 'completed_batches', 'status'];
    for (const field of requiredFields) {
      if (manifest[field] === undefined) {
        results.issues.push(`Manifest missing field: ${field}`);
        results.verified = false;
      }
    }

    const batchDir = path.dirname(absolutePath);
    const completedBatches = (manifest.completed_batches as number) || 0;

    for (let i = 1; i <= completedBatches; i++) {
      const batchFilename = `batch-${String(i).padStart(3, '0')}.md`;
      const batchPath = path.join(batchDir, batchFilename);

      if (fs.existsSync(batchPath)) {
        results.batches.found.push(batchFilename);
      } else {
        results.batches.missing.push(batchFilename);
        results.verified = false;
      }
    }

    if (manifest.status === 'complete') {
      if (manifest.completed_batches !== manifest.total_batches) {
        results.issues.push(
          `Status is 'complete' but batch count mismatch: ${manifest.completed_batches}/${manifest.total_batches}`
        );
        results.verified = false;
      }
    }

    if (manifest.status === 'in_progress' && manifest.current_batch === null) {
      results.issues.push(`Status is 'in_progress' but current_batch is null`);
    }

  } catch (e) {
    results.verified = false;
    results.issues.push(`Error reading manifest: ${(e as Error).message}`);
  }

  return results;
}

/**
 * Verify all expected deliverables exist.
 */
export function verifyDeliverables(expectations: DeliverableExpectations): DeliverableVerifyResult {
  const {
    deliverables = [],
    qaLogs = [],
    requireQa = false
  } = expectations;

  const results: DeliverableVerifyResult = {
    verified: true,
    deliverables: { found: [], missing: [] },
    batchedDeliverables: [],
    qaLogs: { found: [], missing: [] },
    message: ''
  };

  for (const delPath of deliverables) {
    if (isBatchedDeliverable(delPath)) {
      const manifestPath = path.join(delPath, '_batch.yaml');
      const batchResult = verifyBatchedDeliverable(manifestPath);
      results.batchedDeliverables.push(batchResult);

      if (batchResult.verified) {
        results.deliverables.found.push(`${delPath}/ (batched: ${batchResult.batches.found.length} batches)`);
      } else {
        results.deliverables.missing.push(`${delPath}/ (batched - issues: ${batchResult.issues.join(', ')})`);
        results.verified = false;
      }
    } else if (fileExists(delPath)) {
      results.deliverables.found.push(delPath);
    } else {
      results.deliverables.missing.push(delPath);
      results.verified = false;
    }
  }

  for (const qaPath of qaLogs) {
    if (fileExists(qaPath)) {
      results.qaLogs.found.push(qaPath);
    } else {
      results.qaLogs.missing.push(qaPath);
      if (requireQa) {
        results.verified = false;
      }
    }
  }

  if (results.verified) {
    results.message = `VERIFIED: All ${deliverables.length} deliverable(s) found.`;
    if (results.batchedDeliverables.length > 0) {
      const totalBatches = results.batchedDeliverables.reduce(
        (sum, bd) => sum + bd.batches.found.length, 0
      );
      results.message += ` (${results.batchedDeliverables.length} batched, ${totalBatches} total batches)`;
    }
    if (results.qaLogs.found.length > 0) {
      results.message += ` ${results.qaLogs.found.length} QA log(s) found.`;
    }
    if (results.qaLogs.missing.length > 0 && !requireQa) {
      results.message += ` (${results.qaLogs.missing.length} QA log(s) missing but not required)`;
    }
  } else {
    const messages: string[] = [];
    if (results.deliverables.missing.length > 0) {
      messages.push(`MISSING DELIVERABLES:\n- ${results.deliverables.missing.join('\n- ')}`);
    }
    if (requireQa && results.qaLogs.missing.length > 0) {
      messages.push(`MISSING QA LOGS:\n- ${results.qaLogs.missing.join('\n- ')}`);
    }
    results.message = `VERIFICATION FAILED:\n${messages.join('\n\n')}`;
  }

  return results;
}

/**
 * Generate expected paths from spawn context.
 */
export function generateExpectedPaths(context: ExpectedPathContext): { deliverables: string[]; qaLogs: string[] } {
  const {
    agent,
    deliverableType,
    deliverableName,
    taskDate = new Date().toISOString().split('T')[0],
    taskName
  } = context;

  const paths = {
    deliverables: [] as string[],
    qaLogs: [] as string[]
  };

  if (agent && deliverableType && deliverableName) {
    paths.deliverables.push(
      `${workspaceSpecRelative()}/${agent}/deliverables/${deliverableType}/${deliverableName}.md`
    );
  }

  if (agent && taskName) {
    paths.qaLogs.push(
      `${workspaceSpecRelative()}/${agent}/qa/${taskDate}-${taskName}.md`
    );
  }

  return paths;
}

// CLI entry point
if (require.main === module) {
  const args = process.argv.slice(2);

  if (args.length === 0) {
    console.log('Usage:');
    console.log('  bun verify-deliverables.ts <path1> [path2] [path3] ...');
    console.log('');
    console.log('Example:');
    console.log('  bun verify-deliverables.ts .spec/writer/deliverables/homepage/homepage.md');
    process.exit(0);
  }

  const result = verifyDeliverables({ deliverables: args });
  console.log(result.message);
  process.exit(result.verified ? 0 : 1);
}
