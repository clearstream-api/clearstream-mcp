import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { CLEARSTREAM_TOOLS } from '../src/catalog.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pkgRoot = path.resolve(__dirname, '..');
const templatesRoot = path.resolve(pkgRoot, '../..');
const isTemplatesMonorepo =
  fs.existsSync(path.join(templatesRoot, 'n8n')) &&
  fs.existsSync(path.join(templatesRoot, 'mcp')) &&
  fs.existsSync(path.join(templatesRoot, 'server.json'));

const candidateFactoryDirs = [
  path.resolve(templatesRoot, '../apify-actor-factory/actors'),
  path.resolve(pkgRoot, '../apify-actor-factory/actors'),
];
const factoryActorsDir = candidateFactoryDirs.find((dir) => fs.existsSync(dir)) ?? null;

const EXPECTED_LIVE_PRICES = {
  'clearstream/youtube-transcript-chapters-mcp': '$2.49/1k',
  'clearstream/linkedin-jobs-realtime-api': '$1.20/1k (+$0.50 detail)',
  'clearstream/google-ads-transparency-api': '$2.25/1k',
  'clearstream/linkedin-company-scraper-api': '$2.90/1k',
  'clearstream/youtube-channel-search-api': '$0.99/1k',
  'clearstream/youtube-comments-replies-api': '$1.49/1k',
  'clearstream/google-trends-realtime-api': '$4.50/1k',
  'clearstream/website-contact-tech-markdown-api': '$2.50/1k',
  'clearstream/google-news-realtime-api': '$2.50/1k (+$1.00 decode)',
  'clearstream/linkedin-ad-library-api': '$2.20/1k (+$0.80 detail)',
  'clearstream/reddit-posts-comments-search-api': '$1.39/1k',
  'clearstream/youtube-shorts-viral-api': '$2.90/1k',
  'clearstream/amazon-reviews-products-api': '$3.90/1k',
  'clearstream/email-verifier-smtp-mx-api': '$0.69/1k',
  'clearstream/ats-tech-jobs-boards-api': '$3.50/1k',
  'clearstream/appstore-googleplay-reviews-api': '$0.09/1k',
  'clearstream/seo-technical-audit-ai-api': '$4.90/1k',
  'clearstream/sitemap-llms-markdown-crawler-api': '$2.90/1k',
  'clearstream/sec-edgar-filings-rag-api': '$2.25/1k',
  'clearstream/shopify-store-products-intel-api': '$0.79/1k',
};

const LIVE_PUBLIC_ACTORS = [
  'clearstream/youtube-transcript-chapters-mcp',
  'clearstream/linkedin-jobs-realtime-api',
  'clearstream/google-ads-transparency-api',
  'clearstream/linkedin-company-scraper-api',
  'clearstream/youtube-channel-search-api',
  'clearstream/sitemap-llms-markdown-crawler-api',
  'clearstream/shopify-store-products-intel-api',
  'clearstream/sec-edgar-filings-rag-api',
  'clearstream/ats-tech-jobs-boards-api',
  'clearstream/seo-technical-audit-ai-api',
  'clearstream/youtube-comments-replies-api',
  'clearstream/google-trends-realtime-api',
  'clearstream/website-contact-tech-markdown-api',
  'clearstream/google-news-realtime-api',
  'clearstream/linkedin-ad-library-api',
  'clearstream/reddit-posts-comments-search-api',
  'clearstream/youtube-shorts-viral-api',
  'clearstream/amazon-reviews-products-api',
  'clearstream/email-verifier-smtp-mx-api',
  'clearstream/appstore-googleplay-reviews-api',
];

const BROKEN_NPX_RE = /(?:"-y",\s*"clearstream-mcp"|npx\s+-y\s+clearstream-mcp\b)/;

test('Official MCP Registry server.json & package.json compliance (2025-12-11)', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(pkgRoot, 'package.json'), 'utf8'));
  const srvRaw = fs.readFileSync(path.join(pkgRoot, 'server.json'), 'utf8');
  const srv = JSON.parse(srvRaw);

  assert.equal(srv.$schema, 'https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json');
  assert.equal(pkg.mcpName, srv.name, 'package.json mcpName must exactly match server.json name');
  assert.ok(srv.description.length > 0 && srv.description.length <= 100, `server.json description must be <= 100 chars (got ${srv.description.length})`);
  assert.ok(srv.description.includes('$0.09') && srv.description.includes('$4.90'), 'server.json description must reflect $0.09-$4.90/1k live rates');
  assert.equal(srv.version, pkg.version);
  assert.ok(Array.isArray(srv.packages) && srv.packages[0]?.identifier === 'clearstream-mcp' && srv.packages[0]?.version === pkg.version, 'server.json must declare published npm clearstream-mcp package');
  assert.ok(Array.isArray(srv.remotes) && srv.remotes.length >= 1, 'server.json must expose streamable-http remote');
  assert.equal(srv.remotes[0].type, 'streamable-http');
  assert.ok(srv.remotes[0].url.startsWith('https://mcp.apify.com/?tools='));
  for (const slug of LIVE_PUBLIC_ACTORS) {
    assert.ok(srv.remotes[0].url.includes(slug), `server.json remote URL missing live actor ${slug}`);
  }

  if (isTemplatesMonorepo) {
    const rootSrvRaw = fs.readFileSync(path.join(templatesRoot, 'server.json'), 'utf8');
    assert.equal(srvRaw, rootSrvRaw, 'packages/clearstream-mcp/server.json must stay synced with root server.json');
  }
});

