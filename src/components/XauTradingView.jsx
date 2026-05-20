import { Activity, ShieldCheck, Zap } from 'lucide-react'
import { useMemo } from 'react'
import { useMarketData } from '../hooks/useMarketData'
import { getSessionStatus } from '../lib/automationEngine'
import { currency, percent } from '../lib/tradeMath'
import { useAutomationStore } from '../store/useAutomationStore'

export function XauTradingView() {
  const quote = useMarketData('XAUUSD')
  const strategies = useAutomationStore((state) => state.strategies)
  const runScan = useAutomationStore((state) => state.runScan)
  const active = strategies.filter((strategy) => strategy.enabled)
  const session = getSessionStatus()
  const data = useMemo(() => buildMockCandles(quote.price), [quote.price])
  const tradingViewUrl =
    'https://s.tradingview.com/widgetembed/?symbol=OANDA%3AXAUUSD&interval=15&theme=dark&style=1&timezone=Etc%2FUTC&withdateranges=1&hide_side_toolbar=0&allow_symbol_change=1&save_image=0&studies=[]'

  return (
    <section className="grid gap-4 xl:grid-cols-[1fr_360px]">
      <div className="panel overflow-hidden rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] p-4">
          <div>
            <p className="field-label">Live chart context</p>
            <h2 className="text-2xl font-black">TradingView XAUUSD chart</h2>
          </div>
          <button className="btn btn-primary" type="button" onClick={() => runScan(quote)}>
            <Zap size={16} />
            Execute scan
          </button>
        </div>
        <div className="tradingview-frame-shell">
          <iframe className="tradingview-widget" title="OANDA XAUUSD TradingView chart" src={tradingViewUrl} />
        </div>
        <div className="border-t border-[var(--border)] p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="field-label">Local quote fallback</p>
              <h3 className="text-lg font-black">Live feed trace</h3>
            </div>
            <span className="rounded-full border border-[var(--border)] px-3 py-1 text-xs font-black uppercase text-[var(--muted)]">
              {quote.mode === 'live' ? 'Stooq live' : quote.mode}
            </span>
          </div>
          <div className="h-64">
            <SyntheticChart data={data} />
          </div>
        </div>
      </div>

      <aside className="grid gap-4">
        <section className="panel rounded-2xl p-4">
          <p className="field-label">XAUUSD quote</p>
          <strong className="kpi-value mt-2 block text-4xl font-black">{quote.price.toFixed(2)}</strong>
          <p className={quote.change >= 0 ? 'mt-2 font-black text-[var(--profit)]' : 'mt-2 font-black text-[var(--loss)]'}>
            {currency(quote.change)} / {percent(quote.changePercent)}
          </p>
          <p className="mt-2 text-xs font-bold uppercase tracking-wide text-[var(--muted)]">
            {quote.source} / {quote.updatedAt.toLocaleTimeString()}
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
            <Metric label="Spread" value={quote.spread.toFixed(2)} />
            <Metric label="ATR" value={quote.atr.toFixed(2)} />
            <Metric label="Session" value={session.name} />
            <Metric label="Feed" value={quote.mode === 'live' ? 'Live' : quote.mode === 'connecting' ? 'Connecting' : 'Fallback'} />
          </div>
        </section>

        <section className="panel rounded-2xl p-4">
          <p className="field-label">Strategy context</p>
          <div className="mt-3 grid gap-2">
            {active.map((strategy) => (
              <div key={strategy.id} className="rounded-xl border border-[var(--border)] bg-[var(--panel-soft)] p-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck size={16} className="text-[var(--profit)]" />
                  <strong>{strategy.name}</strong>
                </div>
                <p className="mt-1 text-xs text-[var(--muted)]">{strategy.entryConditions[0]}</p>
              </div>
            ))}
            {active.length === 0 && <p className="text-sm text-[var(--muted)]">No active strategies. Turn one on to scan chart context.</p>}
          </div>
        </section>

        <section className="panel rounded-2xl p-4">
          <p className="field-label">Execution architecture</p>
          <div className="mt-3 flex items-start gap-3 rounded-xl border border-[var(--border)] bg-[var(--panel-soft)] p-3">
            <Activity size={18} />
            <p className="text-sm text-[var(--muted)]">Virtual broker runs now. Webhook, MT4/MT5, broker API, and websocket feed adapters are isolated for later integration.</p>
          </div>
        </section>
      </aside>
    </section>
  )
}

