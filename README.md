# ExitLab

[Open the simulator](https://exitlab-solana.speckledcart2.chatgpt.site) · [Watch the 57-second walkthrough](https://www.youtube.com/watch?v=ROzdu5WTk3o)

**How much of a Solana position could you sell in a day if volume fell by 60%?** ExitLab tests a hypothetical sale against actual hourly pool activity. It shows cash received separately from the last quoted value of tokens still in hand.

Built for the December 2026 Long Tail Trading & Financial Markets track. This is a new simulator. It uses no trading bot code, wallet permissions or live orders.

![JUP exit stress test showing the full-volume and reduced-volume sales paths](images/stress.png)

## Reproduce the example

Open `index.html` directly in a modern browser, or run `python3 -m http.server 8000` in this folder and visit http://localhost:8000. No build, account, API key or dependency installation. Run `node test.cjs` with Node 22+ to check the arithmetic, conservation of tokens, and the rendered scenarios.

1. Leave the defaults at $8,000 of JUP on Meteora, 24 hours, 2% participation, 60% less volume and 50 basis points of costs. The bundled December 14 snapshot gives 61.6% sold and $5,018 in net proceeds. Without the volume cut, the model finishes in nine hours.
2. Select **Weakest window**. Only 52.3% sells. Click or drag the colored strip to change start time. Arrow keys also work.
3. Select **Latest**, then **Test size**. At $5,470, the model finished in 282 of 313 historical windows. The latest one still fell short. Open **View fill ledger** to inspect sales or **Export CSV** for unrounded calculation inputs and results.
4. Compare BONK on Orca or SOL on Raydium CLMM. Change the horizon to compare six hours with two days. At a 100% volume cut, proceeds should be zero.

![Lowest capacity period in the same sample](images/weak.png)

## How CoinGecko API is used

Data by [CoinGecko API](https://www.coingecko.com/en/api). The public [GeckoTerminal pool OHLCV endpoint](https://docs.coingecko.com/demo/reference/pool-ohlcv-contract-address) supplies base-token USD prices and pool USD volume. [CoinGecko SOL market history](https://docs.coingecko.com/demo/reference/coins-id-market-chart) supplies the opportunity-cost benchmark. Each endpoint is linked from **Data & model**. The SOL comparison is cash plus residual inventory value minus the ending value of the same starting dollars in SOL. Only reference observations at or before the relevant boundary are used.

`snapshot.js` contains a dated fallback with the actual pool responses and reference series. **Refresh data** requests the three pools and SOL/USD from the browser, validates coverage, pool token identities and hourly continuity, then replaces the in-memory dataset together. Rate limits, blocked browser requests or stale data leave the previous dataset intact. Reload the page to restore the example. A pool's last available closed hour can differ from another's.

## How Solana is used

Each test uses a specific onchain pool on Solana. It does not aggregate turnover across venues. Links open the pools so you can check the mint pair and source.

| Base / quote | Venue | Pool address |
|---|---|---|
| JUP / SOL | Meteora | [C8Gr6AUuq9hEdSYJzoEpNcdjpojPZwqG5MtQbeouNNwg](https://www.geckoterminal.com/solana/pools/C8Gr6AUuq9hEdSYJzoEpNcdjpojPZwqG5MtQbeouNNwg) |
| BONK / SOL | Orca | [5zpyutJu9ee6jFymDGoK7F6S5Kczqtc9FomP3ueKuyA9](https://www.geckoterminal.com/solana/pools/5zpyutJu9ee6jFymDGoK7F6S5Kczqtc9FomP3ueKuyA9) |
| SOL / USDC | Raydium CLMM | [8sLbNZoA1cfnvMJLPfp98ZLAnFSYCFApfJKMbiXNLwxj](https://www.geckoterminal.com/solana/pools/8sLbNZoA1cfnvMJLPfp98ZLAnFSYCFApfJKMbiXNLwxj) |

## Audit the calculations

Starting tokens equal starting USD divided by the first open. For each completed hour, with participation and shock expressed as fractions, the model computes

```
capacity_tokens = volume_usd × participation × (1 − shock) / close_usd
sold_tokens     = min(remaining_tokens, capacity_tokens)
net_cash_added  = sold_tokens × close_usd × (1 − cost_bps / 10000)
residual_mark   = ending_tokens × final_close_usd
```

For each possible start, sum hourly token capacity and multiply by the first open. Sort these dollar capacities ascending and take zero-based index floor(0.1 × window count), rounded down to whole dollars. At least 90% of these overlapping historical windows could accommodate that amount under the model. The window set and that retrospective size use hindsight. Neither is a forecast or trading signal.

![Applying the historical capacity estimate](images/sized.png)

**Limits.** Pool turnover includes both sides. OHLCV cannot identify executable bids. Lowering volume leaves the observed price path unchanged. Cost is a user assumption covering fees and slippage, with no route simulation, gas, MEV, failed transactions or dynamic impact. The close is an accounting convention. The selected pools illustrate three venues and do not represent every Solana token.
