# PanOS MCP Tools Reference (v2.1 · 8 Tools)

Live JSON-RPC 2.0 endpoint: `https://pansu.cc/mcp` (`protocolVersion: "2025-03-26"`, handshake returns fixed-format `instructions`).
Live hosted skill spec: `https://pansu.cc/skill.md`  |  Official Python CLI: `https://pansu.cc/skill/panos.py`  |  OpenAPI 3.1: `https://pansu.cc/openapi.json`
Optional authentication header: `Authorization: Bearer <PANOS_API_KEY>` (keys issued at `https://pansu.cc/console`).

## Supported Platforms (`platform`)

Pass one or more comma-separated codes:

| Code | Cloud Drive | Personal Save (`save_share_to_cloud`) | Open Relay (`relay_share_link`) |
| :--- | :--- | :---: | :---: |
| `quark` | 夸克网盘 (Quark) | ✅ | ✅ |
| `baidu` | 百度网盘 (Baidu Netdisk) | ✅ | ✅ |
| `uc` | UC 网盘 (UC Drive) | ✅ | ✅ |
| `115` | 115 网盘 | ✅ | — |
| `aliyun` | 阿里云盘 (Aliyun Drive) | ✅ | — |
| `xunlei` | 迅雷云盘 (Xunlei) | — | — |
| `123` | 123 云盘 | — | — |
| `tianyi` | 天翼云盘 | — | — |
| `caiyun` | 中国移动云盘 | — | — |
| `lanzou` | 蓝奏云 | — | — |
| `guangya` | 光鸭云盘 | — | — |

## Supported Categories (`category`)

`影视剧集`, `电影`, `动漫`, `短剧`, `综艺`, `广播剧`, `音乐音频`, `学习资料`, `软件工具`, `图书文档`

## Tool Parameter Matrix (8 Tools)

### 1. `search_resources` (Anonymous / `search:read`)
| Parameter | Type | Notes |
| :--- | :--- | :--- |
| `query` | `string` | Natural search keyword (optional if an ID is supplied) |
| `platform` | `string` | Comma-separated platform codes above |
| `category` | `string` | Exact category string above |
| `resolution` | `enum` | `4K`, `1080P`, `720P` |
| `ext` | `string` | Comma-separated extensions, e.g. `flac,epub,mkv` |
| `sort` | `enum` | `relevance`, `quality` (recommended), `time`, `size` |
| `within` | `enum` | `24h`, `7d`, `30d`, `365d` |
| `scope` | `enum` | `share` (compact default), `all`, `file`, `work` |
| `compact` | `boolean` | Default `true`: strips UI noise, adds `size_human`, `page_url`, and inline `jump_url` (when key has `share:fetch`) |
| `douban_id` | `string` | Numeric Douban subject ID (e.g. `1292052`) |
| `tmdb_id` | `string` | Typed TMDB ID (e.g. `movie:27205` or `tv:1399`) |
| `imdb_id` | `string` | IMDb ID (e.g. `tt1375666`) |
| `bgm_id` | `string` | Bangumi subject ID |
| `entity_id` | `string` | PanOS canonical `work_key` (e.g. `ent_an_...`) |
| `limit` | `integer` | `1` to `30` (default `5` in compact mode) |

### 2. `resolve_catalog_entity` (Anonymous / `search:read`)
Parameters: `q` (title query), `category`, `douban_id`, `tmdb_id`, `imdb_id`, `bgm_id`, `entity_id`.

### 3. `inspect_share_tree` (Anonymous / `search:read`)
Parameters: `hsid` (required), `limit` (`1`–`200`, default `40`), `compact` (default `true`) — returns inner directory tree and physical authenticity metrics.

### 4. `unlock_share_link` (Requires `share:fetch`)
Parameters: `hsid` (required) — returns real-time verified canonical share URL, `jump_url`, and 4-char passcode. Skip if `search_resources` already returned `jump_url`.

### 5. `list_cloud_accounts` (Requires `cloud:transfer` or `relay:write`)
Parameters: `{}` — returns masked list of all bound personal drives (Quark/Baidu/UC/115/Aliyun), `auth_healthy`, `default_dir_name`, `supports_transfer`, `supports_relay`, `transfer_used_today`, `transfer_daily_limit`, and `console_url`.

### 6. `quick_save_to_cloud` (Requires `search:read` + `cloud:transfer` or `relay:write`)
1-RTT search-and-save fast path for requests like "找复联5存我夸克里". Searches target (or bound online) netdisk, auto-saves immediately ONLY on a single high-confidence unambiguous hit (`status: "saved"` with pre-formatted 2-line `receipt` and inline `jump_url` when `share:fetch` is present), and degrades cleanly to `status: "needs_confirmation"` with top-5 compact candidates when multiple distinct works/versions match (0 transfer quota spent).

Parameters: `query` (or `douban_id`/`tmdb_id`/`imdb_id`/`bgm_id`/`entity_id`), optional `platform`, `resolution`, `category`, `ext`, `account_id`, `target_dir_id`, `target_dir_name`, `clean_scrape`, `use_credits`.

### 7. `save_share_to_cloud` (Requires `cloud:transfer` or `relay:write`)
Directly saves a resource by `hsid` into the caller's own bound netdisk (Quark/Baidu/UC/115/Aliyun). Free tier supports 3 saves/day.

| Parameter | Type | Notes |
| :--- | :--- | :--- |
| `hsid` | `string` | Required PanOS share HSID from `search_resources` |
| `account_id` | `integer` | Optional bound cloud account ID (defaults to primary account for platform) |
| `target_dir_id` | `string` | Optional target folder ID |
| `target_dir_name` | `string` | Optional display name for target folder |
| `clean_scrape` | `boolean` | Optional ad-stripping & scrape-grade rename toggle (Pro+ default `true`) |
| `use_credits` | `boolean` | Optional for Free users when daily free quota is exhausted |

### 8. `relay_share_link` (Requires `relay:write`)
Parameters: `hsid` or `url`, optional `pwd` (4-char passcode), `account_id`, `period_days` (`0`, `1`, `7`, `30`), `share_private`, `reuse`, `auto_cleanup_policy` (`none`, `on_expire`, `after_hours`), `auto_cleanup_hours` (`1`–`720`).

## Interpreting Key Compact Response Fields

- `hsid`: Unique share identifier → public page `page_url` (`https://pansu.cc/s/<hsid>`).
- `platform_name`: Chinese display label (e.g. `夸克网盘`).
- `size_human`: Human-readable total size (e.g. `68.4 GB`).
- `jump_url`: Direct share link with passcode pre-filled (present only when key has `share:fetch`).
- `work_key`: Canonical media entity ID → collection page `work_url` (`https://pansu.cc/e/<work_key>`).
- `quality_score`: Composite quality score (0–100).
- `verified_spec`: Physically verified video spec (e.g. `实测真4K`).
- `archive_warning`: `true` indicates encrypted or suspicious archive packaging — always warn the user.
- `ad_stripped_count`: Number of promotional/ad files or folders stripped during cleanliness inspection.
- `receipt`: Pre-formatted 2-line transfer receipt string returned by `save_share_to_cloud` and `quick_save_to_cloud`.
- `remaining_today` / `daily_limit`: Remaining personal cloud transfers today returned by `save_share_to_cloud` and `quick_save_to_cloud`.