function Metric({ label, value }) {
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--panel-soft)] p-3">
      <span className="field-label">{label}</span>
      <strong className="mt-1 block">{value}</strong>
    </div>
  )
}

function SyntheticChart({ data }) {
  const width = 900
  const height = 390
  const padding = { top: 18, right: 18, bottom: 34, left: 56 }
  const values = data.flatMap((item) => [item.price, item.ema])
  const min = Math.min(...values) - 2
  const max = Math.max(...values) + 2
  const innerWidth = width - padding.left - padding.right
  const innerHeight = height - padding.top - padding.bottom
  const x = (index) => padding.left + (index / (data.length - 1)) * innerWidth
  const y = (value) => padding.top + ((max - value) / (max - min)) * innerHeight
  const pricePoints = data.map((item, index) => `${x(index).toFixed(2)},${y(item.price).toFixed(2)}`)
  const emaPoints = data.map((item, index) => `${x(index).toFixed(2)},${y(item.ema).toFixed(2)}`)
  const areaPath = `M ${pricePoints[0]} L ${pricePoints.slice(1).join(' L ')} L ${padding.left + innerWidth},${padding.top + innerHeight} L ${padding.left},${padding.top + innerHeight} Z`
  const gridRows = Array.from({ length: 5 }, (_, index) => {
    const ratio = index / 4
    return {
      y: padding.top + ratio * innerHeight,
      value: max - ratio * (max - min),
    }
  })
  const gridCols = Array.from({ length: 9 }, (_, index) => padding.left + (index / 8) * innerWidth)

  return (
    <svg className="h-full w-full overflow-visible" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="XAUUSD synthetic price chart">
      <defs>
        <linearGradient id="synthetic-xau-fill" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#22c55e" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#22c55e" stopOpacity="0.04" />
        </linearGradient>
      </defs>
      <rect x={padding.left} y={padding.top} width={innerWidth} height={innerHeight} rx="10" fill="rgba(15,23,42,0.18)" />
      {gridRows.map((row) => (
        <g key={row.y}>
          <line x1={padding.left} x2={padding.left + innerWidth} y1={row.y} y2={row.y} stroke="var(--border)" strokeDasharray="4 5" />
          <text x={padding.left - 10} y={row.y + 4} textAnchor="end" fill="var(--muted)" fontSize="12">
            {row.value.toFixed(2)}
          </text>
        </g>
      ))}
      {gridCols.map((col) => (
        <line key={col} x1={col} x2={col} y1={padding.top} y2={padding.top + innerHeight} stroke="var(--border)" strokeDasharray="4 5" />
      ))}
      <path d={areaPath} fill="url(#synthetic-xau-fill)" />
      <polyline points={pricePoints.join(' ')} fill="none" stroke="#22c55e" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <polyline points={emaPoints.join(' ')} fill="none" stroke="#60a5fa" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.9" />
      <circle cx={x(data.length - 1)} cy={y(data.at(-1).price)} r="6" fill="#22c55e" stroke="var(--panel)" strokeWidth="3" />
      <text x={padding.left} y={height - 8} fill="var(--muted)" fontSize="12">
        Asia
      </text>
      <text x={padding.left + innerWidth * 0.34} y={height - 8} fill="var(--muted)" fontSize="12">
        London
      </text>
      <text x={padding.left + innerWidth * 0.68} y={height - 8} fill="var(--muted)" fontSize="12">
        New York
      </text>
    </svg>
  )
}

function buildMockCandles(price) {
  return Array.from({ length: 72 }, (_, index) => {
    const wave = Math.sin(index / 5) * 7 + Math.cos(index / 11) * 4
    const drift = (index - 36) * 0.08
    const value = Number((price + wave + drift).toFixed(2))
    return {
      time: `${String(Math.floor(index / 4)).padStart(2, '0')}:${String((index % 4) * 15).padStart(2, '0')}`,
      price: value,
      ema: Number((price + Math.sin(index / 8) * 4 + drift * 0.5).toFixed(2)),
    }
  })
}
