import { SignalTape } from '../components/AutomationControls'
import { XauTradingView } from '../components/XauTradingView'

export function LiveChartPage() {
  return (
    <div className="grid gap-5">
      <XauTradingView />
      <SignalTape />
    </div>
  )
}
