import { Bell, Copy, Play, Plus, Power, Radar, Square, Trash2 } from 'lucide-react'
import { useMarketData } from '../hooks/useMarketData'
import { buildAutomationAnalytics, getSessionStatus } from '../lib/automationEngine'
import { currency, percent, rLabel } from '../lib/tradeMath'
import { useAutomationStore } from '../store/useAutomationStore'
import { KpiCard } from './KpiCard'

export function AutomationCommandCenter() {
  const strategies = useAutomationStore((state) => state.strategies)
  const paperTrades = useAutomationStore((state) => state.paperTrades)
  const account = useAutomationStore((state) => state.account)
  const runScan = useAutomationStore((state) => state.runScan)
  const quote = useMarketData('XAUUSD')
  const analytics = buildAutomationAnalytics(paperTrades, account)
  const active = strategies.filter((strategy) => strategy.enabled)
  const session = getSessionStatus()

  return (
    <section className="grid gap-4 xl:grid-cols-[1fr_360px]">
      <div className="panel rounded-2xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="field-label">XAUUSD automation engine</p>
            <h1 className="mt-1 text-3xl font-black tracking-tight sm:text-4xl">Strategy execution cockpit</h1>
            <p className="mt-2 max-w-3xl text-sm text-[var(--muted)]">
              Paper-first execution with live-ready broker boundaries, automatic journaling, risk checks, and replay analytics.
            </p>
          </div>
          <button className="btn btn-primary" type="button" onClick={() => runScan(quote)}>
            <Radar size={16} />
            Scan now
          </button>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard label="XAUUSD live quote" value={quote.price.toFixed(2)} helper={`${currency(quote.change)} ${percent(quote.changePercent)}`} />
          <KpiCard label="Active strategies" value={`${active.length}/${strategies.length}`} helper={active.map((item) => item.name).join(', ') || 'All paused'} />
          <KpiCard label="Paper equity" value={currency(account.balance)} tone={account.balance >= account.startingBalance ? 'profit' : 'loss'} />
          <KpiCard label="Session status" value={session.name} helper={session.detail} tone={session.active ? 'profit' : 'neutral'} />
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard label="Paper trades" value={analytics.totalTrades} />
          <KpiCard label="Paper win rate" value={`${analytics.winRate.toFixed(1)}%`} />
          <KpiCard label="Profit factor" value={analytics.profitFactor.toFixed(2)} />
          <KpiCard label="Average R" value={rLabel(analytics.averageR)} tone={analytics.averageR >= 0 ? 'profit' : 'loss'} />
        </div>
      </div>

      <NotificationPanel compact />
    </section>
  )
}

export function StrategyCard({ strategy }) {
  const toggleStrategy = useAutomationStore((state) => state.toggleStrategy)
  const updateStrategy = useAutomationStore((state) => state.updateStrategy)
  const cloneStrategy = useAutomationStore((state) => state.cloneStrategy)

  return (
    <article className="panel rounded-2xl p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="field-label">{strategy.symbol} / {strategy.timeframe}</p>
          <h3 className="text-xl font-black">{strategy.name}</h3>
          <p className="mt-2 text-sm text-[var(--muted)]">{strategy.description}</p>
        </div>
        <button
          className={`btn ${strategy.enabled ? 'btn-primary' : ''}`}
          type="button"
          onClick={() => toggleStrategy(strategy.id)}
          aria-label={`${strategy.enabled ? 'Stop' : 'Start'} ${strategy.name}`}
        >
          {strategy.enabled ? <Square size={16} /> : <Power size={16} />}
          {strategy.enabled ? 'ON' : 'OFF'}
        </button>
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-3">
        <EditableField label="Mode" value={strategy.mode} onChange={(value) => updateStrategy(strategy.id, { mode: value })} select options={['Paper', 'Live ready']} />
        <EditableField label="Max trades/day" value={strategy.maxTradesPerDay} onChange={(value) => updateStrategy(strategy.id, { maxTradesPerDay: Number(value) })} type="number" />
        <EditableField label="Risk %" value={strategy.maxRiskPerTrade} onChange={(value) => updateStrategy(strategy.id, { maxRiskPerTrade: Number(value) })} type="number" />
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        <RuleList title="Entry conditions" items={strategy.entryConditions} />
        <RuleList title="Exit conditions" items={strategy.exitConditions} />
        <RuleList title="Stop loss logic" items={[strategy.stopLossLogic]} />
        <RuleList title="Take profit logic" items={[strategy.takeProfitLogic]} />
        <RuleList title="Trailing and break-even" items={[strategy.trailingStopRules, strategy.breakEvenRules]} />
        <RuleList title="Risk restrictions" items={[strategy.riskRules, `Daily loss limit ${strategy.dailyLossLimit}%`, `${strategy.cooldownAfterLoss}m cooldown after loss`]} />
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button className="btn" type="button" onClick={() => cloneStrategy(strategy.id)}>
          <Copy size={16} />
          Clone
        </button>
        <button className="btn" type="button" onClick={() => updateStrategy(strategy.id, { enabled: false })}>
          <Trash2 size={16} />
          Pause
        </button>
      </div>
    </article>
  )
}

