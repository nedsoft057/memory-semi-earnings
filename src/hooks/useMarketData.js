import { useState, useEffect, useRef, useCallback } from 'react'
import {
  fetchMetaAndAssetCtxs,
  fetchCandleSnapshot,
  fetchL2Book,
  createHyperliquidWebSocket,
  parseMarketData,
  parseL2Book,
} from '../lib/hyperliquid.js'

const COINS = ['MU', 'SMSN', 'SKHX']

const INITIAL_STATE = {
  MU: { price: 0, prevPrice: 0, pctChange24h: 0, volume24h: 0, openInterest: 0, funding: 0, spread: 0, spreadPct: 0, liquidity: 0, skew: 0, wsStatus: 'connecting', candles: [], book: null },
  SMSN: { price: 0, prevPrice: 0, pctChange24h: 0, volume24h: 0, openInterest: 0, funding: 0, spread: 0, spreadPct: 0, liquidity: 0, skew: 0, wsStatus: 'connecting', candles: [], book: null },
  SKHX: { price: 0, prevPrice: 0, pctChange24h: 0, volume24h: 0, openInterest: 0, funding: 0, spread: 0, spreadPct: 0, liquidity: 0, skew: 0, wsStatus: 'connecting', candles: [], book: null },
}

// Realistic base prices for mock data (USD)
const MOCK_PRICES = { MU: 98.45, SMSN: 54.20, SKHX: 186.30 }

function generateMockCandles(basePrice, count = 168) {
  const candles = []
  const now = Date.now()
  let price = basePrice * 0.85

  for (let i = count; i >= 0; i--) {
    const time = now - i * 60 * 60 * 1000
    const change = (Math.random() - 0.48) * basePrice * 0.025
    price = Math.max(price + change, basePrice * 0.5)
    const open = price
    const close = price + (Math.random() - 0.5) * basePrice * 0.01
    const high = Math.max(open, close) + Math.random() * basePrice * 0.008
    const low = Math.min(open, close) - Math.random() * basePrice * 0.008
    const volume = (Math.random() * 500000 + 100000)

    candles.push({
      time: Math.floor(time / 1000),
      open: parseFloat(open.toFixed(4)),
      high: parseFloat(high.toFixed(4)),
      low: parseFloat(low.toFixed(4)),
      close: parseFloat(close.toFixed(4)),
      volume: parseFloat(volume.toFixed(2)),
    })
    price = close
  }
  return candles
}

function generateMockBook(price) {
  const bids = []
  const asks = []
  for (let i = 0; i < 8; i++) {
    const bidPx = price * (1 - 0.0005 * (i + 1))
    const askPx = price * (1 + 0.0005 * (i + 1))
    bids.push([{ px: bidPx.toFixed(4), sz: (Math.random() * 50 + 5).toFixed(2) }])
    asks.push([{ px: askPx.toFixed(4), sz: (Math.random() * 50 + 5).toFixed(2) }])
  }
  return { levels: [bids, asks] }
}

