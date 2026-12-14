# PanOS MCP Tools Reference

Live JSON-RPC 2.0 endpoint: `https://pansu.cc/mcp` (`protocolVersion: "2025-03-26"`).
Optional authentication header: `Authorization: Bearer <PANOS_API_KEY>` (keys issued at `https://pansu.cc/console`).

## Supported Platforms (`platform`)

Pass one or more comma-separated codes:

| Code | Cloud Drive |
| :--- | :--- |
| `quark` | 夸克网盘 (Quark) |
| `baidu` | 百度网盘 (Baidu Netdisk) |
| `aliyun` | 阿里云盘 (Aliyun Drive) |
| `uc` | UC 网盘 (UC Drive) |
| `xunlei` | 迅雷云盘 (Xunlei) |
| `115` | 115 网盘 |
| `123` | 123 云盘 |
| `tianyi` | 天翼云盘 |
| `caiyun` | 中国移动云盘 |
| `lanzou` | 蓝奏云 |
| `guangya` | 光鸭云盘 |

## Supported Categories (`category`)

`影视剧集`, `电影`, `动漫`, `短剧`, `综艺`, `广播剧`, `音乐音频`, `学习资料`, `软件工具`, `图书文档`

## Tool Parameter Matrix

### 1. `search_resources` (Anonymous / API Key)
| Parameter | Type | Notes |
| :--- | :--- | :--- |
| `query` | `string` | Natural search keyword (optional if an ID is supplied) |
| `platform` | `string` | Comma-separated platform codes above |
| `category` | `string` | Exact category string above |
| `resolution` | `enum` | `4K`, `1080P`, `720P` |
| `ext` | `string` | Comma-separated extensions, e.g. `flac,epub,mkv` |
| `scope` | `enum` | `all`, `share`, `file`, `work` |
| `douban_id` | `string` | Numeric Douban subject ID (e.g. `1292052`) |
| `tmdb_id` | `string` | Typed TMDB ID (e.g. `movie:27205` or `tv:1399`) |
| `imdb_id` | `string` | IMDb ID (e.g. `tt1375666`) |
| `bgm_id` | `string` | Bangumi subject ID |
| `entity_id` | `string` | PanOS canonical `work_key` (e.g. `ent_an_...`) |
| `limit` | `integer` | `1` to `30` |

### 2. `resolve_catalog_entity` (Anonymous / API Key)
Parameters: `q` (title query), `category`, `douban_id`, `tmdb_id`, `imdb_id`, `bgm_id`, `entity_id`.

### 3. `inspect_share_tree` (Anonymous / API Key)
Parameters: `hsid` (required) — returns full inner directory tree and physical authenticity metrics.

### 4. `unlock_share_link` (Requires `share:fetch` scope)
Parameters: `hsid` (required) — returns real-time verified canonical share URL and 4-char passcode.

### 5. `relay_share_link` (Requires `relay:write` scope)
Parameters: `hsid` or `url`, optional `pwd` (4-char passcode), `period_days` (`0`, `1`, `7`, `30`), `auto_cleanup_policy` (`none`, `on_expire`, `after_hours`).

## Interpreting Key Response Fields

- `hsid`: Unique 10-char share identifier → public page `https://pansu.cc/s/<hsid>`.
- `work_key`: Canonical media entity ID → collection page `https://pansu.cc/e/<work_key>`.
- `quality_score`: Composite quality score (0–100) reflecting resolution, authenticity, and cleanliness.
- `verified_spec`: Physically verified video spec (e.g. `实测真4K`) when inspected.
- `tree_status`: `full` means the complete inner file list is indexed and previewable via `inspect_share_tree`.
- `archive_warning`: `true` indicates encrypted or suspicious archive packaging — inform the user before recommending.
- `ad_stripped_count`: Number of promotional/ad files stripped during cleanliness inspection.
