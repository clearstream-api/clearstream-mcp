import { CLEARSTREAM_TOOLS } from './catalog.mjs';

export const SERVER_INFO = {
  name: 'clearstream-mcp',
  version: '1.0.2',
};

export const MAX_DUPLICATED_STRUCTURED_BYTES = 256 * 1024; // Avoid 3x RAM duplication on large MCP responses

export function getActiveTools(filterCsv = process.env.CLEARSTREAM_ACTORS) {
  if (!filterCsv || !filterCsv.trim()) return CLEARSTREAM_TOOLS;
  const allow = new Set(
    filterCsv
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
  );
  return CLEARSTREAM_TOOLS.filter(
    (t) =>
      allow.has(t.toolName.toLowerCase()) ||
      allow.has(t.actorSlug.toLowerCase()) ||
      allow.has(t.actorSlug.split('/')[1].toLowerCase()),
  );
}

export async function callApifyActor(actorSlug, input, options = {}) {
  const token = options.token ?? process.env.APIFY_TOKEN;
  if (!token || !token.trim()) {
    throw new Error(
      'Missing APIFY_TOKEN environment variable. Get a free token ($5/mo usage) at https://console.apify.com/settings/integrations',
    );
  }
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const apifySlug = actorSlug.replace('/', '~');
  const timeoutSecs = Number(options.timeoutSecs ?? 120);
  const url = `https://api.apify.com/v2/acts/${encodeURIComponent(apifySlug)}/run-sync-get-dataset-items?timeout=${timeoutSecs}&clean=true`;

  const res = await fetchImpl(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token.trim()}`,
      'User-Agent': `clearstream-mcp/${SERVER_INFO.version}`,
    },
    body: JSON.stringify(input ?? {}),
    signal: AbortSignal.timeout((timeoutSecs + 15) * 1000),
  });

  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Apify API error (${res.status}) for ${actorSlug}: ${text.slice(0, 400)}`);
  }
  try {
    return JSON.parse(text);
  } catch {
    return { raw: text };
  }
}

export async function handleMcpMessage(msg, options = {}) {
  if (!msg || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') {
    return {
      jsonrpc: '2.0',
      id: msg?.id ?? null,
      error: { code: -32600, message: 'Invalid JSON-RPC 2.0 request.' },
    };
  }
  if (msg.method.startsWith('notifications/') || msg.id === undefined) {
    return null;
  }

  const tools = getActiveTools(options.filterCsv);

  switch (msg.method) {
    case 'initialize':
      return {
        jsonrpc: '2.0',
        id: msg.id,
        result: {
          protocolVersion: msg.params?.protocolVersion || '2025-03-26',
          capabilities: { tools: { listChanged: false } },
          serverInfo: SERVER_INFO,
          instructions:
            'Clearstream MCP Server provides 20 fast, pure-HTTP Apify data extraction APIs ($0.09–$4.90/1k). Call any tool with structured arguments; failed/empty items are never billed.',
        },
      };

    case 'ping':
      return { jsonrpc: '2.0', id: msg.id, result: {} };

    case 'tools/list':
      return {
        jsonrpc: '2.0',
        id: msg.id,
        result: {
          tools: tools.map((t) => ({
            name: t.toolName,
            title: `${t.title} (${t.priceLabel})`,
            description: `${t.description} [Apify Actor: ${t.actorSlug}, ${t.priceLabel}, ${t.availability}]`,
            inputSchema: t.inputSchema,
            annotations: {
              readOnlyHint: true,
              destructiveHint: false,
              idempotentHint: true,
              openWorldHint: true,
            },
          })),
        },
      };

    case 'tools/call': {
      const name = msg.params?.name;
      const tool = tools.find((t) => t.toolName === name);
      if (!tool) {
        return {
          jsonrpc: '2.0',
          id: msg.id,
          error: { code: -32602, message: `Unknown tool "${String(name)}".` },
        };
      }
      try {
        const items = await callApifyActor(tool.actorSlug, msg.params?.arguments ?? {}, options);
        const payload = {
          ok: true,
          actor: tool.actorSlug,
          itemCount: Array.isArray(items) ? items.length : 1,
          items: Array.isArray(items) ? items : [items],
        };
        const serializedText = JSON.stringify(payload);
        const includeStructured = Buffer.byteLength(serializedText, 'utf8') <= MAX_DUPLICATED_STRUCTURED_BYTES;
        return {
          jsonrpc: '2.0',
          id: msg.id,
          result: {
            content: [{ type: 'text', text: serializedText }],
            ...(includeStructured ? { structuredContent: payload } : {}),
            isError: false,
          },
        };
      } catch (err) {
        return {
          jsonrpc: '2.0',
          id: msg.id,
          result: {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  ok: false,
                  actor: tool.actorSlug,
                  error: err instanceof Error ? err.message : String(err),
                }),
              },
            ],
            isError: true,
          },
        };
      }
    }

    default:
      return {
        jsonrpc: '2.0',
        id: msg.id,
        error: { code: -32601, message: `Method not found: "${msg.method}"` },
      };
  }
}
