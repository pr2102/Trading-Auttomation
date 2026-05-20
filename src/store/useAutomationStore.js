import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { backtestRuns, strategyTemplates } from '../data/automationData'
import { buildSignal, checkRiskRules, executeVirtualTrade } from '../lib/automationEngine'
import { todayKey } from '../lib/date'
import { useJournalStore } from './useJournalStore'

const defaultAccount = {
  startingBalance: 50000,
  balance: 50000,
  maxRiskPerTrade: 0.75,
  maxDailyLoss: 2.5,
  maxOpenPositions: 1,
  maxTradesPerSession: 3,
  approvalRequired: false,
  webhookUrl: '',
}

export const useAutomationStore = create(
  persist(
    (set, get) => ({
      strategies: strategyTemplates,
      signals: [],
      paperTrades: [],
      openPositions: [],
      notifications: [
        {
          id: 'note-welcome',
          type: 'system',
          title: 'Automation workspace ready',
          message: 'XAUUSD strategies can scan, execute virtual trades, and journal results automatically.',
          createdAt: new Date().toISOString(),
          read: false,
        },
      ],
      account: defaultAccount,
      backtests: backtestRuns,
      replaySpeed: 1,
      updateAccount: (patch) => set((state) => ({ account: { ...state.account, ...patch } })),
      updateStrategy: (id, patch) =>
        set((state) => ({
          strategies: state.strategies.map((strategy) => (strategy.id === id ? { ...strategy, ...patch } : strategy)),
        })),
      toggleStrategy: (id) =>
        set((state) => ({
          strategies: state.strategies.map((strategy) =>
            strategy.id === id ? { ...strategy, enabled: !strategy.enabled } : strategy,
          ),
        })),
      cloneStrategy: (id) =>
        set((state) => {
          const source = state.strategies.find((strategy) => strategy.id === id)
          if (!source) return state
          return {
            strategies: [
              { ...source, id: `str-${Date.now()}`, name: `${source.name} Clone`, enabled: false },
              ...state.strategies,
            ],
          }
        }),
      addStrategy: () =>
        set((state) => ({
          strategies: [
            {
              ...strategyTemplates[0],
              id: `str-${Date.now()}`,
              name: 'New XAUUSD Strategy',
              description: 'Draft strategy ready for rule definition.',
              enabled: false,
            },
            ...state.strategies,
          ],
        })),
      pushNotification: (notification) =>
        set((state) => ({
          notifications: [
            { id: `note-${Date.now()}`, createdAt: new Date().toISOString(), read: false, ...notification },
            ...state.notifications,
          ].slice(0, 60),
        })),
      markNotificationsRead: () =>
        set((state) => ({ notifications: state.notifications.map((notification) => ({ ...notification, read: true })) })),
      runScan: (quote) => {
        const state = get()
        const journal = useJournalStore.getState()
        const today = todayKey()
        const todaysTrades = journal.days[today]?.trades ?? []
        const activeStrategies = state.strategies.filter((strategy) => strategy.enabled)

        activeStrategies.forEach((strategy) => {
          const signal = buildSignal(strategy, quote, get().signals)
          if (signal.status === 'waiting') {
            set((current) => ({ signals: [signal, ...current.signals].slice(0, 80) }))
            return
          }

          const blockedReason = checkRiskRules({
            strategy,
            account: get().account,
            todaysTrades,
            openPositions: get().openPositions,
          })

          if (signal.status === 'skipped' || blockedReason) {
            const blockedSignal = {
              ...signal,
              status: blockedReason ? 'blocked by risk rule' : signal.status,
              blockedReason: blockedReason || signal.blockedReason,
            }
            set((current) => ({ signals: [blockedSignal, ...current.signals].slice(0, 80) }))
            get().pushNotification({
              type: 'risk',
              title: `${strategy.name} skipped`,
              message: blockedSignal.blockedReason || 'Duplicate signal skipped.',
            })
            return
          }

          const trade = executeVirtualTrade({ strategy, signal, account: get().account })
          const enteredSignal = { ...signal, status: 'exited', tradeId: trade.id }

          journal.logAutomatedTrade(trade.date, trade)
          set((current) => ({
            signals: [enteredSignal, ...current.signals].slice(0, 80),
            paperTrades: [trade, ...current.paperTrades].slice(0, 250),
            account: { ...current.account, balance: Number((current.account.balance + trade.pnl).toFixed(2)) },
          }))
          get().pushNotification({
            type: trade.pnl >= 0 ? 'trade-win' : 'trade-loss',
            title: `${trade.symbol} ${trade.direction} ${trade.outcome}`,
            message: `${strategy.name} closed at ${trade.rMultiple}R with $${trade.pnl.toLocaleString()}.`,
          })
        })
      },
      runBacktest: (strategyId) =>
        set((state) => {
          const strategy = state.strategies.find((item) => item.id === strategyId) ?? state.strategies[0]
          const trades = 30 + Math.round(Math.random() * 70)
          const winRate = 48 + Math.random() * 18
          const profitFactor = 1.25 + Math.random() * 1.1
          const expectancy = 55 + Math.random() * 140
          const netPnl = Math.round(trades * expectancy * (profitFactor / 1.8))
          return {
            backtests: [
              {
                id: `bt-${Date.now()}`,
                name: `${strategy.name} Replay`,
                strategy: strategy.name,
                period: 'Last 120 XAUUSD sessions',
                mode: 'Backtest',
                trades,
                winRate: Number(winRate.toFixed(1)),
                profitFactor: Number(profitFactor.toFixed(2)),
                expectancy: Number(expectancy.toFixed(2)),
                maxDrawdown: -Math.round(650 + Math.random() * 1800),
                netPnl,
              },
              ...state.backtests,
            ],
          }
        }),
    }),
    {
      name: 'xauusd-automation-os.v1',
      partialize: (state) => ({
        strategies: state.strategies,
        signals: state.signals,
        paperTrades: state.paperTrades,
        notifications: state.notifications,
        account: state.account,
        backtests: state.backtests,
      }),
    },
  ),
)
