import { Download, Upload } from 'lucide-react'
import { useMemo } from 'react'
import { useAutomationStore } from '../store/useAutomationStore'
import { useJournalStore } from '../store/useJournalStore'

export function SettingsPage() {
  const account = useAutomationStore((state) => state.account)
  const updateAccount = useAutomationStore((state) => state.updateAccount)
  const automation = useAutomationStore()
  const journal = useJournalStore()
  const exportPayload = useMemo(
    () => JSON.stringify({ automation, journal: { days: journal.days, selectedDate: journal.selectedDate } }, null, 2),
    [automation, journal],
  )

  function downloadJson() {
    const blob = new Blob([exportPayload], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'xauusd-automation-journal.json'
    anchor.click()
    URL.revokeObjectURL(url)
  }

  function downloadCsv() {
    const rows = Object.values(journal.days)
      .flatMap((day) => day.trades.map((trade) => ({ ...trade, date: day.date })))
      .map((trade) => [trade.date, trade.time, trade.symbol, trade.strategy, trade.direction, trade.entryPrice, trade.exitPrice, trade.pnl, trade.outcome])
    const csv = [['date', 'time', 'symbol', 'strategy', 'direction', 'entry', 'exit', 'pnl', 'outcome'], ...rows]
      .map((row) => row.map((cell) => `"${String(cell ?? '').replaceAll('"', '""')}"`).join(','))
      .join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'xauusd-trades.csv'
    anchor.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="grid gap-5">
      <section className="panel rounded-2xl p-5">
        <p className="field-label">Risk management and integrations</p>
        <h1 className="text-3xl font-black">Execution settings</h1>
      </section>

      <section className="panel rounded-2xl p-4">
        <h2 className="text-xl font-black">Account risk</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <NumberField label="Account balance" value={account.balance} onChange={(value) => updateAccount({ balance: value })} />
          <NumberField label="Max risk per trade %" value={account.maxRiskPerTrade} onChange={(value) => updateAccount({ maxRiskPerTrade: value })} />
          <NumberField label="Max daily loss %" value={account.maxDailyLoss} onChange={(value) => updateAccount({ maxDailyLoss: value })} />
          <NumberField label="Max open positions" value={account.maxOpenPositions} onChange={(value) => updateAccount({ maxOpenPositions: value })} />
          <NumberField label="Max trades/session" value={account.maxTradesPerSession} onChange={(value) => updateAccount({ maxTradesPerSession: value })} />
          <label className="grid gap-2">
            <span className="field-label">Webhook endpoint</span>
            <input className="input" value={account.webhookUrl} onChange={(event) => updateAccount({ webhookUrl: event.target.value })} placeholder="https://..." />
          </label>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="panel rounded-2xl p-4">
          <h2 className="text-xl font-black">Local persistence</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">Strategies, trades, notes, settings, notifications, and analytics inputs persist locally via Zustand/localStorage.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button className="btn btn-primary" type="button" onClick={downloadJson}>
              <Download size={16} />
              Export JSON
            </button>
            <button className="btn" type="button" onClick={downloadCsv}>
              <Download size={16} />
              Export CSV
            </button>
          </div>
        </div>
        <div className="panel rounded-2xl p-4">
          <h2 className="text-xl font-black">Future adapters</h2>
          <div className="mt-3 grid gap-2 text-sm text-[var(--muted)]">
            <p>TradingView alerts and webhooks</p>
            <p>MetaTrader 4 / MetaTrader 5 bridge</p>
            <p>Broker API execution and websocket price feeds</p>
            <p>Multi-account routing and AI trade review assistant</p>
          </div>
          <button className="btn mt-4" type="button">
            <Upload size={16} />
            Import ready
          </button>
        </div>
      </section>
    </div>
  )
}

function NumberField({ label, value, onChange }) {
  return (
    <label className="grid gap-2">
      <span className="field-label">{label}</span>
      <input className="input" type="number" value={value} onChange={(event) => onChange(Number(event.target.value))} />
    </label>
  )
}
