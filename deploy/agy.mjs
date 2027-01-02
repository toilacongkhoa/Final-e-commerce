// Local-only bridge. The API container never receives the CLI session or a shell.
import { execFile } from 'node:child_process';
import { createServer } from 'node:http';
import { rmSync } from 'node:fs';
import { homedir } from 'node:os';

const home = homedir();
const socket = process.env.AGY_SOCKET;
const model = process.env.AGY_MODEL;
const settings = { permissions: { deny: [
  'command(*)', 'read_file(*)', 'write_file(*)', 'mcp(*)', 'read_url(*)', 'browser(*)',
] } };
const args = [
  '--no-server', '--disable-slash-commands', '--settings', JSON.stringify(settings),
  '--model', model, '--print-timeout', '32s',
  '--input-format', 'stream-json', '--output-format', 'stream-json', '-p', '',
];

function run(content) {
  return new Promise((resolve, reject) => {
    const child = execFile(home + '/.local/bin/agy', args, {
      env: { HOME: home, USER: process.env.USER, PATH: '/usr/local/bin:/usr/bin:/bin', LANG: 'C.UTF-8' },
      timeout: 36000, maxBuffer: 1024 * 1024, killSignal: 'SIGKILL',
    }, (error, stdout) => {
      if (error) return reject(error);
      try {
        const { result } = JSON.parse(stdout.trim().split('\n').at(-1));
        if (result?.status !== 'SUCCESS') throw new Error('agy failed');
        const raw = result.response.trim().replace(/^```(?:json)?\s*|\s*```$/gi, '');
        resolve(JSON.parse(raw));
      } catch (e) { reject(e); }
    });
    child.stdin.on('error', reject);
    child.stdin.end(JSON.stringify({ event: 'user', message: { content } }) + '\n');
  });
}

let busy = 0;
process.umask(0o077);
rmSync(socket, { force: true });
createServer(async (req, res) => {
  if (req.method !== 'POST' || req.url !== '/chat') return res.writeHead(404).end();
  const traceId = req.headers['x-chat-trace-id'];
  const stage = req.headers['x-chat-stage'];
  if (!/^[a-f0-9-]{36}$/.test(traceId) || !['analysis', 'answer'].includes(stage)) return res.writeHead(400).end();
  const start = performance.now();
  const log = (event, reason) => console.log(JSON.stringify({
    traceId, stage, event, model, elapsedMs: Math.round(performance.now() - start), reason,
  }));
  if (busy >= 2) {
    log('agy_failed', 'busy');
    return res.writeHead(503, { 'X-Agy-Error': 'busy' }).end();
  }
  busy++;
  try {
    const chunks = [];
    let bytes = 0;
    for await (const chunk of req) {
      bytes += chunk.length;
      if (bytes > 100 * 1024) return res.writeHead(413).end();
      chunks.push(chunk);
    }
    log('agy_started');
    const output = await run(Buffer.concat(chunks).toString('utf8'));
    log('agy_completed');
    res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(output));
  } catch (error) {
    const reason = error instanceof SyntaxError ? 'invalid_json'
      : error.killed || performance.now() - start >= 32000 ? 'timeout' : 'cli_error';
    log('agy_failed', reason);
    res.writeHead(502, { 'X-Agy-Error': reason }).end();
  } finally { busy--; }
}).listen(socket);
