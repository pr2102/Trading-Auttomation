import { useMemo } from 'react'
import { AutomationCommandCenter, SignalTape } from '../components/AutomationControls'
import { EquityCurve, BarBreakdown } from '../components/Charts'
import { TradeTable } from '../components/TradeTable'
import { XauTradingView } from '../components/XauTradingView'
import { buildAnalytics } from '../lib/analytics'
import { useJournalStore } from '../store/useJournalStore'

export function DashboardPage() {
  const days = useJournalStore((state) => state.days)
  const analytics = useMemo(() => buildAnalytics(days), [days])

  return (
    <div className="grid gap-5">
      <AutomationCommandCenter />
      <XauTradingView />
      <SignalTape />
      <section className="grid gap-5 xl:grid-cols-2">
        <EquityCurve data={analytics.equityCurve} />
        <BarBreakdown title="Performance by strategy" data={analytics.byStrategy} />
      </section>
      <TradeTable trades={analytics.trades.slice(0, 8)} />
    </div>
  )
}
