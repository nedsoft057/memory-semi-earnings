// GoldRush (Covalent) API integration for HIP-3 market resolution

const GOLDRUSH_API_BASE = 'https://api.covalenthq.com/v1'
const API_KEY = import.meta.env.VITE_GOLDRUSH_API_KEY

const FALLBACK_MARKETS = {
  Samsung: { hipTicker: 'xyz:SMSN-USDC', coin: 'SMSN', resolved: false },
  'SK Hynix': { hipTicker: 'xyz:SKHX-USDC', coin: 'SKHX', resolved: false },
  Micron: { hipTicker: 'xyz:MU-USDC', coin: 'MU', resolved: false },
}

// HIP-3 ticker mapping from known Hyperliquid perpetuals
const HIP3_KNOWN = {
  MU: { hipTicker: 'xyz:MU-USDC', name: 'Micron Technology' },
  SMSN: { hipTicker: 'xyz:SMSN-USDC', name: 'Samsung Electronics' },
  SKHX: { hipTicker: 'xyz:SKHX-USDC', name: 'SK Hynix' },
}

export async function resolveHIP3Markets() {
  if (!API_KEY) {
    console.info('No GoldRush API key - using fallback HIP-3 mappings')
    return FALLBACK_MARKETS
  }

  try {
    // Try to fetch HIP-3 markets from GoldRush
    const res = await fetch(
      `${GOLDRUSH_API_BASE}/networks/hyperliquid/tokens/`,
      {
        headers: {
          Authorization: `Bearer ${API_KEY}`,
          'Content-Type': 'application/json',
        },
      }
    )

    if (!res.ok) throw new Error(`GoldRush API ${res.status}`)

    const data = await res.json()
    const markets = {}

    if (data?.data?.items) {
      for (const item of data.data.items) {
        const symbol = item.contract_ticker_symbol?.toUpperCase()
        if (HIP3_KNOWN[symbol]) {
          markets[HIP3_KNOWN[symbol].name] = {
            hipTicker: `xyz:${symbol}-USDC`,
            coin: symbol,
            resolved: true,
            contractAddress: item.contract_address,
          }
        }
      }
    }

    // Fill in any not resolved with fallbacks
    for (const [company, fallback] of Object.entries(FALLBACK_MARKETS)) {
      if (!markets[company]) {
        markets[company] = { ...fallback, resolved: false }
      }
    }

    return markets
  } catch (err) {
    console.warn('GoldRush resolution failed, using fallbacks:', err.message)
    return FALLBACK_MARKETS
  }
}

export async function fetchGoldRushPortfolio(address) {
  if (!API_KEY || !address) return null
  try {
    const res = await fetch(
      `${GOLDRUSH_API_BASE}/networks/hyperliquid/address/${address}/portfolio_v2/`,
      {
        headers: { Authorization: `Bearer ${API_KEY}` },
      }
    )
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return await res.json()
  } catch (err) {
    console.warn('GoldRush portfolio fetch failed:', err.message)
    return null
  }
}

export { FALLBACK_MARKETS, HIP3_KNOWN }
