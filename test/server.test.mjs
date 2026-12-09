import assert from 'node:assert/strict';
import test from 'node:test';
import { CLEARSTREAM_TOOLS } from '../src/catalog.mjs';
import { getActiveTools, handleMcpMessage } from '../src/server.mjs';

test('catalog exposes all 20 unique @clearstream tools', () => {
  assert.equal(CLEARSTREAM_TOOLS.length, 20);
  const names = new Set(CLEARSTREAM_TOOLS.map((t) => t.toolName));
  const slugs = new Set(CLEARSTREAM_TOOLS.map((t) => t.actorSlug));
  assert.equal(names.size, 20);
  assert.equal(slugs.size, 20);
  assert.equal(getActiveTools('youtube_transcript_rag,clearstream/reddit-posts-comments-search-api').length, 2);
});

test('MCP initialize, tools/list, and tools/call work with mocked Apify fetch', async () => {
  const init = await handleMcpMessage({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-03-26' } });
  assert.equal(init.result.serverInfo.name, 'clearstream-mcp');

  const list = await handleMcpMessage({ jsonrpc: '2.0', id: 2, method: 'tools/list' });
  assert.equal(list.result.tools.length, 20);

  let calledUrl = '';
  const call = await handleMcpMessage(
    {
      jsonrpc: '2.0',
      id: 3,
      method: 'tools/call',
      params: { name: 'email_verifier_smtp_mx', arguments: { emails: ['test@openai.com'] } },
    },
    {
      token: 'apify_test_token',
      fetchImpl: async (url) => {
        calledUrl = url;
        return {
          ok: true,
          status: 200,
          text: async () => JSON.stringify([{ email: 'test@openai.com', verdict: 'deliverable' }]),
        };
      },
    },
  );
  assert.equal(call.result.isError, false);
  assert.equal(call.result.structuredContent.itemCount, 1);
  assert.ok(calledUrl.includes('clearstream~email-verifier-smtp-mx-api'));
});

test('tools/call without APIFY_TOKEN returns graceful isError response', async () => {
  const call = await handleMcpMessage(
    { jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'youtube_transcript_rag', arguments: { urls: ['dQw4w9WgXcQ'] } } },
    { token: '' },
  );
  assert.equal(call.result.isError, true);
  assert.ok(call.result.content[0].text.includes('APIFY_TOKEN'));
});
