import { todayKey } from './date'

export function getSessionStatus(date = new Date()) {
  const hour = date.getHours()
  if (hour >= 3 && hour < 8) return { name: 'London', active: true, detail: 'London liquidity window' }
  if (hour >= 8 && hour < 12) return { name: 'Overlap', active: true, detail: 'London and New York overlap' }
  if (hour >= 12 && hour < 17) return { name: 'New York', active: true, detail: 'New York execution window' }
  return { name: 'Asia', active: false, detail: 'Lower automation priority' }
}

export function calculatePositionSize({ balance, riskPercent, entry, stop }) {
  const riskAmount = balance * (riskPercent / 100)
  const stopDistance = Math.max(0.1, Math.abs(entry - stop))
  const size = riskAmount / stopDistance
  return { riskAmount, positionSize: Number(size.toFixed(2)), stopDistance }
}

export function buildSignal(strategy, quote, existingSignals = []) {
  const direction = quote.change >= 0 ? 'Long' : 'Short'
  const duplicateKey = `${strategy.id}-${direction}-${Math.round(quote.price / 2) * 2}`
  const duplicate = existingSignals.some((signal) => signal.duplicateKey === duplicateKey && signal.status !== 'exited')
  const impulse = Math.abs(quote.changePercent)
  const triggered = impulse > 0.03 || Math.random() > 0.54

  return {
    id: `sig-${Date.now()}-${Math.round(Math.random() * 1000)}`,
    duplicateKey,
    strategyId: strategy.id,
    strategyName: strategy.name,
    symbol: strategy.symbol,
    timeframe: strategy.timeframe,
    direction,
    price: Number(quote.price.toFixed(2)),
    spread: Number(quote.spread.toFixed(2)),
    status: duplicate ? 'skipped' : triggered ? 'triggered' : 'waiting',
    confidence: Math.min(96, Math.round(62 + impulse * 420 + Math.random() * 18)),
    reason: duplicate
      ? 'Duplicate signal prevented for the same price zone.'
      : direction === 'Long'
        ? 'Bullish displacement after liquidity sweep with session alignment.'
        : 'Bearish rejection after liquidity sweep with momentum confirmation.',
    blockedReason: duplicate ? 'Duplicate entry guard' : '',
    createdAt: new Date().toISOString(),
  }
}

export function checkRiskRules({ strategy, account, todaysTrades, openPositions }) {
  const dailyPnl = todaysTrades.reduce((sum, trade) => sum + Number(trade.pnl || 0), 0)
  const lossLimit = -account.balance * (strategy.dailyLossLimit / 100)
  const tradesByStrategy = todaysTrades.filter((trade) => trade.strategy === strategy.name).length

  if (dailyPnl <= lossLimit) return `Daily loss limit reached (${strategy.dailyLossLimit}%).`
  if (tradesByStrategy >= strategy.maxTradesPerDay) return `Max trades per day reached for ${strategy.name}.`
  if (openPositions.length >= account.maxOpenPositions) return 'Max open positions reached.'
  if (strategy.manualApproval) return 'Manual approval is enabled for this strategy.'
  return ''
}

