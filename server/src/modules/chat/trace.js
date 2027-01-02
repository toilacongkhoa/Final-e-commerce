import { randomUUID } from 'node:crypto';
import { ZodError } from 'zod';

// Only operational metadata. Never serialize a prompt, raw result, profile or error object.
export function chatTrace(log) {
  const traceId = randomUUID();
  const start = performance.now();
  const steps = [];
  function step(event, { source, count, reason, stage } = {}) {
    const record = { event, elapsedMs: Math.round(performance.now() - start), source, count, stage };
    steps.push(record);
    const entry = { traceId, ...record, reason };
    if (reason) log?.warn(entry, 'chat.step');
    else log?.info(entry, 'chat.step');
  }
  return { traceId, steps, step };
}

export function failureReason(error) {
  if (error instanceof ZodError) return 'invalid_schema';
  if (error instanceof SyntaxError) return 'invalid_json';
  if (error?.name === 'AbortError') return 'timeout';
  if (['ENOENT', 'ECONNREFUSED'].includes(error?.code)) return 'bridge_offline';
  if (['invalid_product', 'timeout', 'busy', 'invalid_json', 'cli_error'].includes(error?.code)) return error.code;
  return 'provider_error';
}
