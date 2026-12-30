import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');
const SKILL_DIR = path.join(REPO_ROOT, 'skills', 'panos-search');
const SKILL_MD = path.join(SKILL_DIR, 'SKILL.md');
const SKILL_CLI = path.join(SKILL_DIR, 'scripts', 'panos.mjs');

function runCli(args, env) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [SKILL_CLI, ...args], { env, stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => { stdout += chunk.toString(); });
    child.stderr.on('data', (chunk) => { stderr += chunk.toString(); });
    child.on('error', reject);
    child.on('close', (status) => resolve({ status, stdout, stderr }));
  });
}

test('SKILL.md conforms to Agent Skills frontmatter and self-contained structure', () => {
  const raw = fs.readFileSync(SKILL_MD, 'utf8');
  const match = raw.match(/^---\n([\s\S]*?)\n---\n/);
  assert.ok(match, 'SKILL.md must start with YAML frontmatter');
  const fm = match[1];
  assert.match(fm, /^name:\s*panos-search\s*$/m, 'name must match folder name panos-search');
  assert.match(fm, /^description:/m, 'description is required');
  assert.ok(fs.existsSync(SKILL_CLI), 'bundled scripts/panos.mjs must exist');
  assert.ok(fs.existsSync(path.join(SKILL_DIR, 'references', 'mcp-tools.md')), 'references/mcp-tools.md must exist');
  assert.doesNotMatch(raw, /\.\.\/\.\.\//, 'SKILL.md must remain self-contained without parent-traversal paths');
  assert.match(raw, /quick_save_to_cloud/, 'SKILL.md should document 1-RTT quick save tool');
  assert.match(raw, /save_share_to_cloud/, 'SKILL.md should document personal cloud save tool');
  assert.match(raw, /回复「转存 1」/, 'SKILL.md should include fixed-format reply contract');
});

test('skill CLI supports all 8 tools (search, quick-save, resolve, tree, unlock, accounts, save, relay) and validation', async () => {
  const received = [];
  const server = http.createServer((req, res) => {
    let body = '';
    req.on('data', (chunk) => { body += chunk; });
    req.on('end', () => {
      const msg = JSON.parse(body);
      received.push({ auth: req.headers.authorization || '', msg });
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        jsonrpc: '2.0',
        id: msg.id,
        result: {
          content: [{ type: 'text', text: JSON.stringify({ tool: msg.params.name, args: msg.params.arguments }) }],
        },
      }));
    });
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseEnv = {
    ...process.env,
    PANOS_MCP_URL: `http://127.0.0.1:${port}/mcp`,
    PANOS_API_KEY: 'pk_test_skill_key',
  };

  try {
    const cases = [
      {
        args: ['search', '凡人修仙传', '--platform', 'quark,baidu', '--resolution', '4K', '--sort', 'quality', '--within', '7d', '--limit', '5'],
        tool: 'search_resources',
        check: (a) => assert.deepEqual(a, { query: '凡人修仙传', platform: 'quark,baidu', resolution: '4K', sort: 'quality', within: '7d', limit: 5 }),
      },
      {
        args: ['search', '--douban-id', '1292052'],
        tool: 'search_resources',
        check: (a) => assert.deepEqual(a, { douban_id: '1292052' }),
      },
      {
        args: ['resolve', '--q', '三体', '--category', '影视剧集'],
        tool: 'resolve_catalog_entity',
        check: (a) => assert.deepEqual(a, { q: '三体', category: '影视剧集' }),
      },
      {
        args: ['tree', 'JyPvX9Z0nn', '--limit', '20'],
        tool: 'inspect_share_tree',
        check: (a) => assert.deepEqual(a, { hsid: 'JyPvX9Z0nn', limit: 20 }),
      },
      {
        args: ['unlock', 'JyPvX9Z0nn'],
        tool: 'unlock_share_link',
        check: (a) => assert.deepEqual(a, { hsid: 'JyPvX9Z0nn' }),
      },
      {
        args: ['accounts'],
        tool: 'list_cloud_accounts',
        check: (a) => assert.deepEqual(a, {}),
      },
      {
        args: ['quick-save', '复联5', '--platform', 'quark', '--resolution', '1080P'],
        tool: 'quick_save_to_cloud',
        check: (a) => assert.deepEqual(a, { query: '复联5', platform: 'quark', resolution: '1080P' }),
      },
      {
        args: ['save', 'JyPvX9Z0nn', '--account-id', '9', '--clean-scrape'],
        tool: 'save_share_to_cloud',
        check: (a) => assert.deepEqual(a, { hsid: 'JyPvX9Z0nn', account_id: 9, clean_scrape: true }),
      },
      {
        args: ['relay', '--hsid', 'JyPvX9Z0nn', '--period-days', '7', '--cleanup', 'on_expire'],
        tool: 'relay_share_link',
        check: (a) => assert.deepEqual(a, { hsid: 'JyPvX9Z0nn', period_days: 7, auto_cleanup_policy: 'on_expire' }),
      },
    ];

    for (const c of cases) {
      const res = await runCli(c.args, baseEnv);
      assert.equal(res.status, 0, `${c.args.join(' ')} failed: ${res.stderr}`);
      const parsed = JSON.parse(res.stdout);
      assert.equal(parsed.tool, c.tool);
      c.check(parsed.args);
    }

    assert.equal(received.length, cases.length);
    for (const r of received) {
      assert.equal(r.auth, 'Bearer pk_test_skill_key');
    }

    // Invalid period-days fails fast with exit code 2 without hitting server
    const badRelay = await runCli(['relay', '--hsid', 'abc', '--period-days', '99'], baseEnv);
    assert.equal(badRelay.status, 2);
    assert.equal(received.length, cases.length);

    // Missing query and IDs fails fast with exit code 2
    const badSearch = await runCli(['search'], baseEnv);
    assert.equal(badSearch.status, 2);
  } finally {
    server.close();
  }
});
