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

test('tools/call without APIFY_TOKEN returns helpful upgrade response on cloud-only tool', async () => {
  const call = await handleMcpMessage(
    { jsonrpc: '2.0', id: 5, method: 'tools/call', params: { name: 'youtube_transcript_rag', arguments: { urls: ['dQw4w9WgXcQ'] } } },
    { token: '' },
  );
  assert.equal(call.result.isError, true);
  const body = JSON.parse(call.result.content[0].text);
  assert.ok(body.error.includes('APIFY_TOKEN'));
  assert.equal(body.tryFreeUrl, 'https://apify.com/clearstream/youtube-transcript-chapters-mcp');
  assert.ok(Array.isArray(body.freeNoKeyToolsAvailableNow) && body.freeNoKeyToolsAvailableNow.length === 5);
});

test('tools/call without APIFY_TOKEN executes free local preview on 5 zero-key tools', async () => {
  // 1. SEO/GEO Audit preview
  const seo = await handleMcpMessage(
    { jsonrpc: '2.0', id: 6, method: 'tools/call', params: { name: 'seo_technical_ai_audit', arguments: { urls: ['https://example.com'] } } },
    {
      token: '',
      fetchImpl: async (url) => {
        if (url.endsWith('/robots.txt')) return { ok: true, status: 200, url, text: async () => 'User-agent: *\nAllow: /\n' };
        if (url.endsWith('/llms.txt')) return { ok: true, status: 200, url, text: async () => '# Example\n> Full llms.txt documentation for AI agents.\n' };
        if (url.endsWith('/sitemap.xml')) return { ok: true, status: 200, url, text: async () => '<urlset></urlset>' };
        return {
          ok: true,
          status: 200,
          url,
          text: async () => '<html><head><title>Example</title><meta name="description" content="Desc"><link rel="canonical" href="https://example.com"><script type="application/ld+json">{}</script></head><body><h1>Hello</h1></body></html>',
        };
      },
    },
  );
  assert.equal(seo.result.isError, false);
  assert.equal(seo.result.structuredContent.mode, 'free_local_preview');
  assert.equal(seo.result.structuredContent.items[0].geoSeoScore, 100);
  assert.equal(seo.result.structuredContent.items[0].grade, 'A+');

  // 2. Email DNS preview
  const dnsRes = await handleMcpMessage(
    { jsonrpc: '2.0', id: 7, method: 'tools/call', params: { name: 'email_verifier_smtp_mx', arguments: { emails: ['ops@stripe.com'] } } },
    {
      token: '',
      dnsImpl: {
        resolveMx: async () => [{ priority: 10, exchange: 'aspmx.l.google.com.' }],
        resolveTxt: async (host) => host.startsWith('_dmarc.') ? [['v=DMARC1; p=reject; rua=mailto:d@stripe.com']] : [['v=spf1 include:_spf.google.com ~all']],
      },
    },
  );
  assert.equal(dnsRes.result.isError, false);
  assert.equal(dnsRes.result.structuredContent.mode, 'free_local_preview');
  assert.equal(dnsRes.result.structuredContent.items[0].verdict, 'domain_accepts_mail');
  assert.equal(dnsRes.result.structuredContent.items[0].dmarcPolicy, 'reject');

  // 3. ATS Jobs preview
  const atsRes = await handleMcpMessage(
    { jsonrpc: '2.0', id: 8, method: 'tools/call', params: { name: 'ats_tech_jobs_boards', arguments: { ashbyBoards: ['linear'], searchKeywords: ['engineer'] } } },
    {
      token: '',
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        json: async () => ({ jobs: [{ title: 'Staff Engineer', location: 'Remote', isRemote: true, jobUrl: 'https://jobs.ashbyhq.com/linear/1' }] }),
      }),
    },
  );
  assert.equal(atsRes.result.isError, false);
  assert.equal(atsRes.result.structuredContent.items[0].matchingRoles, 1);

  // 4. SEC EDGAR preview
  const secRes = await handleMcpMessage(
    { jsonrpc: '2.0', id: 9, method: 'tools/call', params: { name: 'sec_edgar_filings_rag', arguments: { tickersOrCiks: ['0001045810'], formTypes: ['4'] } } },
    {
      token: '',
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        json: async () => ({
          name: 'NVIDIA CORP',
          tickers: ['NVDA'],
          filings: { recent: { form: ['4'], filingDate: ['2026-12-11'], reportDate: ['2026-12-10'], accessionNumber: ['0001045810-26-000001'], primaryDocument: ['f4.xml'] } },
        }),
      }),
    },
  );
  assert.equal(secRes.result.isError, false);
  assert.equal(secRes.result.structuredContent.items[0].recentFilings[0].form, '4');

  // 5. Shopify preview
  const shopRes = await handleMcpMessage(
    { jsonrpc: '2.0', id: 10, method: 'tools/call', params: { name: 'shopify_store_products_intel', arguments: { storeUrls: ['https://shop.example.com'] } } },
    {
      token: '',
      fetchImpl: async (url) => {
        if (url.includes('/products.json')) {
          return { ok: true, status: 200, url, text: async () => JSON.stringify({ products: [{ title: 'Runner', handle: 'runner', vendor: 'Brand', product_type: 'Shoes', variants: [{ price: '98.00', available: true }] }] }) };
        }
        return { ok: true, status: 200, url, text: async () => '<script>Shopify.theme = {"name":"Dawn"};</script><script src="https://static.klaviyo.com/onsite/js/klaviyo.js"></script>' };
      },
    },
  );
  assert.equal(shopRes.result.isError, false);
  assert.equal(shopRes.result.structuredContent.items[0].themeName, 'Dawn');
  assert.ok(shopRes.result.structuredContent.items[0].detectedApps.includes('Klaviyo'));
});
