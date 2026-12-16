# StockLens x402 demo — recording script (~90 seconds)

Goal: show an agent paying per query for NAV-gap analysis, end to end.
Honest framing on camera: simulated settlement, no real funds; production
milestone swaps in a real GOAT x402 facilitator.

## Setup (before recording)
- Terminal 1: `npm start` (server on :4021)
- Terminal 2: ready for `npm run demo`
- Browser tab: http://localhost:4021 (or the public demo page once deployed)
- Second tab: https://stocklens-base.pages.dev (live StockLens)

## Script
1. **Hook (0:00–0:10)** — "I'm Tobexrail. StockLens is a live agent that
   watches tokenised-stock prices drift from NAV. This demo shows other
   agents paying per query for that analysis, using x402."
   Show live StockLens tab briefly.
2. **Unpaid request (0:10–0:30)** — Browser: click "Request analysis
   (unpaid)". Point at the **402** response and the PAYMENT-REQUIRED quote:
   scheme `exact`, 0.01 USDC, payTo address. "No account, no API key —
   the price is in the HTTP response."
3. **Pay + retry (0:30–0:55)** — Click "Pay & retry". Show the signed
   PAYMENT-SIGNATURE payload being sent, then **200** with the NAV-gap
   analysis and the PAYMENT-RESPONSE receipt. Read the headline result.
4. **Terminal proof (0:55–1:15)** — Terminal 2: `npm run demo`. Narrate the
   same flow from an agent client: unpaid → 402 → paid → 200 + receipt.
   Then `npm test` — flow tests passing, including nonce-replay rejection.
5. **Honest scope + grant path (1:15–1:30)** — "Settlement here is
   simulated — no funds move. The grant milestones replace the mock
   facilitator with a real GOAT x402 facilitator, register the agent with
   ERC-8004 identity, and deploy via ClawUp."

## Capture checklist
- [ ] 402 quote visible and legible (zoom browser to 125%+)
- [ ] Receipt header/result visible after payment
- [ ] Tests passing on screen
- [ ] No keys, tokens or personal data on screen
- [ ] Upload unlisted/public, link it in the GOAT application
