import Ajv from 'ajv';
import { FormsparkApiError, type FormsparkClient } from '../../../../integrations/formspark/client';

interface CleanupForm { id: string; name: string; workspaceId: string }
const validateForm = new Ajv().compile<CleanupForm>({
  type: 'object', required: ['id', 'name', 'workspaceId'],
  properties: { id: { type: 'string', minLength: 1 }, name: { type: 'string', minLength: 1 }, workspaceId: { type: 'string', minLength: 1 } },
});
const retainedIds: Set<string> = new Set(['DflCxYxDi', 'uNRYbCWJe', 'lVCzx1nRQ', 'nqyUz0BsP']);

function parseForm(value: unknown): CleanupForm {
  if (!validateForm(value)) throw new Error('Invalid Formspark cleanup read-back: ' + JSON.stringify(validateForm.errors));
  return value;
}

export async function cleanupProofForm(client: FormsparkClient, formId: string, workspaceId: string): Promise<void> {
  const formPath: string = '/forms/' + encodeURIComponent(formId);
  if (retainedIds.has(formId)) throw new Error('Cleanup forbidden for retained form ' + formId);
  const form: CleanupForm = parseForm(await client.get(formPath));
  if (form.id !== formId || form.workspaceId !== workspaceId || !form.name.startsWith('akrogon-proof-')) {
    throw new Error('Cleanup target outside grant: ' + JSON.stringify(form));
  }
  await client.delete(formPath);
  try {
    await client.get(formPath);
    throw new Error('Cleanup form still readable: ' + formId);
  } catch (error) {
    if (!(error instanceof FormsparkApiError) || error.status !== 404) throw error;
  }
  const forms: CleanupForm[] = (await client.listAll('/forms?workspaceId=' + encodeURIComponent(workspaceId))).map(parseForm);
  const leftovers: string[] = forms.filter((candidate: CleanupForm) => candidate.id === formId
    || (candidate.name.startsWith('akrogon-proof-') && !retainedIds.has(candidate.id))).map((candidate: CleanupForm) => candidate.id);
  if (leftovers.length > 0) throw new Error('Cleanup workspace still lists proof forms: ' + leftovers.join(', '));
}