export function SignalTape() {
  const signals = useAutomationStore((state) => state.signals)
  const runScan = useAutomationStore((state) => state.runScan)
  const quote = useMarketData('XAUUSD')

  return (
    <section className="panel rounded-2xl p-4">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="field-label">Auto-trade signal processing</p>
          <h2 className="text-xl font-black">Live signal tape</h2>
        </div>
        <button className="btn btn-primary" type="button" onClick={() => runScan(quote)}>
          <Play size={16} />
          Trigger scan
        </button>
      </div>
      <div className="grid gap-2">
        {signals.length === 0 ? (
          <p className="rounded-xl border border-[var(--border)] p-4 text-sm text-[var(--muted)]">No signals scanned yet.</p>
        ) : (
          signals.slice(0, 12).map((signal) => (
            <div key={signal.id} className="grid gap-3 rounded-xl border border-[var(--border)] bg-[var(--panel-soft)] p-3 md:grid-cols-[130px_1fr_150px]">
              <strong>{signal.symbol} {signal.direction}</strong>
              <div>
                <p className="text-sm">{signal.reason}</p>
                {signal.blockedReason && <p className="mt-1 text-xs font-bold text-[var(--warning)]">{signal.blockedReason}</p>}
              </div>
              <span className="rounded-full border border-[var(--border)] px-3 py-1 text-center text-xs font-black uppercase text-[var(--muted)]">
                {signal.status}
              </span>
            </div>
          ))
        )}
      </div>
    </section>
  )
}

export function NotificationPanel({ compact = false }) {
  const notifications = useAutomationStore((state) => state.notifications)
  const markNotificationsRead = useAutomationStore((state) => state.markNotificationsRead)
  const unread = notifications.filter((item) => !item.read).length

  return (
    <aside className="panel rounded-2xl p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <p className="field-label">Notifications</p>
          <h2 className="text-xl font-black">{unread} unread</h2>
        </div>
        <button className="btn" type="button" onClick={markNotificationsRead} aria-label="Mark notifications as read">
          <Bell size={16} />
        </button>
      </div>
      <div className="grid gap-2">
        {notifications.slice(0, compact ? 5 : 12).map((item) => (
          <div key={item.id} className="rounded-xl border border-[var(--border)] bg-[var(--panel-soft)] p-3">
            <div className="flex items-center justify-between gap-2">
              <strong className="text-sm">{item.title}</strong>
              {!item.read && <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />}
            </div>
            <p className="mt-1 text-xs text-[var(--muted)]">{item.message}</p>
          </div>
        ))}
      </div>
    </aside>
  )
}

export function AddStrategyButton() {
  const addStrategy = useAutomationStore((state) => state.addStrategy)
  return (
    <button className="btn btn-primary" type="button" onClick={addStrategy}>
      <Plus size={16} />
      New strategy
    </button>
  )
}

function EditableField({ label, value, onChange, select = false, options = [], type = 'text' }) {
  return (
    <label className="grid gap-2">
      <span className="field-label">{label}</span>
      {select ? (
        <select className="input" value={value} onChange={(event) => onChange(event.target.value)}>
          {options.map((option) => (
            <option key={option} value={option}>{option}</option>
          ))}
        </select>
      ) : (
        <input className="input" type={type} value={value} onChange={(event) => onChange(event.target.value)} />
      )}
    </label>
  )
}

function RuleList({ title, items }) {
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--panel-soft)] p-3">
      <p className="field-label">{title}</p>
      <ul className="mt-2 grid gap-1 text-sm text-[var(--muted)]">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  )
}
