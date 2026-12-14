import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BIN = path.resolve(__dirname, '../bin/panos-mcp.mjs');

function startMockMCPServer() {
  const received = [];
  const server = http.createServer((req, res) => {
    let raw = '';
    req.on('data', (chunk) => { raw += chunk; });
    req.on('end', () => {
      const body = JSON.parse(raw);
      received.push({ headers: req.headers, body });
      if (body.method === 'notifications/initialized') {
        res.writeHead(202);
        res.end();
        return;
      }
      if (body.method === 'initialize') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          jsonrpc: '2.0',
          id: body.id,
          result: { protocolVersion: '2025-03-26', capabilities: { tools: {} }, serverInfo: { name: 'panos-mcp', version: '3.7.0' } },
        }));
        return;
      }
      if (body.method === 'tools/list') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          jsonrpc: '2.0',
          id: body.id,
          result: { tools: [{ name: 'search_resources' }] },
        }));
        return;
      }
      if (body.method === 'tools/call') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          jsonrpc: '2.0',
          id: body.id,
          result: { content: [{ type: 'text', text: `mock-hit:${body.params?.arguments?.query || ''}` }] },
        }));
        return;
      }
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: { message: 'boom' } }));
    });
  });

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, url: `http://127.0.0.1:${addr.port}/mcp`, received });
    });
  });
}

test('stdio bridge forwards JSON-RPC, auth header, notifications, and error handling', async () => {
  const mock = await startMockMCPServer();
  try {
    const child = spawn(process.execPath, [BIN], {
      env: { ...process.env, PANOS_MCP_URL: mock.url, PANOS_API_KEY: 'pk_live_test_123' },
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    const lines = [
      JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} }),
      JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized', params: {} }),
      JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} }),
      'not-valid-json',
      JSON.stringify({ jsonrpc: '2.0', id: 3, method: 'unknown/fail', params: {} }),
    ];
    child.stdin.write(lines.join('\n') + '\n');
    child.stdin.end();

    let stdout = '';
    child.stdout.on('data', (d) => { stdout += d.toString(); });
    const code = await new Promise((resolve) => child.once('close', resolve));
    assert.equal(code, 0);

    const responses = stdout.trim().split('\n').map((l) => JSON.parse(l));
    // Expect exactly 4 responses: id=1, id=2, parse error (-32700), http 500 (-32000).
    // notifications/initialized MUST NOT emit a response.
    assert.equal(responses.length, 4);
    assert.equal(responses[0].id, 1);
    assert.equal(responses[0].result.serverInfo.name, 'panos-mcp');
    assert.equal(responses[1].id, 2);
    assert.equal(responses[1].result.tools[0].name, 'search_resources');
    assert.equal(responses[2].error.code, -32700);
    assert.equal(responses[3].id, 3);
    assert.equal(responses[3].error.code, -32000);
    assert.match(responses[3].error.message, /HTTP 500: boom/);

    // Bearer API key header forwarded properly
    assert.equal(mock.received[0].headers.authorization, 'Bearer pk_live_test_123');
  } finally {
    mock.server.close();
  }
});

test('CLI --search invokes search_resources tool and prints text', async () => {
  const mock = await startMockMCPServer();
  try {
    const child = spawn(process.execPath, [BIN, '--search', '凡人修仙传', '--platform', 'quark'], {
      env: { ...process.env, PANOS_MCP_URL: mock.url },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    child.stdout.on('data', (d) => { stdout += d.toString(); });
    const code = await new Promise((resolve) => child.once('close', resolve));
    assert.equal(code, 0);
    assert.equal(stdout.trim(), 'mock-hit:凡人修仙传');
    assert.equal(mock.received[0].body.params.arguments.platform, 'quark');
  } finally {
    mock.server.close();
  }
});
