import { expect, test } from 'bun:test';
import { createClient } from '../../../integrations/formspark/client';
import { cleanupProofForm } from './lib/formspark-proof-cleanup';

for (const outcome of ['absent', 'still-readable', 'still-listed', 'wrong-name', 'retained'] as const) {
  test(`pending form cleanup: ${outcome}`, async () => {
    const calls: string[] = [];
    let deleted: boolean = false;
    const formId: string = outcome === 'retained' ? 'DflCxYxDi' : 'created-proof';
    const server = Bun.serve({ port: 0, fetch(request: Request): Response {
      expect(request.headers.get('authorization')).toBe('Bearer test-token');
      const url: URL = new URL(request.url);
      calls.push(request.method + ' ' + url.pathname);
      const form = { id: formId, name: outcome === 'wrong-name' ? 'Client contact' : 'akrogon-proof-20261010-9 - site - contact', workspaceId: 'ws-proof' };
      if (request.method === 'DELETE') { deleted = true; return new Response(null, { status: 204 }); }
      if (url.pathname === '/forms') {
        expect(url.searchParams.get('workspaceId')).toBe('ws-proof');
        return Response.json({ data: outcome === 'still-listed' ? [form] : [], hasMore: false });
      }
      return deleted && outcome !== 'still-readable'
        ? Response.json({ code: 'not_found' }, { status: 404 }) : Response.json(form);
    } });
    const client = createClient({ integration: 'formspark', profile: 'prod', args: {}, artifactDir: '.',
      apiKey: 'test-token', envValues: {}, settings: { base_url: server.url.toString() },
      missingCredentialEnv: null, config: { integration: 'formspark', status: 'active' } });
    try {
      if (outcome === 'absent') {
        await cleanupProofForm(client, formId, 'ws-proof');
        expect(calls).toEqual(['GET /forms/created-proof', 'DELETE /forms/created-proof', 'GET /forms/created-proof', 'GET /forms']);
      } else {
        await expect(cleanupProofForm(client, formId, 'ws-proof')).rejects.toThrow();
        expect(deleted).toBe(outcome === 'still-readable' || outcome === 'still-listed');
      }
    } finally { server.stop(true); }
  });
}
