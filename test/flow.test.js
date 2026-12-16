import { test, before, after } from 'node:test';
import assert from 'node:assert';
import { server } from '../server.js';

let base;
before(async () => { await new Promise(r => server.listen(0, r)); base = `http://localhost:${server.address().port}`; });
after(() => server.close());
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64');

test('unpaid request returns 402 with PAYMENT-REQUIRED quote', async () => {
  const r = await fetch(`${base}/api/nav-gap?symbol=TSLA`);
  assert.equal(r.status, 402);
  const q = JSON.parse(Buffer.from(r.headers.get('payment-required'), 'base64').toString());
  assert.equal(q.x402Version, 2);
  assert.equal(q.accepts[0].scheme, 'exact');
  assert.equal(q.accepts[0].amount, '10000');
});

test('paid retry returns analysis + simulated receipt; replay rejected', async () => {
  const r1 = await fetch(`${base}/api/nav-gap?symbol=AAPL`);
  const terms = JSON.parse(Buffer.from(r1.headers.get('payment-required'), 'base64').toString()).accepts[0];
  const payload = { x402Version: 2, accepted: terms, payload: { signature: '0xDEMO', authorization: { from: '0x1111111111111111111111111111111111111111', to: terms.payTo, value: terms.amount, validAfter: '0', validBefore: String(Math.floor(Date.now()/1000)+300), nonce: 'test-nonce-1' } } };
  const r2 = await fetch(`${base}/api/nav-gap?symbol=AAPL`, { headers: { 'PAYMENT-SIGNATURE': b64(payload) } });
  assert.equal(r2.status, 200);
  const body = await r2.json();
  assert.equal(body.symbol, 'AAPL');
  const receipt = JSON.parse(Buffer.from(r2.headers.get('payment-response'), 'base64').toString());
  assert.equal(receipt.success, true);
  assert.equal(receipt.simulated, true);
  const r3 = await fetch(`${base}/api/nav-gap?symbol=AAPL`, { headers: { 'PAYMENT-SIGNATURE': b64(payload) } });
  assert.equal(r3.status, 402); // nonce replay
});
