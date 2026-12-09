# clearstream-mcp

Zero-dependency Node.js **Model Context Protocol (MCP)** server (`stdio` JSON-RPC 2.0, `2025-03-26` / `2024-11-05`) exposing **20 real-time web extraction, research, and verification tools** backed by the Apify REST API.

[![Glama MCP Server Score](https://glama.ai/mcp/servers/badisimo99/clearstream-mcp/badges/score.svg)](https://glama.ai/mcp/servers/badisimo99/clearstream-mcp)
[![Glama MCP Connector](https://glama.ai/mcp/connectors/io.github.badisimo99/clearstream-mcp/badges/score.svg)](https://glama.ai/mcp/connectors/io.github.badisimo99/clearstream-mcp)
[![Official MCP Registry](https://img.shields.io/badge/MCP%20Registry-io.github.badisimo99%2Fclearstream--mcp-111827)](https://registry.modelcontextprotocol.io/v0/servers?search=io.github.badisimo99/clearstream-mcp)

<a href="https://glama.ai/mcp/servers/badisimo99/clearstream-mcp">
  <img width="380" height="200" src="https://glama.ai/mcp/servers/badisimo99/clearstream-mcp/badges/card.svg" alt="clearstream-mcp MCP server" />
</a>

## Try Online on Glama

Visit the [clearstream-mcp Glama MCP server listing](https://glama.ai/mcp/servers/badisimo99/clearstream-mcp) before installing to:

- browse all 20 server tools and check its live quality score
- test the server online directly in your browser using [MCP Inspector](https://glama.ai/mcp/inspector)

## Architecture & Source Implementation

This repository contains the complete standalone Node.js MCP server implementation with zero third-party runtime dependencies:

- [`bin/clearstream-mcp.mjs`](./bin/clearstream-mcp.mjs) — Executable CLI stdio transport entrypoint.
- [`src/server.mjs`](./src/server.mjs) — Full MCP JSON-RPC 2.0 stdio server implementing `initialize`, `notifications/initialized`, `ping`, `tools/list`, and `tools/call` with typed argument validation, timeouts, and structured error handling.
- [`src/catalog.mjs`](./src/catalog.mjs) — Complete JSON Schema tool definitions and parameter schemas for all 20 tools.
- [`test/server.test.mjs`](./test/server.test.mjs) — Automated unit test suite using Node's built-in test runner.
- [`Dockerfile`](./Dockerfile) — Non-root `node:22-alpine` container image for isolated stdio execution.

## Available MCP Tools (20)

| Tool Name | Description |
| --- | --- |
| `clearstream_youtube_transcripts` | Extract YouTube video/playlist transcripts, chapters, SRT/VTT & RAG chunks |
| `clearstream_linkedin_jobs` | Search real-time LinkedIn jobs with parsed salaries & remote filters |
| `clearstream_google_ads_spy` | Extract active Google Search, Display & YouTube ads from Ads Transparency Center |
| `clearstream_linkedin_company` | Enrich LinkedIn company profiles (headcount, HQ, industry, specialties) |
| `clearstream_youtube_search` | Extract YouTube channel catalogs and keyword search results |
| `clearstream_youtube_comments` | Extract YouTube comments and nested reply threads |
| `clearstream_google_trends` | Fetch Google Trends interest over time, geo maps & rising queries |
| `clearstream_website_contacts` | Extract website emails, phones, socials, tech stack & LLM Markdown |
| `clearstream_google_news` | Search Google News and decode canonical publisher URLs |
| `clearstream_linkedin_ads` | Extract LinkedIn Ad Library creatives & EU transparency impressions |
| `clearstream_reddit` | Extract Reddit posts, nested comments & search results |
| `clearstream_youtube_shorts` | Extract YouTube Shorts metadata & viral velocity metrics |
| `clearstream_amazon` | Extract Amazon products, search, Best Sellers & verified reviews (12 markets) |
| `clearstream_verify_emails` | Verify emails with DNS MX/SPF/DMARC, disposable check & SMTP probe |
| `clearstream_ats_jobs` | Search Greenhouse, Lever, Ashby & Remotive ATS tech job boards |
| `clearstream_app_reviews` | Extract iOS App Store & Google Play reviews and app metadata |
| `clearstream_seo_audit` | Audit 55+ technical SEO, JSON-LD, robots.txt AI-crawler & llms.txt signals |
| `clearstream_sitemap_markdown` | Crawl sitemaps & sites into clean LLM Markdown & RAG chunks |
| `clearstream_sec_edgar` | Fetch SEC EDGAR 10-K/10-Q/8-K/Form 4 filings, XBRL facts & Markdown |
| `clearstream_shopify_intel` | Extract Shopify product catalogs, discounts, themes, apps & ad pixels |

## Running Locally from Source

Requires Node.js `>= 20` and an `APIFY_TOKEN` environment variable.

```bash
git clone https://github.com/badisimo99/clearstream-mcp.git
cd clearstream-mcp
npm test
APIFY_TOKEN="your_apify_token" node bin/clearstream-mcp.mjs
```

### Running via Docker

```bash
docker build -t clearstream-mcp .
docker run -i --rm -e APIFY_TOKEN="your_apify_token" clearstream-mcp
```

### Claude Desktop / Cursor Configuration

```json
{
  "mcpServers": {
    "clearstream": {
      "command": "node",
      "args": ["/path/to/clearstream-mcp/bin/clearstream-mcp.mjs"],
      "env": {
        "APIFY_TOKEN": "YOUR_APIFY_TOKEN"
      }
    }
  }
}
```
