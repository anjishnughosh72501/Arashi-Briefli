import handler from '../../api/analyse.ts';

interface NetlifyEvent {
  httpMethod?: string;
  headers?: Record<string, string | undefined>;
  body?: string | null;
}

export async function main(event: NetlifyEvent) {
  let statusCode = 200;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  let payload: unknown = {};

  const res = {
    status(code: number) {
      statusCode = code;
      return res;
    },
    setHeader(name: string, value: string) {
      headers[name] = value;
    },
    json(data: unknown) {
      payload = data;
    },
    end() {
      payload = '';
    },
  };

  let parsedBody: { text?: unknown } | undefined;
  if (event.body) {
    try {
      parsedBody = JSON.parse(event.body) as { text?: unknown };
    } catch {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Malformed JSON body.' }),
      };
    }
  }

  await handler(
    {
      method: event.httpMethod ?? 'GET',
      headers: event.headers,
      body: parsedBody,
    },
    res
  );

  return {
    statusCode,
    headers,
    body: statusCode === 204 ? '' : JSON.stringify(payload),
  };
}

export { main as handler };
