import { describe, it, expect } from 'vitest';
import { build } from '../src/app';

describe('health', () => {
  it('returns 200', async () => {
    const app = await build();
    const res = await app.inject({ method: 'GET', url: '/healthz' });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body).toEqual({ status: 'ok' });
    await app.close();
  });
});
