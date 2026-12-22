import { describe, expect, it, vi } from 'vitest';

type AnalyseHandler = (
  req: {
    method?: string;
    headers?: Record<string, string | string[] | undefined>;
    body?: { text?: unknown };
  },
  res: {
    status: (code: number) => unknown;
    setHeader?: (name: string, value: string) => void;
    json: (payload: unknown) => void;
    end?: () => void;
  }
) => Promise<void>;

async function loadHandler(): Promise<AnalyseHandler> {
  const modPath = '../../api/analyse.ts';
  const mod = (await import(/* @vite-ignore */ modPath)) as {
    default: AnalyseHandler;
  };
  return mod.default;
}

function createMockRes() {
  const headers: Record<string, string> = {};
  let statusCode = 200;
  let body: unknown = null;
  const res = {
    status(code: number) {
      statusCode = code;
      return res;
    },
    setHeader(name: string, value: string) {
      headers[name] = value;
    },
    json(payload: unknown) {
      body = payload;
    },
    end() {
      body = '';
    },
  };
  return {
    res,
    getStatus: () => statusCode,
    getHeaders: () => headers,
    getBody: () => body as Record<string, unknown>,
  };
}

describe('api/analyse handler', () => {
  it('returns health/capability metadata on GET', async () => {
    const handler = await loadHandler();
    const mock = createMockRes();
    await handler({ method: 'GET' }, mock.res);
    expect(mock.getStatus()).toBe(200);
    expect(mock.getBody().ok).toBe(true);
    expect(mock.getHeaders()['Cache-Control']).toBe('no-store');
    expect(mock.getHeaders()['X-Content-Type-Options']).toBe('nosniff');
  });

  it('rejects empty or invalid POST bodies with 400', async () => {
    const handler = await loadHandler();
    const mock = createMockRes();
    await handler({ method: 'POST', body: { text: '   ' } }, mock.res);
    expect(mock.getStatus()).toBe(400);
  });

  it('handles stringified JSON body and returns local fallback when unconfigured', async () => {
    vi.stubEnv('GEMINI_API_KEY', '');
    vi.stubEnv('ANTHROPIC_API_KEY', '');

    const handler = await loadHandler();
    const mock = createMockRes();
    await handler(
      {
        method: 'POST',
        body: JSON.stringify({ text: 'Build a 5-page website by 15 March.' }) as unknown as {
          text?: unknown;
        },
      },
      mock.res
    );

    vi.unstubAllEnvs();

    expect(mock.getStatus()).toBe(200);
    expect(mock.getBody().fallback).toBe(true);
    expect(Array.isArray(mock.getBody().items)).toBe(true);
  });
});