export function executeVirtualTrade({ strategy, signal, account }) {
  const direction = signal.direction
  const spreadCost = signal.spread || 0.18
  const slippage = Number((0.08 + Math.random() * 0.28).toFixed(2))
  const entry = direction === 'Long' ? signal.price + spreadCost / 2 : signal.price - spreadCost / 2
  const stopDistance = 4.8 + Math.random() * 3.6
  const stopLoss = direction === 'Long' ? entry - stopDistance : entry + stopDistance
  const takeProfit = direction === 'Long' ? entry + stopDistance * 2.1 : entry - stopDistance * 2.1
  const sizing = calculatePositionSize({
    balance: account.balance,
    riskPercent: strategy.maxRiskPerTrade,
    entry,
    stop: stopLoss,
  })
  const winner = signal.confidence + Math.random() * 30 > 74
  const exitPrice = winner ? takeProfit : stopLoss
  const gross = (exitPrice - entry) * sizing.positionSize * (direction === 'Long' ? 1 : -1)
  const commission = Number(Math.max(2.5, sizing.positionSize * 0.08).toFixed(2))
  const pnl = Number((gross - slippage - commission).toFixed(2))
  const rMultiple = Number((pnl / sizing.riskAmount).toFixed(2))
  const now = new Date()

  return {
    id: `auto-${now.getTime()}`,
    date: todayKey(now),
    time: now.toTimeString().slice(0, 5),
    symbol: strategy.symbol,
    market: 'Metals',
    exchange: strategy.mode === 'Live ready' ? 'Broker API ready' : 'Virtual Broker',
    direction,
    entryPrice: Number(entry.toFixed(2)),
    exitPrice: Number(exitPrice.toFixed(2)),
    stopLoss: Number(stopLoss.toFixed(2)),
    takeProfit: Number(takeProfit.toFixed(2)),
    positionSize: sizing.positionSize,
    riskAmount: Number(sizing.riskAmount.toFixed(2)),
    rewardAmount: Number((sizing.riskAmount * 2.1).toFixed(2)),
    leverage: 20,
    fees: commission,
    slippage,
    strategy: strategy.name,
    setupType: 'Automated signal',
    tradingModel: strategy.description,
    timeframe: strategy.timeframe,
    session: getSessionStatus(now).name,
    marketCondition: signal.direction === 'Long' ? 'Bullish momentum' : 'Bearish pressure',
    confluence: strategy.entryConditions,
    outcome: pnl > 0 ? 'Win' : pnl < 0 ? 'Loss' : 'Breakeven',
    pnl,
    rMultiple,
    confidenceScore: Math.round(signal.confidence / 10),
    emotionalBefore: 'Automated',
    emotionalDuring: 'System managed',
    emotionalAfter: 'Reviewed',
    fearGreedScale: 5,
    disciplineScore: 10,
    thesis: signal.reason,
    reasonTaken: `Auto-entry by ${strategy.name}. Risk checked, position sized, and ${strategy.mode.toLowerCase()} execution simulated.`,
    whatHappened: pnl >= 0 ? 'Take profit was reached by the virtual broker engine.' : 'Stop loss was reached by the virtual broker engine.',
    lessons: 'Review signal quality, session fit, slippage, and whether the automation followed the written playbook.',
    mistakes: '',
    improvements: 'Tune filters only after a statistically meaningful sample.',
    screenshots: [],
    tags: ['XAUUSD', 'Automation', strategy.mode],
    ruleViolations: [],
    automation: {
      signalId: signal.id,
      status: 'exited',
      spread: signal.spread,
      partialFill: Math.random() > 0.84,
      brokerMode: strategy.mode,
    },
  }
}

export function buildAutomationAnalytics(paperTrades, account) {
  const wins = paperTrades.filter((trade) => trade.pnl > 0)
  const losses = paperTrades.filter((trade) => trade.pnl < 0)
  const grossProfit = wins.reduce((sum, trade) => sum + trade.pnl, 0)
  const grossLoss = Math.abs(losses.reduce((sum, trade) => sum + trade.pnl, 0))
  const netPnl = paperTrades.reduce((sum, trade) => sum + trade.pnl, 0)
  const equityCurve = paperTrades.reduce(
    (curve, trade) => {
      const previous = curve.at(-1)?.value ?? account.startingBalance
      curve.push({ name: `${trade.date} ${trade.time}`, value: Number((previous + trade.pnl).toFixed(2)), pnl: trade.pnl })
      return curve
    },
    [{ name: 'Start', value: account.startingBalance, pnl: 0 }],
  )

  return {
    totalTrades: paperTrades.length,
    winRate: paperTrades.length ? (wins.length / paperTrades.length) * 100 : 0,
    profitFactor: grossLoss ? grossProfit / grossLoss : grossProfit ? 99 : 0,
    expectancy: paperTrades.length ? netPnl / paperTrades.length : 0,
    averageR: paperTrades.length ? paperTrades.reduce((sum, trade) => sum + Number(trade.rMultiple || 0), 0) / paperTrades.length : 0,
    netPnl,
    equityCurve,
  }
}
