// Demo agent client: request -> 402 quote -> sign (mock) -> retry -> analysis + receipt.
// In production the signature is a real EIP-3009 authorization from the agent wallet.
import { randomUUID } from 'node:crypto';

const BASE = process.env.BASE || 'http://localhost:4021';
const symbol = process.argv[2] || 'TSLA';
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64');

const first = await fetch(`${BASE}/api/nav-gap?symbol=${symbol}`);
console.log('1) unpaid request ->', first.status);
const quote = JSON.parse(Buffer.from(first.headers.get('payment-required'), 'base64').toString());
const terms = quote.accepts[0];
console.log('2) quote:', terms.scheme, terms.amount, terms.asset, 'on', terms.network, 'to', terms.payTo);

const payload = {
  x402Version: 2,
  accepted: terms,
  payload: {
    signature: '0xDEMO_SIGNATURE_NOT_A_REAL_WALLET_SIGNATURE',
    authorization: {
      from: '0x1111111111111111111111111111111111111111',
      to: terms.payTo, value: terms.amount,
      validAfter: '0', validBefore: String(Math.floor(Date.now() / 1000) + 300),
      nonce: randomUUID(),
    },
  },
};
const paid = await fetch(`${BASE}/api/nav-gap?symbol=${symbol}`, { headers: { 'PAYMENT-SIGNATURE': b64(payload) } });
console.log('3) paid retry ->', paid.status);
console.log('4) analysis:', await paid.text());
const receipt = JSON.parse(Buffer.from(paid.headers.get('payment-response'), 'base64').toString());
console.log('5) receipt:', receipt);
