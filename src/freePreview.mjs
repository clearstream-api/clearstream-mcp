import dns from 'node:dns/promises';

const USER_AGENT = 'clearstream-mcp/1.4.0 (+https://github.com/clearstream-api/clearstream-mcp)';
const SEC_USER_AGENT =
  process.env.SEC_USER_AGENT || 'ClearStreamMCP/1.4.0 (contact@clearstream.api)';

const AI_BOTS = [
  'GPTBot',
  'OAI-SearchBot',
  'ClaudeBot',
  'PerplexityBot',
  'Google-Extended',
  'CCBot',
];

const SHOPIFY_APPS = [
  ['Klaviyo', /klaviyo/i],
  ['Triple Whale', /triplewhale|triple-whale/i],
  ['Attentive', /attn\.tv|attentive/i],
  ['Recharge', /rechargeapps|rechargepayments/i],
  ['Yotpo', /yotpo/i],
  ['Judge.me', /judge\.me|judgeme/i],
  ['Gorgias', /gorgias/i],
  ['Okendo', /okendo/i],
  ['Postscript', /postscript/i],
  ['Meta Pixel', /connect\.facebook\.net|fbq\(/i],
  ['TikTok Pixel', /analytics\.tiktok\.com|ttq\./i],
  ['Google Analytics 4', /googletagmanager\.com\/gtag|G-[A-Z0-9]{6,}/i],
  ['Shopify Shop Pay', /shop\.app|shop-pay/i],
];

const MAIL_PROVIDERS = [
  ['Google Workspace', /google\.com$|googlemail\.com$/i],
  ['Microsoft 365', /protection\.outlook\.com$|mail\.eo\.outlook\.com$/i],
  ['Proofpoint', /pphosted\.com$|ppe-hosted\.com$/i],
  ['Mimecast', /mimecast\.com$/i],
  ['Proton Mail', /protonmail\.ch$|proton\.me$/i],
  ['Fastmail', /messagingengine\.com$/i],
  ['Zoho Mail', /zoho\.com$|zohomail\.com$/i],
  ['Amazon SES', /amazonses\.com$/i],
  ['Cloudflare Email Routing', /mx\.cloudflare\.net$/i],
];

const DISPOSABLE_DOMAINS = new Set([
  'mailinator.com',
  'guerrillamail.com',
  '10minutemail.com',
  'tempmail.com',
  'yopmail.com',
  'trashmail.com',
  'sharklasers.com',
  'throwawaymail.com',
]);

export const FREE_PREVIEW_TOOL_NAMES = [
  'seo_technical_ai_audit',
  'shopify_store_products_intel',
  'sec_edgar_filings_rag',
  'email_verifier_smtp_mx',
  'ats_tech_jobs_boards',
];

function normalizeUrl(raw) {
  const s = String(raw || '').trim();
  if (!s) throw new Error('A valid URL is required');
  return /^https?:\/\//i.test(s) ? s : `https://${s}`;
}

function upgradeNotice(actorSlug, details) {
  return {
    mode: 'free_local_preview_no_api_key',
    note: `Free 1-target local preview (no APIFY_TOKEN needed). ${details}`,
    actorUrl: `https://apify.com/${actorSlug}`,
    getFreeTokenUrl: 'https://console.apify.com/settings/integrations',
    freeMonthlyCredit: '$5/mo free Apify credit (no card required)',
  };
}

function isBotDisallowed(robotsTxt, bot) {
  const lines = String(robotsTxt || '').split(/\r?\n/);
  let applies = false;
  let wildcardDisallow = false;
  let specificRule = null;
  let sectionBot = null;

  for (const raw of lines) {
    const line = raw.replace(/#.*$/, '').trim();
    if (!line) {
      applies = false;
      sectionBot = null;
      continue;
    }
    const mUa = /^user-agent\s*:\s*(.+)$/i.exec(line);
    if (mUa) {
      const ua = mUa[1].trim().toLowerCase();
      if (ua === bot.toLowerCase()) {
        sectionBot = bot;
        applies = true;
      } else if (ua === '*') {
        if (sectionBot !== bot) sectionBot = '*';
        applies = true;
      } else if (!applies) {
        sectionBot = null;
      }
      continue;
    }
    if (!applies) continue;
    const mDis = /^disallow\s*:\s*(.*)$/i.exec(line);
    const mAll = /^allow\s*:\s*(.*)$/i.exec(line);
    if (mDis && mDis[1].trim() === '/') {
      if (sectionBot === bot) specificRule = 'blocked';
      else if (sectionBot === '*') wildcardDisallow = true;
    } else if (mAll && mAll[1].trim() === '/') {
      if (sectionBot === bot) specificRule = 'allowed';
    }
  }
  if (specificRule) return specificRule === 'blocked';
  return wildcardDisallow;
}

async function safeFetchText(fetchImpl, url, headers = {}, timeoutMs = 10000) {
  try {
    const res = await fetchImpl(url, {
      headers: { 'User-Agent': USER_AGENT, ...headers },
      redirect: 'follow',
      signal: AbortSignal.timeout(timeoutMs),
    });
    const text = await res.text();
    return { ok: res.ok, status: res.status, text, finalUrl: res.url || url };
  } catch (err) {
    return { ok: false, status: 0, text: '', error: err instanceof Error ? err.message : String(err) };
  }
}

export async function previewSeoGeoAudit(args = {}, { fetchImpl = globalThis.fetch } = {}) {
  const firstUrl = normalizeUrl(Array.isArray(args.urls) ? args.urls[0] : args.url);
  const parsed = new URL(firstUrl);
  const origin = parsed.origin;

  const [page, robots, llms, sitemap] = await Promise.all([
    safeFetchText(fetchImpl, firstUrl, { Accept: 'text/html,application/xhtml+xml,*/*;q=0.8' }),
    safeFetchText(fetchImpl, `${origin}/robots.txt`),
    safeFetchText(fetchImpl, `${origin}/llms.txt`),
    safeFetchText(fetchImpl, `${origin}/sitemap.xml`),
  ]);

  const html = page.text || '';
  const titleMatch = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  const descMatch = /<meta[^>]+name=["']?description["']?[^>]+content=["']([^"']+)["']/i.exec(html)
    || /<meta[^>]+content=["']([^"']+)["'][^>]+name=["']?description["']?/i.exec(html);
  const canonicalMatch = /<link[^>]+rel=["']?canonical["']?[^>]+href=["']([^"']+)["']/i.exec(html);
  const h1Match = /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html);
  const hasJsonLd = /application\/ld\+json/i.test(html);

  const aiBots = {};
  let allowedBots = 0;
  for (const bot of AI_BOTS) {
    const blocked = robots.ok ? isBotDisallowed(robots.text, bot) : false;
    aiBots[bot] = blocked ? 'blocked' : 'allowed';
    if (!blocked) allowedBots += 1;
  }

  let score = 0;
  if (page.ok) score += 20;
  if (titleMatch?.[1]?.trim()) score += 15;
  if (descMatch?.[1]?.trim()) score += 10;
  if (canonicalMatch?.[1]?.trim()) score += 10;
  if (h1Match?.[1]?.trim()) score += 10;
  if (hasJsonLd) score += 10;
  if (llms.ok && llms.text.trim().length > 20) score += 10;
  if (sitemap.ok && /<urlset|<sitemapindex/i.test(sitemap.text)) score += 5;
  score += Math.round((allowedBots / AI_BOTS.length) * 10);

  const grade = score >= 95 ? 'A+' : score >= 90 ? 'A' : score >= 80 ? 'B' : score >= 70 ? 'C' : score >= 60 ? 'D' : 'F';

  return {
    items: [
      {
        url: page.finalUrl || firstUrl,
        httpStatus: page.status,
        geoSeoScore: score,
        grade,
        title: titleMatch?.[1]?.replace(/\s+/g, ' ').trim() || null,
        metaDescription: descMatch?.[1]?.trim() || null,
        canonical: canonicalMatch?.[1]?.trim() || null,
        hasH1: Boolean(h1Match?.[1]?.trim()),
        hasJsonLd,
        hasLlmsTxt: Boolean(llms.ok && llms.text.trim().length > 20),
        hasSitemapXml: Boolean(sitemap.ok && /<urlset|<sitemapindex/i.test(sitemap.text)),
        aiCrawlers: aiBots,
        _upgrade: upgradeNotice(
          'clearstream/seo-technical-audit-ai-api',
          'Set APIFY_TOKEN to run full 67+ signal audits across up to 500 URLs at $3.90/1k (~1,280 free URLs/mo).',
        ),
      },
    ],
  };
}

export async function previewShopifyStore(args = {}, { fetchImpl = globalThis.fetch } = {}) {
  const firstUrl = normalizeUrl(Array.isArray(args.storeUrls) ? args.storeUrls[0] : args.storeUrl);
  const origin = new URL(firstUrl).origin;
  const maxProducts = Math.min(Math.max(Number(args.maxProductsPerStore || 5), 1), 10);

  const [home, prodRes] = await Promise.all([
    safeFetchText(fetchImpl, origin, { Accept: 'text/html,*/*;q=0.8' }),
    safeFetchText(fetchImpl, `${origin}/products.json?limit=${maxProducts}`, { Accept: 'application/json' }),
  ]);

  let products = [];
  if (prodRes.ok) {
    try {
      const parsed = JSON.parse(prodRes.text);
      products = (parsed.products || []).slice(0, maxProducts).map((p) => {
        const v0 = (p.variants || [])[0] || {};
        return {
          title: p.title,
          handle: p.handle,
          vendor: p.vendor,
          productType: p.product_type,
          price: v0.price || null,
          compareAtPrice: v0.compare_at_price || null,
          available: Boolean(v0.available),
          url: `${origin}/products/${p.handle}`,
        };
      });
    } catch {
      products = [];
    }
  }

  const detectedApps = SHOPIFY_APPS.filter(([, re]) => re.test(home.text || '')).map(([name]) => name);
  const themeMatch = /Shopify\.theme\s*=\s*\{[^}]*"name"\s*:\s*"([^"]+)"/i.exec(home.text || '');

  return {
    items: [
      {
        storeUrl: origin,
        httpStatus: home.status,
        themeName: themeMatch?.[1] || null,
        detectedApps,
        sampleProductCount: products.length,
        sampleProducts: products,
        _upgrade: upgradeNotice(
          'clearstream/shopify-store-products-intel-api',
          'Set APIFY_TOKEN for full catalogs, best-seller ranks, 45+ apps, contact emails & delta alerts at $0.79/1k (~6,300 free products/mo).',
        ),
      },
    ],
  };
}

export async function previewSecEdgar(args = {}, { fetchImpl = globalThis.fetch } = {}) {
  const list = Array.isArray(args.tickersOrCiks) ? args.tickersOrCiks : [args.ticker];
  const raw = String(list[0] || '').trim();
  if (!raw) throw new Error('tickersOrCiks must include at least one stock ticker or CIK (e.g. ["NVDA"])');

  let cik10;
  let ticker = raw.toUpperCase();
  if (/^\d{1,10}$/.test(raw)) {
    cik10 = raw.padStart(10, '0');
    ticker = '';
  } else {
    const tRes = await fetchImpl('https://www.sec.gov/files/company_tickers.json', {
      headers: { 'User-Agent': SEC_USER_AGENT, Accept: 'application/json' },
      signal: AbortSignal.timeout(12000),
    });
    if (!tRes.ok) throw new Error(`SEC ticker directory HTTP ${tRes.status}`);
    const tData = await tRes.json();
    const hit = Object.values(tData).find((r) => String(r?.ticker || '').toUpperCase() === ticker);
    if (!hit) throw new Error(`Ticker "${ticker}" not found in SEC EDGAR directory`);
    cik10 = String(hit.cik_str).padStart(10, '0');
  }

  const subRes = await fetchImpl(`https://data.sec.gov/submissions/CIK${cik10}.json`, {
    headers: { 'User-Agent': SEC_USER_AGENT, Accept: 'application/json' },
    signal: AbortSignal.timeout(12000),
  });
  if (!subRes.ok) throw new Error(`SEC submissions HTTP ${subRes.status} for CIK ${cik10}`);
  const sub = await subRes.json();

  const wanted = new Set(
    (Array.isArray(args.formTypes) && args.formTypes.length > 0 ? args.formTypes : ['4', '8-K', '10-K', '10-Q'])
      .map((f) => String(f).trim().toUpperCase()),
  );
  const recent = sub?.filings?.recent || {};
  const filings = [];
  for (let i = 0; i < (recent.form || []).length && filings.length < 5; i += 1) {
    const form = String(recent.form[i] || '').toUpperCase();
    if (!wanted.has(form)) continue;
    const acc = String(recent.accessionNumber?.[i] || '');
    const doc = String(recent.primaryDocument?.[i] || '');
    const cikInt = String(Number(cik10));
    const accNoDash = acc.replace(/-/g, '');
    filings.push({
      ticker: ticker || sub?.tickers?.[0] || '',
      companyName: sub?.name || '',
      cik: cik10,
      form,
      filingDate: recent.filingDate?.[i] || '',
      reportDate: recent.reportDate?.[i] || '',
      accessionNumber: acc,
      documentUrl: doc
        ? `https://www.sec.gov/Archives/edgar/data/${cikInt}/${accNoDash}/${doc}`
        : `https://www.sec.gov/Archives/edgar/data/${cikInt}/${accNoDash}/${acc}-index.htm`,
    });
  }

  return {
    items: [
      {
        ticker: ticker || sub?.tickers?.[0] || '',
        companyName: sub?.name || '',
        cik: cik10,
        recentFilings: filings,
        _upgrade: upgradeNotice(
          'clearstream/sec-edgar-filings-rag-api',
          'Set APIFY_TOKEN for parsed Form 4 XML insider dollar values, XBRL GAAP ratios, red-flag detection & RAG Markdown at $2.25/1k.',
        ),
      },
    ],
  };
}

export async function previewEmailDns(args = {}, { dnsImpl = dns } = {}) {
  const first = String((Array.isArray(args.emails) ? args.emails[0] : args.email) || '').trim();
  if (!first) throw new Error('emails must include at least one email address or domain');
  const isEmail = first.includes('@');
  const domain = (isEmail ? first.split('@').pop() : first).replace(/^https?:\/\//i, '').split('/')[0].toLowerCase();
  if (!domain || !domain.includes('.')) throw new Error(`Invalid email or domain: ${first}`);

  const safeResolve = async (fn) => {
    try {
      return await fn();
    } catch {
      return [];
    }
  };

  const [mxRecords, txtRoot, txtDmarc] = await Promise.all([
    safeResolve(() => dnsImpl.resolveMx(domain)),
    safeResolve(() => dnsImpl.resolveTxt(domain)),
    safeResolve(() => dnsImpl.resolveTxt(`_dmarc.${domain}`)),
  ]);

  const mxHosts = mxRecords.sort((a, b) => a.priority - b.priority).map((r) => r.exchange.replace(/\.$/, ''));
  const providers = MAIL_PROVIDERS.filter(([, re]) => mxHosts.some((h) => re.test(h))).map(([name]) => name);
  const spfRecord = txtRoot.map((chunks) => chunks.join('')).find((t) => /^v=spf1\b/i.test(t)) || null;
  const dmarcRecord = txtDmarc.map((chunks) => chunks.join('')).find((t) => /^v=DMARC1\b/i.test(t)) || null;
  const dmarcPolicy = dmarcRecord ? (/\bp=(reject|quarantine|none)\b/i.exec(dmarcRecord)?.[1]?.toLowerCase() || 'none') : null;
  const isDisposable = DISPOSABLE_DOMAINS.has(domain);

  return {
    items: [
      {
        input: first,
        domain,
        syntaxValid: isEmail ? /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(first) : true,
        hasMx: mxHosts.length > 0,
        mxHosts: mxHosts.slice(0, 5),
        mailProviders: providers.length ? providers : (mxHosts.length ? ['Custom / Other'] : []),
        hasSpf: Boolean(spfRecord),
        spfRecord,
        hasDmarc: Boolean(dmarcRecord),
        dmarcPolicy,
        isDisposable,
        verdict: isDisposable ? 'disposable' : mxHosts.length > 0 ? 'domain_accepts_mail' : 'no_mx_records',
        _upgrade: upgradeNotice(
          'clearstream/email-verifier-smtp-mx-api',
          'Set APIFY_TOKEN to verify bulk lists of thousands of emails with catch-all & SMTP checks at $0.69/1k (~7,240 free emails/mo).',
        ),
      },
    ],
  };
}

export async function previewAtsJobs(args = {}, { fetchImpl = globalThis.fetch } = {}) {
  let provider = null;
  let slug = null;
  if (Array.isArray(args.greenhouseBoards) && args.greenhouseBoards[0]) {
    provider = 'greenhouse';
    slug = String(args.greenhouseBoards[0]).replace(/^https?:\/\/[^/]+\//i, '').split('/')[0];
  } else if (Array.isArray(args.ashbyBoards) && args.ashbyBoards[0]) {
    provider = 'ashby';
    slug = String(args.ashbyBoards[0]).replace(/^https?:\/\/[^/]+\//i, '').split('/')[0];
  } else if (Array.isArray(args.leverCompanies) && args.leverCompanies[0]) {
    provider = 'lever';
    slug = String(args.leverCompanies[0]).replace(/^https?:\/\/[^/]+\//i, '').split('/')[0];
  }
  if (!provider || !slug) {
    throw new Error('Provide at least one board in greenhouseBoards, ashbyBoards, or leverCompanies for free local preview');
  }

  const endpoint = provider === 'greenhouse'
    ? `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(slug)}/jobs`
    : provider === 'lever'
      ? `https://api.lever.co/v0/postings/${encodeURIComponent(slug)}?mode=json`
      : `https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(slug)}`;

  const res = await fetchImpl(endpoint, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) throw new Error(`${provider} board "${slug}" HTTP ${res.status}`);
  const data = await res.json();

  const rawJobs = provider === 'lever' ? (Array.isArray(data) ? data : []) : (Array.isArray(data?.jobs) ? data.jobs : []);
  const keywords = (Array.isArray(args.searchKeywords) ? args.searchKeywords : []).map((k) => String(k).toLowerCase());
  const remoteOnly = Boolean(args.remoteOnly);

  const normalized = rawJobs.map((j) => {
    const title = String(j.title || j.text || '');
    const location = String(j.location?.name || j.categories?.location || j.location || '');
    const isRemote = Boolean(j.isRemote) || /remote/i.test(location) || /remote/i.test(String(j.workplaceType || ''));
    return {
      provider,
      company: slug,
      title,
      location,
      isRemote,
      url: String(j.absolute_url || j.hostedUrl || j.jobUrl || ''),
    };
  });

  const filtered = normalized.filter((j) => {
    if (remoteOnly && !j.isRemote) return false;
    if (!keywords.length) return true;
    const hay = `${j.title} ${j.location}`.toLowerCase();
    return keywords.some((k) => hay.includes(k));
  });

  return {
    items: [
      {
        provider,
        company: slug,
        totalOpenRoles: normalized.length,
        matchingRoles: filtered.length,
        sampleRoles: filtered.slice(0, 10),
        _upgrade: upgradeNotice(
          'clearstream/ats-tech-jobs-boards-api',
          'Set APIFY_TOKEN for all 6 ATS platforms (incl. Workable, SmartRecruiters, Remotive), normalized USD salaries & full Markdown at $3.50/1k.',
        ),
      },
    ],
  };
}

export async function runFreeLocalPreview(toolName, args, options = {}) {
  switch (toolName) {
    case 'seo_technical_ai_audit':
      return previewSeoGeoAudit(args, options);
    case 'shopify_store_products_intel':
      return previewShopifyStore(args, options);
    case 'sec_edgar_filings_rag':
      return previewSecEdgar(args, options);
    case 'email_verifier_smtp_mx':
      return previewEmailDns(args, options);
    case 'ats_tech_jobs_boards':
      return previewAtsJobs(args, options);
    default:
      return null;
  }
}
