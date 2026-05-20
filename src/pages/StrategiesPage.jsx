import { AddStrategyButton, StrategyCard } from '../components/AutomationControls'
import { useAutomationStore } from '../store/useAutomationStore'

export function StrategiesPage() {
  const strategies = useAutomationStore((state) => state.strategies)

  return (
    <div className="grid gap-5">
      <section className="panel rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="field-label">Strategy automation engine</p>
            <h1 className="text-3xl font-black">Create, clone, enable, and govern strategies</h1>
          </div>
          <AddStrategyButton />
        </div>
      </section>
      {strategies.map((strategy) => (
        <StrategyCard key={strategy.id} strategy={strategy} />
      ))}
    </div>
  )
}
