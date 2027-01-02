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
  if (busy >= 2) return res.writeHead(503).end();
  busy++;
  try {
    const chunks = [];
    let bytes = 0;
    for await (const chunk of req) {
      bytes += chunk.length;
      if (bytes > 100 * 1024) return res.writeHead(413).end();
      chunks.push(chunk);
    }
    const output = await run(Buffer.concat(chunks).toString('utf8'));
    res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(output));
  } catch {
    console.warn('agy unavailable or invalid JSON');
    res.writeHead(502).end();
  } finally { busy--; }
}).listen(socket);
