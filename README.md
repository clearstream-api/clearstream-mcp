# clearstream-mcp

Zero-dependency Node.js **Model Context Protocol (MCP)** server (`stdio` JSON-RPC 2.0, `2025-03-26` / `2024-11-05`) exposing **20 real-time pure-HTTP web extraction, research, and verification tools** (`$0.09–$4.50 / 1k`, `$0` billed on failed/empty items) backed by the Apify REST API — **with 5 tools working immediately with ZERO API key** (`seo_technical_ai_audit`, `shopify_store_products_intel`, `sec_edgar_filings_rag`, `email_verifier_smtp_mx`, `ats_tech_jobs_boards`).

[![Glama MCP Server Score](https://glama.ai/mcp/servers/clearstream-api/clearstream-mcp/badges/score.svg)](https://glama.ai/mcp/servers/clearstream-api/clearstream-mcp)
[![Glama MCP Connector](https://glama.ai/mcp/connectors/io.github.clearstream-api/clearstream-mcp/badges/score.svg)](https://glama.ai/mcp/connectors/io.github.clearstream-api/clearstream-mcp)
[![Listed on mcpservers.org](https://mcpservers.org/badge.svg)](https://mcpservers.org/servers/badisimo99/clearstream-apify-mcp-templates)
[![Official MCP Registry](https://img.shields.io/badge/MCP%20Registry-io.github.clearstream-api%2Fclearstream--mcp-111827)](https://registry.modelcontextprotocol.io/v0/servers?search=io.github.clearstream-api/clearstream-mcp)

<a href="https://glama.ai/mcp/servers/clearstream-api/clearstream-mcp">
  <img width="380" height="200" src="https://glama.ai/mcp/servers/clearstream-api/clearstream-mcp/badges/card.svg" alt="clearstream-mcp MCP server" />
</a>

## Try Online on Glama

Visit the [clearstream-mcp Glama MCP server listing](https://glama.ai/mcp/servers/clearstream-api/clearstream-mcp) before installing to:

- browse all 20 server tools and check its live quality score
- test the server online directly in your browser using [MCP Inspector](https://glama.ai/mcp/inspector)

## Quickstart (Zero Install)

### Option 1 — Native OAuth Streamable-HTTP MCP (Recommended, Zero Local Setup)

Connect directly from Claude, Cursor, Windsurf, or any Streamable-HTTP MCP client using the Apify OAuth endpoint for all **20 live public Store Actors**:

```text
https://mcp.apify.com/?tools=clearstream/youtube-transcript-chapters-mcp,clearstream/linkedin-jobs-realtime-api,clearstream/google-ads-transparency-api,clearstream/linkedin-company-scraper-api,clearstream/youtube-channel-search-api,clearstream/sitemap-llms-markdown-crawler-api,clearstream/shopify-store-products-intel-api,clearstream/sec-edgar-filings-rag-api,clearstream/ats-tech-jobs-boards-api,clearstream/seo-technical-audit-ai-api,clearstream/youtube-comments-replies-api,clearstream/google-trends-realtime-api,clearstream/website-contact-tech-markdown-api,clearstream/google-news-realtime-api,clearstream/linkedin-ad-library-api,clearstream/reddit-posts-comments-search-api,clearstream/youtube-shorts-viral-api,clearstream/amazon-reviews-products-api,clearstream/email-verifier-smtp-mx-api,clearstream/appstore-googleplay-reviews-api
```

### Option 2 — Claude Code / Claude Desktop / Cursor Stdio via `npx` (Works Immediately With Zero API Key!)

Requires Node.js `>= 20`. **5 core tools run live immediately with zero `APIFY_TOKEN`** (`seo_technical_ai_audit`, `shopify_store_products_intel`, `sec_edgar_filings_rag`, `email_verifier_smtp_mx`, `ats_tech_jobs_boards`). Add a free `APIFY_TOKEN` (`$5/mo` free usage, no card required, at [console.apify.com/settings/integrations](https://console.apify.com/settings/integrations)) to unlock bulk cloud runs and all **20** scrapers:

```bash
# Try right now with zero API key in Claude Code:
claude mcp add clearstream -- npx -y clearstream-mcp

# Or unlock all 20 cloud scrapers ($5/mo free Apify credit):
claude mcp add clearstream -e APIFY_TOKEN=YOUR_APIFY_TOKEN -- npx -y clearstream-mcp
```

Or add to Claude Desktop / Cursor / Windsurf `mcp.json`:

```json
{
  "mcpServers": {
    "clearstream": {
      "command": "npx",
      "args": ["-y", "clearstream-mcp"],
      "env": {
        "APIFY_TOKEN": "YOUR_APIFY_TOKEN"
      }
    }
  }
}
```

You can optionally limit exposed tools via `CLEARSTREAM_ACTORS` (comma-separated tool names or actor slugs, e.g. `"youtube_transcript_rag,linkedin_jobs_search"`).

**Also available for Python, GitHub Actions, n8n & AI Agent Skills:**
- **PyPI Python CLI & 20-Actor SDK (`0` deps):** `pip install clearstream-data` ([PyPI](https://pypi.org/project/clearstream-data/))
- **5 Official GitHub Marketplace Actions (`0` deps):** [GEO/SEO Audit](https://github.com/marketplace/actions/ai-search-geo-llms-txt-technical-seo-audit) · [Shopify Spy](https://github.com/marketplace/actions/shopify-store-app-stack-price-monitor) · [Email DNS Audit](https://github.com/marketplace/actions/email-dns-dmarc-spf-deliverability-audit) · [SEC EDGAR Watch](https://github.com/marketplace/actions/sec-edgar-form-4-insider-8-k-10-k-monitor) · [ATS Jobs Monitor](https://github.com/marketplace/actions/greenhouse-lever-ashby-ats-jobs-monitor)
- **n8n Community Node & Official Workflow `#24701`:** `n8n-nodes-clearstream` ([npm](https://www.npmjs.com/package/n8n-nodes-clearstream) · [Workflow #24701](https://n8n.io/workflows/24701) · [Templates](https://github.com/clearstream-api/clearstream-apify-mcp-templates))
- **Claude Code / Codex / Cursor Agent Skills:** `npx skills add clearstream-api/clearstream-agent-skills` ([GitHub](https://github.com/clearstream-api/clearstream-agent-skills))

## Available MCP Tools (20)

All prices are verified live Apify Store **FREE-tier** Pay-Per-Event rates (`/ 1k` items, `$0` on failed/empty items). **All 20 Actors are Live Now** on the public Apify Store.

| Tool Name | Apify Actor (`clearstream/...`) | Status | Live Price (`/ 1k`) | Description |
| --- | --- | --- | ---: | --- |
| `youtube_transcript_rag` | [`youtube-transcript-chapters-mcp`](https://apify.com/clearstream/youtube-transcript-chapters-mcp) | **Live Now** | `$2.49` | Extract YouTube video/playlist/channel transcripts, chapters, SRT/VTT & RAG chunks |
| `linkedin_jobs_search` | [`linkedin-jobs-realtime-api`](https://apify.com/clearstream/linkedin-jobs-realtime-api) | **Live Now** | `$1.20` (`+$0.50` detail) | Search real-time LinkedIn jobs with normalized USD salaries, 65+ skills & remote filters (no login) |
| `google_ads_transparency` | [`google-ads-transparency-api`](https://apify.com/clearstream/google-ads-transparency-api) | **Live Now** | `$2.25` | Extract active Google Search, Display & YouTube ads from Ads Transparency Center |
| `linkedin_company_enrich` | [`linkedin-company-scraper-api`](https://apify.com/clearstream/linkedin-company-scraper-api) | **Live Now** | `$2.90` | 3-in-1 LinkedIn company profile + live website emails, 40+ tech stack & A+..D lead score (no login) |
| `youtube_channel_search` | [`youtube-channel-search-api`](https://apify.com/clearstream/youtube-channel-search-api) | **Live Now** | `$0.99` | Extract YouTube channel catalogs, keyword search & 10× viral outlier scores |
| `youtube_comments_replies` | [`youtube-comments-replies-api`](https://apify.com/clearstream/youtube-comments-replies-api) | **Live Now** | `$1.49` | Extract YouTube comments, nested reply threads & AI sentiment/feature requests |
| `google_trends_realtime` | [`google-trends-realtime-api`](https://apify.com/clearstream/google-trends-realtime-api) | **Live Now** | `$4.50` | Fetch Google Trends interest over time, Breakout Momentum Score, geo maps & rising queries |
| `website_contacts_tech_markdown` | [`website-contact-tech-markdown-api`](https://apify.com/clearstream/website-contact-tech-markdown-api) | **Live Now** | `$2.50` | Extract website emails, phones, socials, 40+ tech stack, A+..D lead score & LLM Markdown |
| `google_news_realtime` | [`google-news-realtime-api`](https://apify.com/clearstream/google-news-realtime-api) | **Live Now** | `$2.50` (`+$1.00` decode) | Search Google News with crisis/event classification and canonical publisher URL decoding |
| `linkedin_ad_library` | [`linkedin-ad-library-api`](https://apify.com/clearstream/linkedin-ad-library-api) | **Live Now** | `$2.20` (`+$0.80` detail) | Extract LinkedIn Ad Library creatives, EU transparency impressions & B2B spend bands |
| `reddit_posts_comments_search` | [`reddit-posts-comments-search-api`](https://apify.com/clearstream/reddit-posts-comments-search-api) | **Live Now** | `$1.39` | Extract Reddit posts, nested comments, pain points & buyer-intent signals (no login) |
| `youtube_shorts_viral` | [`youtube-shorts-viral-api`](https://apify.com/clearstream/youtube-shorts-viral-api) | **Live Now** | `$2.90` | Extract YouTube Shorts metadata, 10× viral outlier ratio & views/hour velocity |
| `amazon_products_reviews` | [`amazon-reviews-products-api`](https://apify.com/clearstream/amazon-reviews-products-api) | **Live Now** | `$3.90` | Extract Amazon products, search, Best Sellers, deals & verified reviews (12 markets) |
| `email_verifier_smtp_mx` | [`email-verifier-smtp-mx-api`](https://apify.com/clearstream/email-verifier-smtp-mx-api) | **Live Now** | `$0.69` | Verify emails with DNS MX/SPF/DMARC, enterprise gateway detection & optional SMTP probe (`enableSmtpCheck: false` default) |
| `ats_tech_jobs_boards` | [`ats-tech-jobs-boards-api`](https://apify.com/clearstream/ats-tech-jobs-boards-api) | **Live Now** | `$3.50` | 6-in-1 ATS jobs API: Greenhouse, Lever, Ashby, Workable, SmartRecruiters & Remotive |
| `appstore_googleplay_reviews` | [`appstore-googleplay-reviews-api`](https://apify.com/clearstream/appstore-googleplay-reviews-api) | **Live Now** | `$0.09` | Extract iOS App Store & Google Play reviews, crash/churn signals & app metadata |
| `seo_technical_ai_audit` | [`seo-technical-audit-ai-api`](https://apify.com/clearstream/seo-technical-audit-ai-api) | **Live Now (Free Local Preview)** | `$3.90` | Audit 67+ technical SEO, JSON-LD, 6 AI-bot `robots.txt` & `llms.txt` signals |
| `sitemap_llm_markdown_crawler` | [`sitemap-llms-markdown-crawler-api`](https://apify.com/clearstream/sitemap-llms-markdown-crawler-api) | **Live Now** | `$2.90` | Crawl sitemaps & sites into clean LLM Markdown, auto `llms.txt` & RAG chunks |
| `sec_edgar_filings_rag` | [`sec-edgar-filings-rag-api`](https://apify.com/clearstream/sec-edgar-filings-rag-api) | **Live Now** | `$2.25` | Fetch SEC EDGAR 10-K/10-Q/8-K/Form 4 XML insider trades, XBRL financial ratios & RAG |
| `shopify_store_products_intel` | [`shopify-store-products-intel-api`](https://apify.com/clearstream/shopify-store-products-intel-api) | **Live Now** | `$0.79` | Extract Shopify catalogs, best-seller ranks, discounts, 45+ apps, pixels & store lead intel |

## Architecture & Source Implementation

This repository contains the complete standalone Node.js MCP server implementation with zero third-party runtime dependencies:

- [`bin/clearstream-mcp.mjs`](./bin/clearstream-mcp.mjs) — Executable CLI stdio transport entrypoint.
- [`src/server.mjs`](./src/server.mjs) — Full MCP JSON-RPC 2.0 stdio server implementing `initialize`, `notifications/initialized`, `ping`, `tools/list`, and `tools/call` with 256 KB `structuredContent` cap, timeouts, and structured error handling.
- [`src/catalog.mjs`](./src/catalog.mjs) — Complete JSON Schema tool definitions, live prices, and parameter schemas for all 20 tools.
- [`server.json`](./server.json) — Official MCP Registry (`2025-12-11`) metadata manifest pointing to the native OAuth Streamable-HTTP remote endpoint.
- [`test/server.test.mjs`](./test/server.test.mjs) & [`test/schemaParity.test.mjs`](./test/schemaParity.test.mjs) — Automated unit and parity test suite using Node's built-in test runner.

## Running Locally from Source

Requires Node.js `>= 20` and an `APIFY_TOKEN` environment variable.

```bash
git clone https://github.com/clearstream-api/clearstream-mcp.git
cd clearstream-mcp
npm test
APIFY_TOKEN="your_apify_token" node bin/clearstream-mcp.mjs
```

### Running via Docker

```bash
docker build -t clearstream-mcp .
docker run -i --rm -e APIFY_TOKEN="your_apify_token" clearstream-mcp
```

Storefront: https://apify.com/clearstream
