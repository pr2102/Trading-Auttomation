import { useEffect, useRef } from 'react'
import { BrowserRouter, NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Activity,
  BarChart3,
  Bell,
  Bot,
  CalendarDays,
  LineChart,
  Moon,
  NotebookPen,
  Play,
  Plus,
  Radar,
  Settings,
  Sun,
} from 'lucide-react'
import './App.css'
import { AnalyticsPage } from './pages/AnalyticsPage'
import { AppLogo } from './components/AppLogo'
import { BacktestsPage } from './pages/BacktestsPage'
import { DashboardPage } from './pages/DashboardPage'
import { JournalPage } from './pages/JournalPage'
import { LiveChartPage } from './pages/LiveChartPage'
import { SettingsPage } from './pages/SettingsPage'
import { StrategiesPage } from './pages/StrategiesPage'
import { todayKey } from './lib/date'
import { useMarketData } from './hooks/useMarketData'
import { useAutomationStore } from './store/useAutomationStore'
import { useJournalStore } from './store/useJournalStore'

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: Activity },
  { to: '/live-chart', label: 'Live Chart', icon: LineChart },
  { to: '/strategies', label: 'Strategies', icon: Bot },
  { to: '/journal', label: 'Journal', icon: CalendarDays },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/backtests', label: 'Backtests', icon: Play },
  { to: '/settings', label: 'Settings', icon: Settings },
]

const MotionDiv = motion.div

function App() {
  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  )
}

