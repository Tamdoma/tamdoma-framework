export function describeError(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  try {
    return JSON.stringify(error);
  } catch {
    return 'Unknown error';
  }
}

export async function describeHttpError(response: Response): Promise<string> {
  const fallback = `${response.status} ${response.statusText}`.trim();
  let payload: unknown = null;

  try {
    payload = await response.json();
  } catch {
    try {
      const text = await response.text();
      return text.trim() || fallback;
    } catch {
      return fallback;
    }
  }

  if (
    payload &&
    typeof payload === 'object' &&
    'error' in payload &&
    payload.error &&
    typeof payload.error === 'object'
  ) {
    const errorPayload = payload.error as Record<string, unknown>;
    const code = typeof errorPayload.code === 'string' ? errorPayload.code : null;
    const message = typeof errorPayload.message === 'string' ? errorPayload.message : null;
    if (code && message) return `${code}: ${message}`;
    if (message) return message;
  }

  if (payload && typeof payload === 'object' && typeof (payload as Record<string, unknown>).message === 'string') {
    return (payload as Record<string, unknown>).message as string;
  }

  return fallback;
}
