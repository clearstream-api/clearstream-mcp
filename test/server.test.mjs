import assert from 'node:assert/strict';
import test from 'node:test';
import { CLEARSTREAM_TOOLS } from '../src/catalog.mjs';
import { getActiveTools, handleMcpMessage, MAX_DUPLICATED_STRUCTURED_BYTES, SERVER_INFO } from '../src/server.mjs';

test('catalog exposes all 20 unique @clearstream tools with safe defaults and 6-in-1 ATS fields', () => {
  assert.equal(CLEARSTREAM_TOOLS.length, 20);
  const names = new Set(CLEARSTREAM_TOOLS.map((t) => t.toolName));
  const slugs = new Set(CLEARSTREAM_TOOLS.map((t) => t.actorSlug));
  assert.equal(names.size, 20);
  assert.equal(slugs.size, 20);
  assert.equal(getActiveTools('youtube_transcript_rag,clearstream/reddit-posts-comments-search-api').length, 2);

  const emailTool = CLEARSTREAM_TOOLS.find((t) => t.toolName === 'email_verifier_smtp_mx');
  assert.equal(emailTool.inputSchema.properties.enableSmtpCheck.default, false);

  const atsTool = CLEARSTREAM_TOOLS.find((t) => t.toolName === 'ats_tech_jobs_boards');
  for (const key of ['workableSlugs', 'smartrecruitersSlugs', 'includeRemotive', 'maxJobsPerSource']) {
    assert.ok(key in atsTool.inputSchema.properties, `Missing ATS property "${key}"`);
  }
});

test('MCP initialize, tools/list, and tools/call work with mocked Apify fetch', async () => {
  const init = await handleMcpMessage({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-03-26' } });
  assert.equal(init.result.serverInfo.name, 'clearstream-mcp');
  assert.equal(init.result.serverInfo.version, SERVER_INFO.version);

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

test('tools/call omits structuredContent when payload exceeds 256 KB MAX_DUPLICATED_STRUCTURED_BYTES', async () => {
  assert.equal(MAX_DUPLICATED_STRUCTURED_BYTES, 256 * 1024);
  const largeBlob = 'x'.repeat(MAX_DUPLICATED_STRUCTURED_BYTES + 1024);

  const call = await handleMcpMessage(
    {
      jsonrpc: '2.0',
      id: 4,
      method: 'tools/call',
      params: { name: 'sitemap_llm_markdown_crawler', arguments: { startUrls: ['https://example.com'] } },
    },
    {
      token: 'apify_test_token',
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        text: async () => JSON.stringify([{ url: 'https://example.com', markdown: largeBlob }]),
      }),
    },
  );

  assert.equal(call.result.isError, false);
  assert.ok(Buffer.byteLength(call.result.content[0].text, 'utf8') > MAX_DUPLICATED_STRUCTURED_BYTES);
  assert.equal('structuredContent' in call.result, false);
});

test('tools/call without APIFY_TOKEN returns graceful isError response', async () => {
  const call = await handleMcpMessage(
    { jsonrpc: '2.0', id: 5, method: 'tools/call', params: { name: 'youtube_transcript_rag', arguments: { urls: ['dQw4w9WgXcQ'] } } },
    { token: '' },
  );
  assert.equal(call.result.isError, true);
  assert.ok(call.result.content[0].text.includes('APIFY_TOKEN'));
});
