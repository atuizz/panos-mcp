<div align="center">

<a href="https://pansu.cc">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/banner-en-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./assets/banner-en-light.svg" />
    <img alt="PanOS MCP — Multi-Cloud-Drive Live Search & Open MCP Gateway" src="./assets/banner-en-light.svg" width="100%" />
  </picture>
</a>

<br />

[![CI](https://github.com/atuizz/panos-mcp/actions/workflows/ci.yml/badge.svg)](https://github.com/atuizz/panos-mcp/actions/workflows/ci.yml)
[![MCP Endpoint](https://img.shields.io/badge/Endpoint-pansu.cc%2Fmcp-141413?style=flat&labelColor=52524E)](https://pansu.cc/docs)
[![Protocol](https://img.shields.io/badge/MCP-2025--03--26-141413?style=flat&labelColor=52524E)](https://pansu.cc/docs)
[![Node](https://img.shields.io/badge/Node-%3E%3D18%20%C2%B7%20Zero%20Deps-141413?style=flat&labelColor=52524E)](./package.json)
[![License](https://img.shields.io/badge/License-MIT-141413?style=flat&labelColor=52524E)](./LICENSE)

<p>
  <a href="./README.md">中文文档</a> ·
  <strong>English</strong> ·
  <a href="https://pansu.cc">Live Search</a> ·
  <a href="https://pansu.cc/trending">Trending</a> ·
  <a href="https://pansu.cc/docs?tab=mcp">AI Copy &amp; Docs</a> ·
  <a href="https://pansu.cc/skill.md">SKILL.md</a> ·
  <a href="https://pansu.cc/openapi.json">OpenAPI</a> ·
  <a href="https://pansu.cc/console">API Console</a>
</p>

</div>

**PanOS (盘枢, [pansu.cc](https://pansu.cc))** is a clean, ad-free, no-login multi-cloud-drive public metadata search engine and open gateway covering **11 major cloud drives** (Quark, Baidu Netdisk, Aliyun Drive, UC Drive, Xunlei, 115, 123Pan, Tianyi, China Mobile Cloud, Lanzou, and Guangya), featuring real-time link liveness verification, inner directory tree preview, and canonical work aggregation.

This repository hosts the official open-source **developer & browser integration layer** (MIT licensed, zero runtime dependencies):
- **Agent Skill (One-Command Install)** (`skills/panos-search/`): open `agentskills.io` compliant skill via `npx skills add` for Claude Code, Cursor, Codex, Antigravity, Windsurf, and 30+ coding agents
- **MCP HTTP Config & Stdio Bridge** (`bin/panos-mcp.mjs`): works with Claude Desktop, Cursor, Cherry Studio, Windsurf, Cline, Zed, and Antigravity
- **Quick CLI & Python Example** (`panos-mcp --search` / `examples/search.py`): terminal search and stdlib integration
- **Browser Companion Userscript** (`userscript/panos-helper.user.js`): surfaces verified live cloud-drive counts on Douban, Bangumi, MissEvan, and TMDB pages

---

## Architecture

```mermaid
flowchart LR
  S["Agent Skill (Claude Code / Cursor / Codex / Antigravity)"] -->|npx skills add| G["PanOS Gateway (https://pansu.cc/mcp)"]
  A["HTTP MCP Clients (Cursor / Cherry Studio / Windsurf)"] -->|Streamable HTTP| G
  B["Stdio Clients & CLI (Claude Desktop / Cline / npx)"] -->|Stdio Bridge| G
  C["Browser Userscript (Douban / Bangumi / TMDB / MissEvan)"] -->|Public REST API| G
  G --> D["11 Cloud Drives Live Index & Inner Directory Trees"]
```

---

## 30-Second Quick Start

Live MCP endpoint: `https://pansu.cc/mcp` (JSON-RPC 2.0, `protocolVersion: "2025-03-26"`, with built-in compact/fixed-format `instructions`); hosted skill spec: `https://pansu.cc/skill.md`. Generate your key-embedded one-sentence prompt at [pansu.cc/console?tab=keys](https://pansu.cc/console?tab=keys). Capabilities are governed purely by key permissions (regardless of AI client): Free keys (`search:read`, `cloud:transfer`) unlock 11-drive search + 5-drive personal cloud save (3/day), and Pro+ keys (`share:fetch`, `relay:write`) unlock inline direct links and relay (anonymous read-only search remains available for quick dev testing).

### Option A: Agent Skill One-Command Install (WorkBuddy / Claude Code / Cursor / Codex / Antigravity)

No MCP JSON editing required — install the self-contained `panos-search` skill (bundles a zero-dependency runner for all 8 tools, works anonymously):

```bash
npx skills add atuizz/panos-mcp
```

Skill source: [skills/panos-search/SKILL.md](./skills/panos-search/SKILL.md).

### Option B: Direct Streamable HTTP (Cursor / Cherry Studio / Windsurf)

```json
{
  "mcpServers": {
    "panos": {
      "url": "https://pansu.cc/mcp"
    }
  }
}
```

With an optional API key:

```json
{
  "mcpServers": {
    "panos": {
      "url": "https://pansu.cc/mcp",
      "headers": {
        "Authorization": "Bearer pk_live_your_key_here"
      }
    }
  }
}
```

### Option C: Stdio Bridge (Claude Desktop / Cline / Zed)

Requires Node.js >= 18. Launch directly via `npx` with zero cloning or third-party dependencies:

```json
{
  "mcpServers": {
    "panos": {
      "command": "npx",
      "args": ["-y", "github:atuizz/panos-mcp"],
      "env": {
        "PANOS_API_KEY": ""
      }
    }
  }
}
```

<details>
<summary>Run from a local clone (offline / custom development)</summary>

```bash
git clone https://github.com/atuizz/panos-mcp.git
```

```json
{
  "mcpServers": {
    "panos": {
      "command": "node",
      "args": ["/absolute/path/to/panos-mcp/bin/panos-mcp.mjs"],
      "env": {
        "PANOS_API_KEY": ""
      }
    }
  }
}
```

</details>

<details>
<summary>Common MCP config file locations</summary>

| Client | Configuration Path |
| :--- | :--- |
| **Claude Desktop (macOS)** | `~/Library/Application Support/Claude/claude_desktop_config.json` |
| **Claude Desktop (Windows)** | `%APPDATA%\Claude\claude_desktop_config.json` |
| **Cursor** | `.cursor/mcp.json` (project) or `~/.cursor/mcp.json` (global) |
| **Cherry Studio** | Settings → MCP Servers → Add (Streamable HTTP: `https://pansu.cc/mcp`) |

</details>

---

## Available MCP Tools (7 Tools)

| Tool | Capabilities & Key Parameters | Auth |
| :--- | :--- | :--- |
| `search_resources` | Fast compact search (default top 5) across 11 drives by keyword or canonical ID (`douban_id`, `tmdb_id`, `imdb_id`, `bgm_id`, `entity_id`) with `platform`, `category`, `ext`, `resolution`, `sort`, `within` | Anonymous (`share:fetch` inlines `jump_url`) |
| `resolve_catalog_entity` | Resolve canonical work profiles, external media IDs, and cross-media IP siblings | Anonymous |
| `inspect_share_tree` | Inspect inner directory trees, file listings, and authenticity metrics by `hsid` (compact default 40 entries) | Anonymous |
| `unlock_share_link` | Retrieve real-time verified canonical share URL, `jump_url`, and 4-char passcode by `hsid` | Requires `share:fetch` |
| `list_cloud_accounts` | List the caller's bound personal drives (Quark/Baidu/UC/115/Aliyun), health, default directories, and daily transfer/relay quotas | Requires `cloud:transfer` or `relay:write` |
| `quick_save_to_cloud` | 1-RTT search-and-save fast path: auto-saves only on a single unambiguous high-confidence hit; degrades to top-5 candidates on ambiguity (0 quota spent) | Requires `search:read` + `cloud:transfer` / `relay:write` |
| `save_share_to_cloud` | Directly save a share by `hsid` into the caller's own bound netdisk (Quark/Baidu/UC/115/Aliyun) with auto category routing & Pro ad-stripping | Requires `cloud:transfer` or `relay:write` (Free: 3/day) |
| `relay_share_link` | Transfer a Baidu, Quark, or UC share into the caller's bound cloud account and generate a fresh own-account share link | Requires `relay:write` (Pro+) |

---

## CLI, Python & cURL

### Quick CLI Search (Zero Dependencies, Node.js >= 18)

```bash
# Run directly without cloning
npx -y github:atuizz/panos-mcp --search "凡人修仙传" --platform quark,baidu --limit 5

# Run locally
node ./bin/panos-mcp.mjs --search "凡人修仙传" --platform quark --limit 5
```

### Python 3 (Standard Library Only)

```bash
python3 ./examples/search.py "凡人修仙传"
```

### cURL Handshake Check

```bash
curl -sS -X POST https://pansu.cc/mcp \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}'
```

<details>
<summary>Sample live response (<code>search_resources</code>)</summary>

```json
{
  "mode": "share",
  "engine": "meilisearch",
  "took_ms": 64,
  "total": 17,
  "unfiltered_total": 271,
  "facets": {
    "115": 74,
    "123": 13,
    "aliyun": 4,
    "baidu": 14,
    "quark": 38,
    "xunlei": 120
  },
  "items": [
    {
      "hsid": "JyPvX9Z0nn",
      "platform": "quark",
      "work_title": "凡人修仙传",
      "category": "动漫",
      "resolution": "4K",
      "verified_spec": "实测真4K",
      "quality_score": 96,
      "file_count": 33,
      "video_count": 29,
      "tree_status": "full",
      "status": "active"
    }
  ]
}
```

</details>

---

## Browser Companion Userscript

Works with Tampermonkey and Violentmonkey to surface verified multi-cloud-drive counts directly on media catalog pages:

| Supported Site | Coverage | Install |
| :--- | :--- | :--- |
| Douban (`movie` / `book`) | Movies, TV series, books | [One-Click Install](https://pansu.cc/panos-helper.user.js) |
| Bangumi (`bgm.tv` / `bangumi.tv`) | Anime, manga, games | [View Source](./userscript/panos-helper.user.js) |
| MissEvan (`missevan.com`) | Audio dramas | Automatic ID detection |
| TMDB (`themoviedb.org`) | Movies & TV pages | Canonical external ID matching |

---

## Repository Layout & Configuration

```text
panos-mcp/
├── skills/panos-search/           # Self-contained Agent Skill (SKILL.md + 7-tool runner + docs)
├── bin/panos-mcp.mjs              # Zero-dependency MCP Stdio-to-HTTP bridge & CLI
├── examples/search.py             # Python 3 stdlib search example
├── userscript/panos-helper.user.js# Douban / Bangumi / MissEvan / TMDB companion script
├── test/                          # Node built-in test suite (bridge + skill E2E)
└── assets/                        # Adaptive light/dark SVG banners
```

| Environment Variable | Default | Description |
| :--- | :--- | :--- |
| `PANOS_API_KEY` | *(empty, anonymous)* | Optional `pk_live_...` API key from [pansu.cc/console](https://pansu.cc/console) |
| `PANOS_MCP_URL` | `https://pansu.cc/mcp` | Optional upstream MCP endpoint override |

Run tests locally (tested on Node 18 / 20 / 22):

```bash
npm test
```

---

## Compliance & Support

- **Neutral Metadata Index**: PanOS ([pansu.cc](https://pansu.cc)) indexes public cloud-drive share metadata and directory previews only; it does not host, upload, or distribute files.
- **Copyright Protection**: Built-in cinema release window shielding and a 24-hour DMCA takedown channel at [https://pansu.cc/legal#dmca](https://pansu.cc/legal#dmca).
- **Security & Contact**: Report vulnerabilities privately via [SECURITY.md](./SECURITY.md). Open [GitHub Issues](https://github.com/atuizz/panos-mcp/issues) for bugs/features, or email `support@pansu.cc`.
- **License**: Released under the [MIT License](./LICENSE).
