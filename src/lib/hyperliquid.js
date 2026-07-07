// Hyperliquid market data integration

const HL_API = 'https://api.hyperliquid.xyz/info'
const HL_WS = 'wss://api.hyperliquid.xyz/ws'

// Map our tickers to Hyperliquid coin names
const TICKER_TO_HL_COIN = {
  'MU-USDC': 'MU',
  'SMSN-USDC': 'SMSN',
  'SKHX-USDC': 'SKHX',
}

// All Hyperliquid perpetual markets for reference
export async function fetchMetaAndAssetCtxs() {
  try {
    const res = await fetch(HL_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'metaAndAssetCtxs' }),
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return await res.json()
  } catch (err) {
    console.warn('metaAndAssetCtxs failed:', err.message)
    return null
  }
}

export async function fetchCandleSnapshot(coin, interval = '1h', startTime, endTime) {
  try {
    const body = {
      type: 'candleSnapshot',
      req: {
        coin,
        interval,
        startTime: startTime || Date.now() - 7 * 24 * 60 * 60 * 1000,
        endTime: endTime || Date.now(),
      },
    }
    const res = await fetch(HL_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return await res.json()
  } catch (err) {
    console.warn('candleSnapshot failed:', err.message)
    return null
  }
}

export async function fetchL2Book(coin) {
  try {
    const res = await fetch(HL_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'l2Book', coin }),
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return await res.json()
  } catch (err) {
    console.warn('l2Book failed:', err.message)
    return null
  }
}

export function createHyperliquidWebSocket(onMessage, onStatusChange) {
  let ws = null
  let reconnectTimer = null
  let heartbeatTimer = null
  let isDestroyed = false

  function connect() {
    if (isDestroyed) return
    onStatusChange('connecting')

    try {
      ws = new WebSocket(HL_WS)

      ws.onopen = () => {
        if (isDestroyed) { ws.close(); return }
        onStatusChange('connected')
        // Subscribe to all perps
        ws.send(JSON.stringify({
          method: 'subscribe',
          subscription: { type: 'allMids' },
        }))
        // Subscribe to MU specifically (most liquid of the three)
        ws.send(JSON.stringify({
          method: 'subscribe',
          subscription: { type: 'trades', coin: 'MU' },
        }))
        // Heartbeat
        heartbeatTimer = setInterval(() => {
          if (ws?.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ method: 'ping' }))
          }
        }, 30000)
      }

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data)
          onMessage(data)
        } catch { /* ignore malformed */ }
      }

      ws.onerror = (err) => {
        console.warn('WS error:', err)
      }

      ws.onclose = () => {
        clearInterval(heartbeatTimer)
        if (!isDestroyed) {
          onStatusChange('disconnected')
          reconnectTimer = setTimeout(connect, 3000)
        }
      }
    } catch (err) {
      console.warn('WS connect failed:', err)
      onStatusChange('disconnected')
      if (!isDestroyed) {
        reconnectTimer = setTimeout(connect, 5000)
      }
    }
  }

  connect()

  return {
    subscribe(coin) {
      if (ws?.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({
          method: 'subscribe',
          subscription: { type: 'trades', coin },
        }))
        ws.send(JSON.stringify({
          method: 'subscribe',
          subscription: { type: 'l2Book', coin },
        }))
      }
    },
    destroy() {
      isDestroyed = true
      clearTimeout(reconnectTimer)
      clearInterval(heartbeatTimer)
      ws?.close()
    }
  }
}

// Parse market data from metaAndAssetCtxs response
export function parseMarketData(metaCtx, hipTicker) {
  if (!metaCtx || !Array.isArray(metaCtx)) return null

  const [meta, assetCtxs] = metaCtx
  if (!meta?.universe || !assetCtxs) return null

  const coin = TICKER_TO_HL_COIN[hipTicker.replace('xyz:', '')]
  if (!coin) return null

  const idx = meta.universe.findIndex(u => u.name === coin)
  if (idx === -1) return null

  const ctx = assetCtxs[idx]
  if (!ctx) return null

  return {
    coin,
    markPx: parseFloat(ctx.markPx) || 0,
    midPx: parseFloat(ctx.midPx) || 0,
    funding: parseFloat(ctx.funding) || 0,
    openInterest: parseFloat(ctx.openInterest) || 0,
    prevDayPx: parseFloat(ctx.prevDayPx) || 0,
    dayNtlVlm: parseFloat(ctx.dayNtlVlm) || 0,
    premium: parseFloat(ctx.premium) || 0,
  }
}

// Calculate order book metrics
export function parseL2Book(bookData) {
  if (!bookData?.levels) return null

  const [bids, asks] = bookData.levels
  if (!bids?.length || !asks?.length) return null

  const topBid = parseFloat(bids[0]?.[0]?.px || 0)
  const topAsk = parseFloat(asks[0]?.[0]?.px || 0)
  const spread = topAsk - topBid
  const spreadPct = topBid > 0 ? (spread / topBid) * 100 : 0

  // Liquidity: top 5 levels each side
  const bidLiquidity = bids.slice(0, 5).reduce((sum, level) => {
    return sum + level.reduce((s, entry) => s + parseFloat(entry.px) * parseFloat(entry.sz), 0)
  }, 0)

  const askLiquidity = asks.slice(0, 5).reduce((sum, level) => {
    return sum + level.reduce((s, entry) => s + parseFloat(entry.px) * parseFloat(entry.sz), 0)
  }, 0)

  const totalLiquidity = bidLiquidity + askLiquidity
  const skew = totalLiquidity > 0 ? (bidLiquidity - askLiquidity) / totalLiquidity : 0

  return {
    topBid,
    topAsk,
    spread,
    spreadPct,
    bidLiquidity,
    askLiquidity,
    totalLiquidity,
    skew, // positive = more bids (bullish), negative = more asks (bearish)
    bids: bids.slice(0, 8),
    asks: asks.slice(0, 8),
  }
}

export { TICKER_TO_HL_COIN }
