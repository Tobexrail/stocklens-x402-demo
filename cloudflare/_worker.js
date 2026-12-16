// Cloudflare Pages advanced-mode worker: same x402 demo API + static page.
// Simulated settlement only — no real funds. See ../README.md.
const PRICE = '10000', NETWORK = 'eip155:48816', ASSET = 'USDC';
const PAY_TO = '0x000000000000000000000000000000000000dEaD';
const b64 = o => btoa(JSON.stringify(o));
const seen = new Set();

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname !== '/api/nav-gap') return env.ASSETS.fetch(req);
    const symbol = (url.searchParams.get('symbol') || 'TSLA').toUpperCase();
    const requirements = {
      x402Version: 2, error: 'Payment required',
      resource: { url: url.pathname + url.search, description: 'StockLens NAV-gap analysis (demo)', mimeType: 'application/json' },
      accepts: [{ scheme: 'exact', network: NETWORK, amount: PRICE, asset: ASSET, payTo: PAY_TO, maxTimeoutSeconds: 60, extra: { demo: true, settlement: 'simulated-testnet' } }],
    };
    const json = (code, obj, headers = {}) => new Response(JSON.stringify(obj, null, 2), { status: code, headers: { 'Content-Type': 'application/json', ...headers } });
    const sig = req.headers.get('PAYMENT-SIGNATURE');
    if (!sig) return json(402, requirements, { 'PAYMENT-REQUIRED': b64(requirements) });
    let payload; try { payload = JSON.parse(atob(sig)); } catch { return json(400, { error: 'bad PAYMENT-SIGNATURE' }); }
    const auth = payload?.payload?.authorization, a = payload?.accepted;
    const bad = !a || !auth || a.scheme !== 'exact' || a.network !== NETWORK || auth.value !== PRICE || auth.to !== PAY_TO
      || Number(auth.validBefore) < Math.floor(Date.now() / 1000) || seen.has(auth.nonce);
    if (bad) return json(402, { ...requirements, error: 'invalid or replayed payment' }, { 'PAYMENT-REQUIRED': b64(requirements) });
    seen.add(auth.nonce);
    const receipt = { success: true, transaction: '0x' + [...crypto.getRandomValues(new Uint8Array(32))].map(x => x.toString(16).padStart(2, '0')).join(''), network: NETWORK, payer: auth.from, simulated: true };
    return json(200, { symbol, demo: true, note: 'Illustrative demo data. Live: https://stocklens-base.pages.dev', tokenisedPrice: 248.10, underlyingClose: 251.44, navGapPct: -1.33, signal: 'tokenised trading at a discount to underlying close', generatedAt: new Date().toISOString() }, { 'PAYMENT-RESPONSE': b64(receipt) });
  },
};