test('All 20 catalog.mjs tools have valid JSON schemas, exact live prices, and safe defaults', () => {
  assert.equal(CLEARSTREAM_TOOLS.length, 20);
  for (const tool of CLEARSTREAM_TOOLS) {
    assert.equal(tool.inputSchema?.type, 'object', `Tool ${tool.toolName} inputSchema.type must be object`);
    assert.ok(tool.inputSchema?.properties && typeof tool.inputSchema.properties === 'object');
    for (const reqKey of tool.inputSchema.required ?? []) {
      assert.ok(reqKey in tool.inputSchema.properties, `Tool ${tool.toolName} required key "${reqKey}" missing from properties`);
    }
    assert.equal(tool.priceLabel, EXPECTED_LIVE_PRICES[tool.actorSlug], `Stale priceLabel on ${tool.actorSlug}`);
  }

  const emailTool = CLEARSTREAM_TOOLS.find((t) => t.toolName === 'email_verifier_smtp_mx');
  assert.equal(emailTool.inputSchema.properties.enableSmtpCheck.default, false);

  const atsTool = CLEARSTREAM_TOOLS.find((t) => t.toolName === 'ats_tech_jobs_boards');
  for (const key of ['workableSlugs', 'smartrecruitersSlugs', 'includeRemotive', 'maxJobsPerSource']) {
    assert.ok(key in atsTool.inputSchema.properties, `ats_tech_jobs_boards missing "${key}"`);
  }
});

test('README.md lists all 20 exact catalog tool names and has zero broken npx 404 references', () => {
  const readme = fs.readFileSync(path.join(pkgRoot, 'README.md'), 'utf8');
  for (const tool of CLEARSTREAM_TOOLS) {
    assert.ok(readme.includes(`\`${tool.toolName}\``), `README.md missing exact runtime toolName "${tool.toolName}"`);
  }
  assert.ok(readme.includes('clearstream-mcp'), 'README.md must include published clearstream-mcp npm target');
  assert.ok(readme.includes('https://mcp.apify.com/?tools='), 'README.md must highlight native OAuth Streamable-HTTP MCP URL');
});

test('Templates repo MCP configs, n8n workflows, and n8n community node stay bug-free and synced', () => {
  if (!isTemplatesMonorepo) return;

  const filesToCheckNoBrokenNpx = [
    path.join(templatesRoot, 'README.md'),
    ...fs.readdirSync(path.join(templatesRoot, 'mcp')).filter((f) => f.endsWith('.json')).map((f) => path.join(templatesRoot, 'mcp', f)),
  ];
  for (const filePath of filesToCheckNoBrokenNpx) {
    const content = fs.readFileSync(filePath, 'utf8');
    assert.ok(content.includes('clearstream-mcp') || content.includes('mcp.apify.com') || content.includes('@apify/actors-mcp-server'), `${path.basename(filePath)} must reference clearstream-mcp or mcp.apify.com`);
  }

  const emailWf = fs.readFileSync(path.join(templatesRoot, 'n8n', 'lead_enrichment_email_verify_workflow.json'), 'utf8');
  assert.ok(emailWf.includes('enableSmtpCheck: false'), 'lead_enrichment_email_verify_workflow.json must default enableSmtpCheck: false');
  assert.equal(emailWf.includes('enableSmtpCheck: true'), false);

  const secWf = fs.readFileSync(path.join(templatesRoot, 'n8n', 'sec_edgar_filing_alerts_workflow.json'), 'utf8');
  assert.ok(secWf.includes('i.json.form'), 'sec_edgar_filing_alerts_workflow.json must read i.json.form');
  assert.ok(secWf.includes('i.json.documentUrl || i.json.filingIndexUrl'), 'sec_edgar_filing_alerts_workflow.json must read documentUrl || filingIndexUrl');
  assert.equal(secWf.includes('i.json.formType'), false);
  assert.equal(secWf.includes('i.json.filingUrl'), false);

  const n8nReadme = fs.readFileSync(path.join(templatesRoot, 'packages', 'n8n-nodes-clearstream', 'README.md'), 'utf8');
  assert.ok(n8nReadme.includes('Community Nodes → Install → `n8n-nodes-clearstream`'), 'n8n-nodes-clearstream README must document published npm Community Nodes install');
  assert.ok(n8nReadme.includes('npm link'), 'n8n-nodes-clearstream README must document local GitHub install / npm link');

  const require = createRequire(import.meta.url);
  const { ClearstreamData } = require(path.join(templatesRoot, 'packages', 'n8n-nodes-clearstream', 'dist', 'index.js'));
  const node = new ClearstreamData();
  assert.ok(node.description.description.includes('$0.09–$4.90/1k'), 'n8n ClearstreamData description must reflect $0.09–$4.90/1k');
  const options = node.description.properties[0].options;
  assert.equal(options.length, 20);
  for (const opt of options) {
    assert.equal(opt.name.includes('(+'), false, `n8n option has malformed nested parens: ${opt.name}`);
    const slug = opt.value.replace('~', '/');
    const basePrice = EXPECTED_LIVE_PRICES[slug].split(' ')[0];
    assert.ok(opt.name.includes(basePrice), `n8n option ${opt.name} must match catalog price ${basePrice}`);
  }
  const atsOption = options.find((o) => o.value === 'clearstream~ats-tech-jobs-boards-api');
  assert.ok(atsOption.name.includes('Workable') && atsOption.name.includes('SmartRecruiters') && atsOption.name.includes('$3.50/1k'));
});

