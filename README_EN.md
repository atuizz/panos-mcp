# PanOS (盘枢) — MCP Server Bridge, CLI & Companion Userscript

[中文文档](./README.md) · [Live Search Portal](https://pansu.cc) · [Trending Collections](https://pansu.cc/trending) · [API & MCP Docs](https://pansu.cc/docs) · [OpenAPI Spec](https://pansu.cc/openapi.json)

**PanOS (盘枢, [https://pansu.cc](https://pansu.cc))** is a clean, ad-free multi-cloud-drive public metadata search engine and open gateway covering **11 major cloud drives** (Quark, Baidu Netdisk, Aliyun Drive, UC Drive, Xunlei, 115, 123Pan, Tianyi, China Mobile Cloud, Lanzou, and Guangya), featuring real-time link liveness verification, inner directory tree preview, and canonical cross-drive work aggregation.

This repository hosts the open-source developer & browser integration layer for PanOS (zero dependencies, MIT licensed):
- **Zero-dependency MCP Stdio-to-HTTP Bridge** (`bin/panos-mcp.mjs`) for Claude Desktop, Cline, Zed, and other stdio MCP clients, plus direct HTTP MCP setup for Cursor, Cherry Studio, Windsurf, and Antigravity
- **Quick CLI search** (`panos-mcp --search`) and **Python 3 stdlib example** (`examples/search.py`)
- **Tampermonkey / Violentmonkey Companion Script** (`userscript/panos-helper.user.js`) for Douban, Bangumi, MissEvan, and TMDB pages

---

## Available MCP Tools

Live JSON-RPC 2.0 MCP endpoint: `https://pansu.cc/mcp` (`protocolVersion: "2025-03-26"`). Search, entity lookup, and directory inspection work anonymously; optional API keys for higher rate limits, link unlocking, or relay workflows can be issued at [https://pansu.cc/console](https://pansu.cc/console).

| Tool | Description | Auth |
| :--- | :--- | :--- |
| `search_resources` | Search verified live shares and inner files by keyword or canonical ID (`douban_id`, `tmdb_id`, `imdb_id`, `bgm_id`, `entity_id`) with platform/category/extension/resolution filters | Anonymous / API Key |
| `resolve_catalog_entity` | Resolve canonical work profiles, external media IDs, and cross-media IP siblings | Anonymous / API Key |
| `inspect_share_tree` | Preview inner directory tree and physical file authenticity metrics by share `hsid` | Anonymous / API Key |
| `unlock_share_link` | Fetch verified canonical share URL and 4-char passcode by `hsid` | Requires `share:fetch` scope |
| `relay_share_link` | Transfer a Baidu, Quark, or UC share into the caller's bound cloud account and generate a fresh own-account share link | Requires `relay:write` scope |

---

## Quick Start

### Option 1: Direct Remote HTTP MCP (Cursor, Cherry Studio, Windsurf, Antigravity)

```json
{
  "mcpServers": {
    "panos": {
      "url": "https://pansu.cc/mcp"
    }
  }
}
```

To pass an optional API key, add `"headers": { "Authorization": "Bearer pk_live_..." }`.

### Option 2: Stdio MCP Bridge (Claude Desktop, Cline, Zed)

Requires Node.js >= 18 (zero `npm install` needed):

```json
{
  "mcpServers": {
    "panos": {
      "command": "node",
      "args": ["/path/to/panos-mcp/bin/panos-mcp.mjs"],
      "env": {
        "PANOS_API_KEY": ""
      }
    }
  }
}
```

### CLI & Python Examples

```bash
# Node.js CLI
node ./bin/panos-mcp.mjs --search "凡人修仙传" --platform quark --limit 5

# Python 3 stdlib
python3 ./examples/search.py "凡人修仙传"
```

---

## Browser Companion Userscript

Displays a lightweight badge on Douban, Bangumi, MissEvan, and TMDB pages linking directly to verified PanOS collections:

- Direct install: [https://pansu.cc/panos-helper.user.js](https://pansu.cc/panos-helper.user.js)
- Source: [userscript/panos-helper.user.js](./userscript/panos-helper.user.js)

---

## Running Tests

```bash
npm test
```

## Compliance & License

- PanOS ([https://pansu.cc](https://pansu.cc)) indexes public cloud-drive metadata only and does not host, store, or distribute files. Cinema-window protection and 24-hour DMCA takedown channel: [https://pansu.cc/legal#dmca](https://pansu.cc/legal#dmca).
- Released under the [MIT License](./LICENSE).
