// StockLens Agent API — x402 payment-flow demo (testnet / simulated settlement)
// Zero dependencies. Implements x402 v2 HTTP transport shape:
//   1. GET /api/nav-gap?symbol=TSLA        -> 402 + PAYMENT-REQUIRED (base64 JSON)
//   2. GET same + PAYMENT-SIGNATURE header -> verify -> 200 + PAYMENT-RESPONSE
// Settlement here is SIMULATED (mock facilitator, no chain, no real funds).
// Production swap: replace mockFacilitator with a real x402 facilitator
// (POST /verify, POST /settle) on GOAT Network and a real payTo wallet.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { createHash, randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const PORT = process.env.PORT || 4021;
const PRICE_ATOMIC = '10000'; // 0.01 USDC (6 decimals) per query
const NETWORK = process.env.X402_NETWORK || 'eip155:48816'; // GOAT testnet-style CAIP-2 placeholder, demo only
const ASSET = process.env.X402_ASSET || 'USDC';
const PAY_TO = process.env.X402_PAY_TO || '0x000000000000000000000000000000000000dEaD'; // demo placeholder, replace before production

const b64 = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64');
const unb64 = (s) => JSON.parse(Buffer.from(s, 'base64').toString('utf8'));

function paymentRequired(resource) {
  return {
    x402Version: 2,
    error: 'Payment required',
    resource: { url: resource, description: 'StockLens NAV-gap analysis (demo)', mimeType: 'application/json' },
    accepts: [{
      scheme: 'exact',
      network: NETWORK,
      amount: PRICE_ATOMIC,
      asset: ASSET,
      payTo: PAY_TO,
      maxTimeoutSeconds: 60,
      extra: { name: 'USD Coin', version: '2', demo: true, settlement: 'simulated-testnet' },
    }],
  };
}

// Mock facilitator: validates payload shape only. Never moves funds.
const seenNonces = new Set();
function mockFacilitatorVerify(payload, requirements) {
  const a = payload?.accepted;
  const auth = payload?.payload?.authorization;
  if (!a || !auth) return { isValid: false, invalidReason: 'malformed payload' };
  if (a.scheme !== 'exact' || a.network !== requirements.network) return { isValid: false, invalidReason: 'scheme/network mismatch' };
  if (auth.value !== requirements.amount) return { isValid: false, invalidReason: 'amount mismatch' };
  if (auth.to !== requirements.payTo) return { isValid: false, invalidReason: 'payTo mismatch' };
  if (Number(auth.validBefore) < Math.floor(Date.now() / 1000)) return { isValid: false, invalidReason: 'authorization expired' };
  if (seenNonces.has(auth.nonce)) return { isValid: false, invalidReason: 'nonce replay' };
  seenNonces.add(auth.nonce);
  return { isValid: true, payer: auth.from };
}
function mockFacilitatorSettle(payload) {
  const tx = '0x' + createHash('sha256').update(JSON.stringify(payload) + randomUUID()).digest('hex');
  return { success: true, transaction: tx, network: NETWORK, payer: payload.payload.authorization.from, simulated: true };
}

// Demo analysis payload — illustrative figures, clearly labelled.
function navGap(symbol) {
  return {
    symbol, demo: true,
    note: 'Illustrative demo data. Live StockLens briefings: https://stocklens-base.pages.dev',
    tokenisedPrice: 248.10, underlyingClose: 251.44, navGapPct: -1.33,
    signal: 'tokenised trading at a discount to underlying close',
    generatedAt: new Date().toISOString(),
  };
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const json = (code, obj, headers = {}) => {
    res.writeHead(code, { 'Content-Type': 'application/json', ...headers });
    res.end(JSON.stringify(obj, null, 2));
  };

  if (url.pathname === '/') {
    const html = await readFile(path.join(path.dirname(fileURLToPath(import.meta.url)), 'public/index.html'), 'utf8');
    res.writeHead(200, { 'Content-Type': 'text/html' }); return res.end(html);
  }
  if (url.pathname === '/health') return json(200, { ok: true, service: 'stocklens-x402-demo', settlement: 'simulated-testnet' });

  if (url.pathname === '/api/nav-gap') {
    const symbol = (url.searchParams.get('symbol') || 'TSLA').toUpperCase();
    const requirements = paymentRequired(url.pathname + url.search);
    const sig = req.headers['payment-signature'];
    if (!sig) {
      return json(402, requirements, { 'PAYMENT-REQUIRED': b64(requirements) });
    }
    let payload;
    try { payload = unb64(sig); } catch { return json(400, { error: 'PAYMENT-SIGNATURE is not base64 JSON' }); }
    const verdict = mockFacilitatorVerify(payload, requirements.accepts[0]);
    if (!verdict.isValid) return json(402, { ...requirements, error: verdict.invalidReason }, { 'PAYMENT-REQUIRED': b64(requirements) });
    const receipt = mockFacilitatorSettle(payload);
    return json(200, navGap(symbol), { 'PAYMENT-RESPONSE': b64(receipt) });
  }
  return json(404, { error: 'not found', routes: ['/', '/health', '/api/nav-gap?symbol=TSLA'] });
});

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  server.listen(PORT, () => console.log(`StockLens x402 demo on http://localhost:${PORT} (simulated settlement, no real funds)`));
}
export { server, paymentRequired, mockFacilitatorVerify };