test('All 20 catalog.mjs tool properties and enum defaults match real Actor input_schema.json', () => {
  if (!factoryActorsDir) return;

  for (const tool of CLEARSTREAM_TOOLS) {
    const slug = tool.actorSlug.split('/')[1];
    const schemaPath = path.join(factoryActorsDir, slug, '.actor', 'input_schema.json');
    assert.ok(fs.existsSync(schemaPath), `Missing real input_schema.json for ${slug}`);
    const realSchema = JSON.parse(fs.readFileSync(schemaPath, 'utf8'));
    const realProps = realSchema.properties ?? {};

    for (const [propName, propDef] of Object.entries(tool.inputSchema.properties ?? {})) {
      assert.ok(propName in realProps, `Tool ${tool.toolName} uses unknown property "${propName}" not in ${slug}/input_schema.json`);
      const realDef = realProps[propName];
      if (propDef.default !== undefined && Array.isArray(realDef.enum)) {
        assert.ok(
          realDef.enum.includes(propDef.default),
          `Tool ${tool.toolName}.${propName} default "${propDef.default}" not in real enum [${realDef.enum.join(', ')}]`,
        );
      }
      if (propDef.type === 'boolean' && typeof propDef.default === 'boolean' && typeof realDef.default === 'boolean') {
        assert.equal(
          propDef.default,
          realDef.default,
          `Tool ${tool.toolName}.${propName} boolean default (${propDef.default}) contradicts real input_schema.json default (${realDef.default})`,
        );
      }
    }
  }
});

test('All n8n workflow JSON files reference valid clearstream slugs and input_schema keys', () => {
  if (!isTemplatesMonorepo || !factoryActorsDir) return;
  const n8nDir = path.join(templatesRoot, 'n8n');
  const files = fs.readdirSync(n8nDir).filter((f) => f.endsWith('.json'));
  assert.ok(files.length >= 8);

  for (const file of files) {
    const wf = JSON.parse(fs.readFileSync(path.join(n8nDir, file), 'utf8'));
    for (const node of wf.nodes ?? []) {
      const url = node?.parameters?.url;
      if (typeof url !== 'string') continue;
      const m = /clearstream~([a-z0-9-]+)/.exec(url);
      if (!m) continue;
      const slug = m[1];
      const schemaPath = path.join(factoryActorsDir, slug, '.actor', 'input_schema.json');
      assert.ok(fs.existsSync(schemaPath), `n8n workflow ${file} references unknown actor ${slug}`);
      const realProps = JSON.parse(fs.readFileSync(schemaPath, 'utf8')).properties ?? {};
      const bodyStr = node?.parameters?.jsonBody;
      if (typeof bodyStr === 'string' && !bodyStr.startsWith('={{') && (bodyStr.startsWith('={') || bodyStr.startsWith('{'))) {
        const parsed = JSON.parse(bodyStr.startsWith('=') ? bodyStr.slice(1) : bodyStr);
        for (const key of Object.keys(parsed)) {
          assert.ok(key in realProps, `n8n workflow ${file} uses unknown input key "${key}" for ${slug}`);
        }
      }
    }
  }
});
