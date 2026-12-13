import { CLEARSTREAM_TOOLS } from './catalog.mjs';
import { FREE_PREVIEW_TOOL_NAMES, runFreeLocalPreview } from './freePreview.mjs';

export const SERVER_INFO = {
  name: 'clearstream-mcp',
  version: '1.4.0',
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
            'Clearstream MCP Server provides 20 fast, pure-HTTP Apify data extraction APIs ($0.09–$4.50/1k, $0 on failed/empty items). 5 tools work immediately with ZERO APIFY_TOKEN in free local preview mode (seo_technical_ai_audit, shopify_store_products_intel, sec_edgar_filings_rag, email_verifier_smtp_mx, ats_tech_jobs_boards); set APIFY_TOKEN ($5/mo free credit) to unlock bulk cloud runs and all 20 scrapers.',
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
        const token = options.token ?? process.env.APIFY_TOKEN;
        const hasToken = Boolean(token && token.trim());
        let items;
        let executionMode = 'apify_cloud';

        if (!hasToken) {
          const preview = await runFreeLocalPreview(tool.toolName, msg.params?.arguments ?? {}, options);
          if (preview) {
            items = preview.items;
            executionMode = 'free_local_preview';
          } else {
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
                      error: `Missing APIFY_TOKEN for cloud actor ${tool.actorSlug} (${tool.priceLabel}). Get a free token ($5/mo credit, no card required) at https://console.apify.com/settings/integrations or try free on the web at https://apify.com/${tool.actorSlug}`,
                      tryFreeUrl: `https://apify.com/${tool.actorSlug}`,
                      getFreeTokenUrl: 'https://console.apify.com/settings/integrations',
                      freeNoKeyToolsAvailableNow: FREE_PREVIEW_TOOL_NAMES,
                    }),
                  },
                ],
                isError: true,
              },
            };
          }
        } else {
          items = await callApifyActor(tool.actorSlug, msg.params?.arguments ?? {}, options);
        }

        const payload = {
          ok: true,
          mode: executionMode,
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
