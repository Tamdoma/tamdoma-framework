const key: string = process.env.OPENAI_API_KEY ?? '';
if (key === '') throw new Error('OPENAI_API_KEY absent from env');
const model: string = 'gpt-image-2.5-flare-2026-09-08';
const res: Response = await fetch(`https://api.openai.com/v1/models/${model}`, { headers: { Authorization: `Bearer ${key}` } });
const body: string = await res.text();
console.log(JSON.stringify({ status: res.status, request_id: res.headers.get('x-request-id'), body: body.slice(0, 400) }));
