import { Play } from 'lucide-react'
import { useAutomationStore } from '../store/useAutomationStore'
import { currency } from '../lib/tradeMath'

export function BacktestsPage() {
  const strategies = useAutomationStore((state) => state.strategies)
  const backtests = useAutomationStore((state) => state.backtests)
  const runBacktest = useAutomationStore((state) => state.runBacktest)

  return (
    <div className="grid gap-5">
      <section className="panel rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="field-label">Backtesting and replay</p>
            <h1 className="text-3xl font-black">Historical XAUUSD strategy replay</h1>
            <p className="mt-2 text-sm text-[var(--muted)]">Compare backtest, replay, paper, and live-ready execution before enabling capital deployment.</p>
          </div>
          <button className="btn btn-primary" type="button" onClick={() => runBacktest(strategies[0]?.id)}>
            <Play size={16} />
            Run backtest
          </button>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {backtests.map((run) => (
          <article key={run.id} className="panel rounded-2xl p-4">
            <p className="field-label">{run.mode} / {run.period}</p>
            <h3 className="mt-1 text-xl font-black">{run.name}</h3>
            <p className="mt-2 text-sm text-[var(--muted)]">{run.strategy}</p>
            <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <Metric label="Trades" value={run.trades} />
              <Metric label="Win rate" value={`${run.winRate}%`} />
              <Metric label="Profit factor" value={run.profitFactor} />
              <Metric label="Expectancy" value={currency(run.expectancy)} />
              <Metric label="Max DD" value={currency(run.maxDrawdown)} tone="loss" />
              <Metric label="Net P&L" value={currency(run.netPnl)} tone={run.netPnl >= 0 ? 'profit' : 'loss'} />
            </div>
          </article>
        ))}
      </section>
    </div>
  )
}

function Metric({ label, value, tone = 'neutral' }) {
  const toneClass = tone === 'profit' ? 'text-[var(--profit)]' : tone === 'loss' ? 'text-[var(--loss)]' : ''
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--panel-soft)] p-3">
      <span className="field-label">{label}</span>
      <strong className={`mt-1 block ${toneClass}`}>{value}</strong>
    </div>
  )
}
