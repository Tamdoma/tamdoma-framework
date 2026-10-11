import { expect, test } from 'bun:test';
import { runProofCommand } from './run-formspark-build-wiring-proof';

test('browser child receives the page while the proof server is running', async () => {
  const server = Bun.serve({ port: 0, fetch(): Response { return new Response('built page'); } });
  try {
    const result = await runProofCommand(['bun', '-e', 'console.log(await (await fetch(process.argv[1])).text())', server.url.toString()], 500);
    expect(result.code).toBe(0);
    expect(result.out.trim()).toBe('built page');
  } finally { server.stop(true); }
});
