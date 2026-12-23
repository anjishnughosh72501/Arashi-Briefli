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

  it('calls Gemini with x-goog-api-key header, retries once, and enforces polarity veto on AI output', async () => {
    vi.stubEnv('GEMINI_API_KEY', 'test-gemini-key');
    vi.stubEnv('ANTHROPIC_API_KEY', '');

    let attempts = 0;
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
      attempts += 1;
      expect((init?.headers as Record<string, string>)['x-goog-api-key']).toBe('test-gemini-key');
      if (attempts === 1) {
        return new Response('temporary error', { status: 503 });
      }
      return new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      items: [
                        {
                          category: 'deliverable',
                          status: 'confirmed',
                          title: 'Website',
                          quote: 'Build a website',
                          decisionKey: 'pages',
                          priority: 1,
                        },
                        {
                          category: 'feature',
                          status: 'confirmed',
                          title: 'Login',
                          quote: 'login',
                          decisionKey: 'features',
                          priority: 1,
                        },
                      ],
                    }),
                  },
                ],
              },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    const handler = await loadHandler();
    const mock = createMockRes();
    await handler(
      {
        method: 'POST',
        headers: { 'x-forwarded-for': '10.0.0.2' },
        body: { text: 'Build a website. No login.' },
      },
      mock.res
    );

    vi.unstubAllGlobals();
    vi.unstubAllEnvs();

    expect(attempts).toBe(2);
    expect(mock.getStatus()).toBe(200);
    expect(mock.getBody().fallback).toBe(false);
    const items = mock.getBody().items as Array<{ title: string; status: string }>;
    expect(items.find((i) => i.title === 'Website')?.status).toBe('confirmed');
    // Polarity veto prevents negated "No login." from being confirmed
    expect(items.find((i) => i.title === 'Login')?.status).toBe('excluded');
  });

  it('falls back to Anthropic when Gemini fails and ANTHROPIC_API_KEY is configured', async () => {
    vi.stubEnv('GEMINI_API_KEY', 'test-gemini-key');
    vi.stubEnv('ANTHROPIC_API_KEY', 'test-anthropic-key');

    const fetchMock = vi.fn(async (url: string) => {
      if (url.includes('generativelanguage.googleapis.com')) {
        return new Response('gemini down', { status: 500 });
      }
      return new Response(
        JSON.stringify({
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                items: [
                  {
                    category: 'deliverable',
                    status: 'confirmed',
                    title: 'Landing page',
                    quote: 'landing page',
                    priority: 1,
                  },
                ],
              }),
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    const handler = await loadHandler();
    const mock = createMockRes();
    await handler(
      {
        method: 'POST',
        headers: { 'x-forwarded-for': '10.0.0.3' },
        body: { text: 'Need a landing page by 15 March.' },
      },
      mock.res
    );

    vi.unstubAllGlobals();
    vi.unstubAllEnvs();

    expect(mock.getStatus()).toBe(200);
    expect(mock.getBody().fallback).toBe(false);
    const items = mock.getBody().items as Array<{ title: string; status: string }>;
    expect(items.find((i) => i.title === 'Landing page')?.status).toBe('confirmed');
  });

  it('enforces Vercel and configured origin allowlisting while rejecting untrusted origins', async () => {
    vi.stubEnv('VERCEL_URL', 'briefli-preview.vercel.app');
    vi.stubEnv('VERCEL_PROJECT_PRODUCTION_URL', 'briefli.vercel.app');
    vi.stubEnv('ALLOWED_ORIGINS', 'https://custom.briefli.dev');

    const handler = await loadHandler();

    const previewRes = createMockRes();
    await handler(
      { method: 'GET', headers: { origin: 'https://briefli-preview.vercel.app' } },
      previewRes.res
    );
    expect(previewRes.getStatus()).toBe(200);

    const customRes = createMockRes();
    await handler(
      { method: 'GET', headers: { origin: 'https://custom.briefli.dev' } },
      customRes.res
    );
    expect(customRes.getStatus()).toBe(200);

    const blockedRes = createMockRes();
    await handler(
      { method: 'GET', headers: { origin: 'https://untrusted.example.com' } },
      blockedRes.res
    );
    expect(blockedRes.getStatus()).toBe(403);

    vi.unstubAllEnvs();
  });
});
