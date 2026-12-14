import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';

describe('API HTTP de Interés Simple', () => {
  it('responde health, presets, cálculos y sirve el build del frontend', async () => {
    const app = createApp();
    const server = await new Promise((resolve) => {
      const srv = app.listen(0, () => resolve(srv));
    });

    try {
      const { port } = server.address();
      const base = `http://127.0.0.1:${port}`;

      const health = await fetch(`${base}/api/health`).then((r) => r.json());
      assert.equal(health.ok, true);

      const presets = await fetch(`${base}/api/presets`).then((r) => r.json());
      assert.ok(Array.isArray(presets.exercises) && presets.exercises.length >= 10);

      const calc = await fetch(`${base}/api/calculate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target: 'F',
          principal: 500,
          ratePercent: 3,
          rateUnit: 'mensual',
          timeValue: 7,
          timeUnit: 'anual',
        }),
      }).then((r) => r.json());
      assert.equal(calc.futureAmount, 1760);

      const badReq = await fetch(`${base}/api/calculate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target: 'X' }),
      });
      assert.equal(badReq.status, 400);

      const htmlRes = await fetch(`${base}/`);
      assert.equal(htmlRes.status, 200);
      const html = await htmlRes.text();
      assert.ok(html.includes('<div id="root"></div>'));
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });
});