export function useMarketData() {
  const [markets, setMarkets] = useState(INITIAL_STATE)
  const [wsStatus, setWsStatus] = useState('connecting')
  const [allMids, setAllMids] = useState({})
  const wsRef = useRef(null)
  const priceRef = useRef({})
  const mockIntervalRef = useRef(null)

  const updateMarket = useCallback((coin, updates) => {
    setMarkets(prev => ({
      ...prev,
      [coin]: { ...prev[coin], ...updates }
    }))
  }, [])

  // Initialize with real or mock data
  useEffect(() => {
    async function init() {
      // Load candles for all coins
      for (const coin of COINS) {
        const basePrice = MOCK_PRICES[coin]

        // Try real candle data
        const candles = await fetchCandleSnapshot(coin, '1h')
        if (candles && candles.length > 0) {
          const parsed = candles.map(c => ({
            time: Math.floor(c.t / 1000),
            open: parseFloat(c.o),
            high: parseFloat(c.h),
            low: parseFloat(c.l),
            close: parseFloat(c.c),
            volume: parseFloat(c.v),
          }))
          updateMarket(coin, { candles: parsed })
          priceRef.current[coin] = parsed[parsed.length - 1]?.close || basePrice
        } else {
          // Mock candles
          const mockCandles = generateMockCandles(basePrice)
          updateMarket(coin, {
            candles: mockCandles,
            price: basePrice,
            prevPrice: basePrice,
          })
          priceRef.current[coin] = basePrice
        }

        // Try real L2 book
        const book = await fetchL2Book(coin)
        if (book) {
          const parsed = parseL2Book(book)
          if (parsed) updateMarket(coin, { ...parsed, book: parsed })
        } else {
          const mockBook = parseL2Book(generateMockBook(MOCK_PRICES[coin]))
          if (mockBook) updateMarket(coin, { ...mockBook, book: mockBook })
        }
      }

      // Try real meta context
      const metaCtx = await fetchMetaAndAssetCtxs()
      if (metaCtx) {
        for (const coin of COINS) {
          const coinData = parseMarketData(metaCtx, `xyz:${coin}-USDC`)
          if (coinData && coinData.markPx > 0) {
            priceRef.current[coin] = coinData.markPx
            updateMarket(coin, {
              price: coinData.markPx,
              prevPrice: coinData.prevDayPx || coinData.markPx,
              pctChange24h: coinData.prevDayPx > 0
                ? ((coinData.markPx - coinData.prevDayPx) / coinData.prevDayPx) * 100
                : 0,
              volume24h: coinData.dayNtlVlm,
              openInterest: coinData.openInterest * coinData.markPx,
              funding: coinData.funding * 100 * 8760, // annualized
            })
          }
        }
      } else {
        // Mock context data
        const mockCtxData = {
          MU: { pctChange24h: 3.42, volume24h: 45000000, openInterest: 12000000, funding: 0.018 },
          SMSN: { pctChange24h: -1.15, volume24h: 8500000, openInterest: 3200000, funding: -0.005 },
          SKHX: { pctChange24h: 2.87, volume24h: 6200000, openInterest: 2800000, funding: 0.012 },
        }
        for (const [coin, data] of Object.entries(mockCtxData)) {
          updateMarket(coin, data)
        }
      }
    }

    init()
  }, [updateMarket])

  // WebSocket connection
  useEffect(() => {
    const ws = createHyperliquidWebSocket(
      (message) => {
        if (message.channel === 'allMids' && message.data?.mids) {
          const mids = message.data.mids
          setAllMids(mids)

          for (const coin of COINS) {
            if (mids[coin]) {
              const newPrice = parseFloat(mids[coin])
              if (!isNaN(newPrice) && newPrice > 0) {
                const oldPrice = priceRef.current[coin] || newPrice
                priceRef.current[coin] = newPrice
                updateMarket(coin, {
                  price: newPrice,
                  prevPrice: oldPrice,
                  wsStatus: 'connected',
                })
              }
            }
          }
        }

        if (message.channel === 'trades' && message.data) {
          const trades = Array.isArray(message.data) ? message.data : [message.data]
          const coin = trades[0]?.coin
          if (coin && COINS.includes(coin)) {
            const price = parseFloat(trades[0]?.px)
            if (!isNaN(price) && price > 0) {
              const oldPrice = priceRef.current[coin] || price
              priceRef.current[coin] = price
              updateMarket(coin, { price, prevPrice: oldPrice })
            }
          }
        }

        if (message.channel === 'l2Book' && message.data) {
          const coin = message.data.coin
          if (coin && COINS.includes(coin)) {
            const parsed = parseL2Book(message.data)
            if (parsed) {
              updateMarket(coin, { ...parsed, book: parsed })
            }
          }
        }
      },
      (status) => {
        setWsStatus(status)
        for (const coin of COINS) {
          updateMarket(coin, { wsStatus: status })
        }
      }
    )

    wsRef.current = ws
    COINS.forEach(coin => ws.subscribe(coin))

    return () => {
      ws.destroy()
    }
  }, [updateMarket])

  // Simulate live price movements when WS is mocked
  useEffect(() => {
    mockIntervalRef.current = setInterval(() => {
      for (const coin of COINS) {
        const base = MOCK_PRICES[coin]
        const currentPrice = priceRef.current[coin] || base
        const delta = (Math.random() - 0.5) * base * 0.002
        const newPrice = Math.max(currentPrice + delta, base * 0.5)
        priceRef.current[coin] = newPrice

        setMarkets(prev => {
          if (prev[coin]?.wsStatus !== 'connected') {
            return {
              ...prev,
              [coin]: {
                ...prev[coin],
                price: parseFloat(newPrice.toFixed(4)),
                prevPrice: currentPrice,
              }
            }
          }
          return prev
        })
      }
    }, 2000)

    return () => clearInterval(mockIntervalRef.current)
  }, [])

  return { markets, wsStatus, allMids }
}
