import { it, expect, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { chatTrace } from '../src/modules/chat/trace.js';
import { analyze } from '../src/modules/chat/criteria.js';
import { advise } from '../src/modules/chat/chat.routes.js';

it('links the response to its steps and never returns the original question in the log', async () => {
  const app = request(createApp());
  const input = { question: 'Serum trace-private-data', sessionId: crypto.randomUUID() };
  const reply = await app.post('/api/chat').send(input).expect(200);
  expect(reply.headers['x-chat-trace-id']).toBe(reply.body.traceId);
  expect(reply.body.steps.map(s => s.event)).toEqual(['received', 'fallback', 'analysis_done', 'direct_reply', 'completed']);
  expect(JSON.stringify(reply.body.steps)).not.toContain('trace-private-data');
  const invalid = await app.post('/api/chat').send({}).expect(400);
  expect(invalid.headers['x-chat-trace-id']).toBeTruthy();
  expect(invalid.headers['x-chat-trace-id']).not.toBe(reply.body.traceId);
});

it('only logs safe operational fields on provider failures', async () => {
  const log = { info: vi.fn(), warn: vi.fn() };
  const trace = chatTrace(log);
  const secret = 'NEVER_LOG_THIS';
  const model = { generateContent: async () => { throw new Error(secret); } };
  await analyze({ question: secret }, model, trace);
  expect(log.warn).toHaveBeenCalledWith(expect.objectContaining({
    traceId: trace.traceId, stage: 'analysis', reason: 'provider_error', event: 'fallback',
  }), 'chat.step');
  const products = [{ id: 1, name: secret, brand: {}, category: {} }];
  await advise(secret, { products }, { generateContent: async () => ({
    response: { text: () => JSON.stringify({ reply: secret, recommendations: [{ productId: 2, reason: secret }] }) },
  }) }, trace);
  expect(log.warn).toHaveBeenCalledWith(expect.objectContaining({ reason: 'invalid_product' }), 'chat.step');
  expect(JSON.stringify([trace.steps, log.warn.mock.calls, log.info.mock.calls])).not.toContain(secret);
  expect(trace.steps.every(step => !('reason' in step))).toBe(true);
});
