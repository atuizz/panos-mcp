---
name: panos-search
description: >-
  Search verified live cloud-drive shares and inner directory trees across 11
  Chinese netdisks (Quark 夸克, Baidu 百度网盘, Aliyun 阿里云盘, UC, Xunlei 迅雷,
  115, 123Pan, Tianyi 天翼, China Mobile 移动云盘, Lanzou 蓝奏, Guangya 光鸭)
  via PanOS (盘枢, https://pansu.cc). Use when the user asks to find netdisk /
  cloud-drive resources (movies, TV, anime, audio dramas, music, ebooks,
  courses, software), resolve Douban/TMDB/IMDb/Bangumi IDs to live shares,
  preview inner directory trees before saving, unlock verified share links, or
  relay Baidu/Quark/UC shares into their own bound cloud account.
license: MIT
compatibility: >-
  Requires outbound HTTPS access to https://pansu.cc/mcp and Node.js >= 18
  (or a connected PanOS MCP server). No npm install required.
metadata:
  author: panos
  version: "1.0.0"
  homepage: "https://pansu.cc"
---

# PanOS (盘枢) — Multi-Cloud-Drive Live Search Skill

Search 11 major cloud drives via the live PanOS JSON-RPC 2.0 MCP gateway (`https://pansu.cc/mcp`). Basic search, catalog entity resolution, and inner directory tree preview work **anonymously without an API key**.

## Execution Mode

1. **If a `panos` MCP server is already connected in your environment**, invoke its native MCP tools directly:
   `search_resources`, `resolve_catalog_entity`, `inspect_share_tree`, `unlock_share_link`, `relay_share_link`.
2. **Otherwise**, run the self-contained zero-dependency CLI bundled with this skill (`scripts/panos.mjs`, located in the same directory as this `SKILL.md`; requires Node.js >= 18):

```bash
# Search by keyword with optional platform / category / resolution filters
node <skill-dir>/scripts/panos.mjs search "凡人修仙传" --platform quark,baidu --resolution 4K --limit 5

# Search by canonical media ID (higher precision than raw titles)
node <skill-dir>/scripts/panos.mjs search --douban-id 1292052 --limit 10
node <skill-dir>/scripts/panos.mjs search --tmdb-id movie:27205 --platform quark,115
node <skill-dir>/scripts/panos.mjs search --bgm-id 296076

# Resolve canonical work profile & cross-media IP siblings
node <skill-dir>/scripts/panos.mjs resolve --q "三体"

# Inspect inner directory tree & physical authenticity before opening
node <skill-dir>/scripts/panos.mjs tree <hsid>

# Unlock verified canonical netdisk link + 4-char passcode (requires PANOS_API_KEY with share:fetch)
node <skill-dir>/scripts/panos.mjs unlock <hsid>

# Relay a Baidu / Quark / UC share into bound account (requires PANOS_API_KEY with relay:write)
node <skill-dir>/scripts/panos.mjs relay --hsid <hsid> --period-days 7
```

> Replace `<skill-dir>` with the directory containing this `SKILL.md`. For full parameter schemas, platform/category enums, and error codes, read [references/mcp-tools.md](./references/mcp-tools.md).

## Recommended Workflow

1. **Prefer canonical IDs when available**: If the user shares a Douban (`subject/<id>`), Bangumi (`subject/<id>`), IMDb (`tt...`), or TMDB (`movie/<id>` → `movie:<id>`, `tv/<id>` → `tv:<id>`) URL or ID, pass `--douban-id` / `--bgm-id` / `--imdb-id` / `--tmdb-id` directly instead of fuzzy text.
2. **Filter precisely on the first query**: Apply `--platform`, `--category`, `--resolution`, or `--ext` whenever the user specifies a cloud drive, media format (e.g. `flac`, `epub`, `mkv`), or quality target (`4K`, `1080P`).
3. **Verify inner contents before recommending**: For multi-episode series, large archives, or courses, call `inspect_share_tree` (`tree <hsid>`) on the top 1–2 candidates to confirm actual file names, episode coverage, and absence of ad/dummy files. Never invent or guess file listings from titles alone.
4. **Rank and present transparently**: Highlight `platform`, `title`, `resolution` / `verified_spec`, `quality_score`, `file_count` / `size_bytes`, `last_checked_at`, and `sample_files`. Warn the user if `archive_warning` is `true` or `ad_stripped_count > 0`.
5. **Handle anonymous vs. authenticated link access cleanly**:
   - Without `PANOS_API_KEY` (or when `unlock_share_link` returns `401`/`403`): provide the verified public PanOS page links so the user can open and save directly in the browser:
     - Share detail page: `https://pansu.cc/s/<hsid>`
     - Work collection page (when `work_key` is present): `https://pansu.cc/e/<work_key>`
   - With `PANOS_API_KEY` (`share:fetch` / `relay:write` issued at `https://pansu.cc/console`): use `unlock` or `relay` and present the returned canonical URL and passcode.

## Guardrails

- **Never fabricate URLs, passcodes, or file trees**: Report only verified data returned by `https://pansu.cc/mcp`. Distinguish a legitimate empty result (`total: 0`) from an HTTP or network error.
- **Respect cinema-window & copyright rules**: Do not attempt to circumvent cinema release shields or DMCA removals. Rights holders can use `https://pansu.cc/legal#dmca`.
- **Protect secrets**: Never print, log, or echo the value of `PANOS_API_KEY`.
