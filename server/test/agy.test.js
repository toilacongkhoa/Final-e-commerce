import { createServer } from 'node:http';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { once } from 'node:events';
import { expect, it } from 'vitest';
import { env } from '../src/config/env.js';
import { analyze, emptyCriteria } from '../src/modules/chat/criteria.js';
import { advise } from '../src/modules/chat/chat.routes.js';

it('uses agy for both stages, validates product IDs and falls back when offline', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'glowlab-'));
  const saved = { AI_PROVIDER: env.AI_PROVIDER, AGY_SOCKET: env.AGY_SOCKET };
  env.AI_PROVIDER = 'agy';
  env.AGY_SOCKET = process.platform === 'win32'
    ? '\\\\.\\pipe\\' + basename(dir)
    : join(dir, 'agy.sock');
  const prompts = [];
  const criteria = { ...emptyCriteria, primaryNeed: 'serum', budgetKnown: true, maxPriceVnd: 499999 };
  const server = createServer(async (req, res) => {
    let prompt = '';
    req.setEncoding('utf8');
    for await (const chunk of req) prompt += chunk;
    prompts.push(prompt);
    res.end(JSON.stringify(prompts.length === 1
      ? { action: 'search', reply: '', criteria }
      : { reply: 'Có serum.', recommendations: [{ productId: prompts.length === 2 ? 6 : 999, reason: 'Đúng giá.' }] }));
  });
  try {
    server.listen(env.AGY_SOCKET);
    await once(server, 'listening');
    const question = 'Serum dưới 500k';
    const products = [{ id: 6, name: 'A', category: { name: 'Serum' }, brand: { name: 'B' }, price: 200000 }];
    expect(await analyze({ question })).toMatchObject({ source: 'agy', criteria });
    expect(await advise(question, { products, criteria })).toMatchObject({ source: 'agy', products: [{ id: 6 }] });
    expect(await advise(question, { products, criteria })).toMatchObject({ source: 'catalog' });
    expect(prompts[0]).toContain(question);
    expect(prompts[1]).toContain('"productId":6');
    expect(prompts.join('')).not.toContain(env.VNPAY_HASH_SECRET);
    await new Promise(resolve => server.close(resolve));
    expect(await analyze({ question })).toMatchObject({ source: 'catalog' });
  } finally {
    if (server.listening) server.close();
    Object.assign(env, saved);
    await rm(dir, { recursive: true, force: true });
  }
});