function AppShell() {
  const theme = useJournalStore((state) => state.theme)
  const setTheme = useJournalStore((state) => state.setTheme)
  const selectedDate = useJournalStore((state) => state.selectedDate)
  const setSelectedDate = useJournalStore((state) => state.setSelectedDate)
  const addTrade = useJournalStore((state) => state.addTrade)
  const ensureDay = useJournalStore((state) => state.ensureDay)
  const updateDay = useJournalStore((state) => state.updateDay)
  const strategies = useAutomationStore((state) => state.strategies)
  const runScan = useAutomationStore((state) => state.runScan)
  const runBacktest = useAutomationStore((state) => state.runBacktest)
  const quote = useMarketData('XAUUSD')
  const quoteRef = useRef(quote)
  const location = useLocation()
  const activeCount = strategies.filter((strategy) => strategy.enabled).length

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  useEffect(() => {
    quoteRef.current = quote
  }, [quote])

  useEffect(() => {
    if (!activeCount) return undefined
    const id = window.setInterval(() => runScan(quoteRef.current), 10000)
    return () => window.clearInterval(id)
  }, [activeCount, runScan])

  function quickAdd() {
    ensureDay(selectedDate)
    addTrade(selectedDate)
  }

  function newJournalNote() {
    ensureDay(selectedDate)
    updateDay(selectedDate, {
      postMarketReview: 'New journal note: review automation decisions, manual overrides, risk adherence, and session quality.',
    })
  }

  function requestReminder() {
    if (!('Notification' in window)) {
      window.alert('Notifications are not supported by this browser.')
      return
    }
    Notification.requestPermission().then((permission) => {
      if (permission === 'granted') {
        new Notification('XAUUSD automation alerts enabled', {
          body: 'You will see signal, execution, risk, and journal reminders from the trading cockpit.',
        })
      }
    })
  }

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 border-r border-[var(--border)] bg-[color-mix(in_srgb,var(--panel)_92%,transparent)] p-4 backdrop-blur-xl xl:block">
        <div className="mb-8 rounded-2xl border border-[var(--border)] bg-[var(--panel-soft)] p-4">
          <AppLogo />
          <p className="mt-2 text-sm text-[var(--muted)]">Automate. Journal. Improve.</p>
        </div>
        <nav className="grid gap-2">
          {navItems.map((item) => (
            <NavItem key={item.to} item={item} />
          ))}
        </nav>
      </aside>

      <div className="xl:pl-72">
        <header className="sticky top-0 z-20 border-b border-[var(--border)] bg-[color-mix(in_srgb,var(--bg)_72%,transparent)] px-4 py-3 backdrop-blur-xl sm:px-6">
          <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="xl:hidden">
                <AppLogo compact />
              </div>
              <div>
                <p className="text-xs font-black uppercase tracking-[0.2em] text-[var(--accent)]">XAUUSD operating system</p>
                <h2 className="truncate text-xl font-black tracking-tight sm:text-2xl">Automated Trading Journal</h2>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                className="input w-40 rounded-full sm:w-52"
                type="date"
                value={selectedDate}
                onChange={(event) => setSelectedDate(event.target.value)}
                aria-label="Jump to trading date"
              />
              <button className="btn" type="button" onClick={() => setSelectedDate(todayKey())}>
                Today
              </button>
              <button className="btn" type="button" onClick={() => runScan(quote)}>
                <Radar size={16} />
                Start strategy
              </button>
              <button className="btn hidden lg:inline-flex" type="button" onClick={quickAdd}>
                <Plus size={16} />
                New trade
              </button>
              <button className="btn hidden lg:inline-flex" type="button" onClick={newJournalNote}>
                <NotebookPen size={16} />
                Journal note
              </button>
              <button className="btn hidden lg:inline-flex" type="button" onClick={() => runBacktest(strategies[0]?.id)}>
                <Play size={16} />
                Backtest
              </button>
              <button className="btn" type="button" onClick={requestReminder} aria-label="Enable alerts">
                <Bell size={16} />
              </button>
              <button className="btn" type="button" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
                {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
                {theme === 'dark' ? 'Light' : 'Dark'}
              </button>
            </div>
          </div>
        </header>

        <nav className="grid grid-cols-3 gap-2 border-b border-[var(--border)] bg-[var(--panel)] p-2 sm:grid-cols-4 xl:hidden">
          {navItems.map((item) => (
            <NavItem key={item.to} item={item} mobile />
          ))}
        </nav>

        <main className="mx-auto max-w-[1500px] px-4 py-5 pb-36 sm:px-6 xl:pb-5">
          <AnimatePresence mode="wait">
            <MotionDiv
              key={location.pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
            >
              <Routes location={location}>
                <Route path="/" element={<Navigate to="/dashboard" replace />} />
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/live-chart" element={<LiveChartPage />} />
                <Route path="/strategies" element={<StrategiesPage />} />
                <Route path="/journal" element={<JournalPage />} />
                <Route path="/analytics" element={<AnalyticsPage />} />
                <Route path="/backtests" element={<BacktestsPage />} />
                <Route path="/settings" element={<SettingsPage />} />
              </Routes>
            </MotionDiv>
          </AnimatePresence>
        </main>
      </div>

      <div className="fixed inset-x-3 bottom-3 z-40 grid grid-cols-2 gap-2 rounded-2xl border border-[var(--border)] bg-[color-mix(in_srgb,var(--panel)_94%,transparent)] p-2 shadow-2xl backdrop-blur-xl xl:hidden">
        <button className="btn btn-primary shadow-2xl" type="button" onClick={() => runScan(quote)}>
          <Radar size={18} />
          Start
        </button>
        <button className="btn shadow-2xl" type="button" onClick={quickAdd}>
          <Plus size={18} />
          Trade
        </button>
        <button className="btn shadow-2xl" type="button" onClick={newJournalNote}>
          <NotebookPen size={18} />
          Note
        </button>
        <button className="btn shadow-2xl" type="button" onClick={() => runBacktest(strategies[0]?.id)}>
          <Play size={18} />
          Backtest
        </button>
      </div>
    </div>
  )
}

function NavItem({ item, mobile = false }) {
  return (
    <NavLink
      to={item.to}
      className={({ isActive }) =>
        `flex items-center ${mobile ? 'justify-center gap-1 rounded-xl px-2 py-2 text-[0.7rem]' : 'gap-3 rounded-2xl px-4 py-3 text-sm'} font-bold transition ${
          isActive
            ? 'bg-[linear-gradient(135deg,var(--accent),var(--accent-2))] text-white shadow-lg'
            : 'text-[var(--muted)] hover:bg-[var(--panel-soft)] hover:text-[var(--text)]'
        }`
      }
    >
      <item.icon size={mobile ? 14 : 18} />
      {item.label}
    </NavLink>
  )
}

export default App
