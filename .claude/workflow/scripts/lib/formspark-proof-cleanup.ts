import type { FormsparkClient } from '../../../../integrations/formspark/client';

export async function cleanupProofForm(client: FormsparkClient, formId: string, workspaceId: string): Promise<void> {
  const out = Bun.spawnSync(['bun', 'run', 'integrations/scripts/integration.ts', 'formspark',
    'form', 'delete', formId], { stdout: 'pipe', stderr: 'pipe' });
  if (out.exitCode !== 0) throw new Error(out.stderr.toString());
}
