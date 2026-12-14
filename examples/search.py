#!/usr/bin/env python3
"""Minimal zero-dependency Python 3 client for PanOS (盘枢) MCP & REST Search API."""

import json
import os
import sys
import urllib.parse
import urllib.request

BASE_URL = os.environ.get("PANOS_BASE_URL", "https://pansu.cc").rstrip("/")
API_KEY = os.environ.get("PANOS_API_KEY", "").strip()


def mcp_call(tool_name: str, arguments: dict) -> dict:
    headers = {"Content-Type": "application/json", "User-Agent": "panos-mcp-python-example/1.0"}
    if API_KEY:
        headers["Authorization"] = f"Bearer {API_KEY}"
    payload = {
        "jsonrpc": "2.0",
        "id": 1,
        "method": "tools/call",
        "params": {"name": tool_name, "arguments": arguments},
    }
    req = urllib.request.Request(
        f"{BASE_URL}/mcp",
        data=json.dumps(payload).encode("utf-8"),
        headers=headers,
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=15) as resp:
        return json.loads(resp.read().decode("utf-8"))


def rest_search(query: str, platform: str = "", page_size: int = 5) -> dict:
    params = {"q": query, "page_size": str(page_size)}
    if platform:
        params["platform"] = platform
    headers = {"User-Agent": "panos-mcp-python-example/1.0"}
    if API_KEY:
        headers["Authorization"] = f"Bearer {API_KEY}"
    url = f"{BASE_URL}/api/v1/search?{urllib.parse.urlencode(params)}"
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=15) as resp:
        return json.loads(resp.read().decode("utf-8"))


if __name__ == "__main__":
    kw = " ".join(sys.argv[1:]).strip() or "凡人修仙传"
    print(f"=== MCP tools/call search_resources({kw!r}) ===")
    mcp_res = mcp_call("search_resources", {"query": kw, "limit": 5})
    content = (mcp_res.get("result") or {}).get("content") or []
    print(content[0].get("text", "") if content else json.dumps(mcp_res, ensure_ascii=False, indent=2))
