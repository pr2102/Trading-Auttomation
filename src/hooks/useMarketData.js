import { useEffect, useMemo, useState } from 'react'

const basePrices = {
  XAUUSD: 2388.42,
  EURUSD: 1.0842,
  BTCUSD: 68420,
  NQ: 18742,
  ES: 5290,
  AAPL: 214.2,
}

const stooqSymbols = {
  XAUUSD: 'xauusd',
  EURUSD: 'eurusd',
  BTCUSD: 'btcusd',
}

const refreshMs = 1000

export function useMarketData(symbol) {
  const seed = basePrices[symbol] ?? 100
  const [tick, setTick] = useState(() => makeFallbackTick(symbol, seed))

  useEffect(() => {
    let cancelled = false
    const controller = new AbortController()

    async function loadQuote() {
      const liveQuote = await fetchStooqQuote(symbol, controller.signal)
      if (cancelled) return

      if (liveQuote) {
        setTick((current) => {
          const previousPrice = current.price || liveQuote.price
          const open = liveQuote.open || current.open || liveQuote.price
          const high = Math.max(liveQuote.high || liveQuote.price, liveQuote.price, open)
          const low = Math.min(liveQuote.low || liveQuote.price, liveQuote.price, open)
          return {
            ...current,
            ...liveQuote,
            open,
            high,
            low,
            spread: estimateSpread(symbol, liveQuote.price, previousPrice),
            atr: estimateAtr(high, low, liveQuote.price),
            sentiment: describeSentiment(liveQuote.price - open, open),
            source: 'Stooq live',
            mode: 'live',
            updatedAt: liveQuote.updatedAt,
          }
        })
        return
      }

      setTick((current) => nextFallbackTick(symbol, seed, current))
    }

    const connectingId = window.setTimeout(() => {
      if (!cancelled) setTick(makeFallbackTick(symbol, seed, 'Connecting live feed'))
    }, 0)
    loadQuote()
    const id = window.setInterval(loadQuote, refreshMs)

    return () => {
      cancelled = true
      controller.abort()
      window.clearTimeout(connectingId)
      window.clearInterval(id)
    }
  }, [seed, symbol])

  return useMemo(() => {
    const change = tick.price - tick.open
    return {
      ...tick,
      change,
      changePercent: tick.open ? (change / tick.open) * 100 : 0,
    }
  }, [tick])
}

async function fetchStooqQuote(symbol, signal) {
  const feedSymbol = stooqSymbols[symbol]
  if (!feedSymbol) return null

  const path = `/q/l/?s=${encodeURIComponent(feedSymbol)}&f=sd2t2ohlcv&h&e=csv&_=${Date.now()}`
  const urls = [`/api/stooq${path}`, `https://stooq.com${path}`]

  for (const url of urls) {
    try {
      const response = await fetch(url, { cache: 'no-store', signal })
      if (!response.ok) continue
      const text = await response.text()
      const quote = parseStooqCsv(text, symbol)
      if (quote) return quote
    } catch (error) {
      if (error.name === 'AbortError') return null
    }
  }

  return null
}

function parseStooqCsv(csv, symbol) {
  const [, row] = csv.trim().split(/\r?\n/)
  if (!row) return null

  const [feedSymbol, date, time, open, high, low, close, volume] = row.split(',')
  const price = numeric(close)
  if (!feedSymbol || !price || close === 'N/D') return null

  return {
    price,
    open: numeric(open) || price,
    high: numeric(high) || price,
    low: numeric(low) || price,
    volume: numeric(volume),
    updatedAt: new Date(`${date}T${time || '00:00:00'}`),
    feedSymbol: feedSymbol.toUpperCase(),
    displaySymbol: symbol,
  }
}

function makeFallbackTick(symbol, seed, source = 'Simulated fallback') {
  return {
    price: seed,
    open: seed * 0.997,
    high: seed * 1.006,
    low: seed * 0.992,
    spread: symbol === 'XAUUSD' ? 0.18 : seed * 0.00008,
    volume: 0,
    atr: seed * 0.006,
    sentiment: 'Connecting',
    updatedAt: new Date(),
    source,
    mode: source === 'Simulated fallback' ? 'fallback' : 'connecting',
    feedSymbol: symbol,
    displaySymbol: symbol,
  }
}

function nextFallbackTick(symbol, seed, current) {
  const pulse = (Math.random() - 0.48) * (seed * 0.0018)
  const price = Math.max(seed * 0.4, current.price + pulse)
  const high = Math.max(current.high, price)
  const low = Math.min(current.low, price)
  const change = price - current.open
  return {
    ...current,
    price,
    high,
    low,
    spread: Math.max(0.01, current.spread + (Math.random() - 0.5) * current.spread * 0.1),
    volume: current.volume + Math.round(Math.random() * 900),
    atr: estimateAtr(high, low, price),
    sentiment: describeSentiment(change, current.open),
    updatedAt: new Date(),
    source: 'Simulated fallback',
    mode: 'fallback',
  }
}

function numeric(value) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

function estimateSpread(symbol, price, previousPrice) {
  if (symbol === 'XAUUSD') return Math.max(0.05, Math.abs(price - previousPrice) * 0.08 || 0.18)
  return Math.max(price * 0.00003, Math.abs(price - previousPrice) * 0.05)
}

function estimateAtr(high, low, price) {
  return Math.max(Math.abs(high - low), price * 0.0015)
}

function describeSentiment(change, open) {
  const pct = open ? (change / open) * 100 : 0
  if (pct > 0.15) return 'Bullish momentum'
  if (pct < -0.15) return 'Bearish pressure'
  return 'Balanced'
}
