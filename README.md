# StockLens Agent API — x402 payment-flow demo

Minimal working demo for the GOAT AI Builder Grants application: other agents
pay per query (x402) for tokenised-stock NAV-gap analysis from StockLens.

**Honest scope:** this is a testnet-style demo with **simulated settlement**.
It implements the real x402 v2 HTTP transport shape (402 quote → signed
payload → verify → resource + receipt, nonce-replay protection) against a
mock facilitator. No chain transaction occurs and no real funds move.
Analysis figures are illustrative; live StockLens runs at
https://stocklens-base.pages.dev.

## Run
```bash
npm start          # server on :4021
npm run demo       # agent client: unpaid -> 402 -> paid -> 200 + receipt
npm test           # flow tests (2 passing)
```
Open http://localhost:4021 for the in-browser version of the same flow.

## Flow
1. `GET /api/nav-gap?symbol=TSLA` → `402` + `PAYMENT-REQUIRED` header
   (base64 JSON: scheme `exact`, 10000 atomic = 0.01 USDC, network, payTo).
2. Client retries with `PAYMENT-SIGNATURE` (base64 payment payload with
   EIP-3009-style authorization fields).
3. Server verifies (amount, payTo, expiry, nonce) → `200` analysis +
   `PAYMENT-RESPONSE` receipt header.

## Production path (grant milestones)
- M1: replace mock facilitator with a real x402 facilitator (`/verify`,
  `/settle`) on GOAT Network; real agent wallet signs EIP-3009 authorizations;
  live NAV-gap data behind the paywall.
- M2: ERC-8004 identity registration for the StockLens agent; ClawUp
  deployment; recorded end-to-end demo (agent pays → analysis returned).
- M3: public docs + first external agent integrations.

## Deploy (public demo page)
`cloudflare/` contains a Cloudflare Pages bundle (`index.html` + `_worker.js`
implementing the same API). Zip its contents and direct-upload as a new Pages
project (e.g. `stocklens-x402-demo`). Zip prepared alongside this repo:
`stocklens-x402-demo-cloudflare.zip`.

Builder: Toba Apanisile (Tobexrail), solo builder, Osogbo, Nigeria.
