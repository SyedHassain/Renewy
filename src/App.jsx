import { useEffect, useState } from 'react'
import { NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { Bell, LayoutDashboard, ReceiptText, Tags, Settings, Moon, Sun } from 'lucide-react'
import Dashboard from './pages/Dashboard'
import Subscriptions from './pages/Subscriptions'
import Categories from './pages/Categories'
import SettingsPage from './pages/Settings'
import * as storage from './services/storageService'
import { scheduleSubscriptionNotifications } from './services/notificationService'

const nav = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/subscriptions', label: 'Subscriptions', icon: ReceiptText },
  { to: '/categories', label: 'Categories', icon: Tags },
  { to: '/settings', label: 'Settings', icon: Settings },
]

export default function App() {
  const [categories, setCategories] = useState([])
  const [options, setOptions] = useState([])
  const [subscriptions, setSubscriptions] = useState([])
  const [settings, setSettings] = useState(storage.getSettings())
  const location = useLocation()

  useEffect(() => {
    storage.initializeStorage()
    setSettings(storage.getSettings())
    Promise.all([storage.getCategories(), storage.getOptions(), storage.getSubscriptions()])
      .then(([cats, opts, subs]) => {
        setCategories(cats); setOptions(opts); setSubscriptions(subs)
      })
  }, [])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.theme === 'dark')
  }, [settings.theme])

  useEffect(() => {
    if (subscriptions.length) scheduleSubscriptionNotifications(subscriptions, settings.eveningAlarmTime)
  }, [subscriptions, settings.eveningAlarmTime])

  const refresh = async () => {
    const [cats, opts, subs] = await Promise.all([
      storage.getCategories(), storage.getOptions(), storage.getSubscriptions(),
    ])
    setCategories(cats); setOptions(opts); setSubscriptions(subs)
  }

  const updateSettings = (next) => {
    setSettings(next)
    storage.saveSettings(next)
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <aside className="fixed left-0 top-0 hidden h-screen w-64 border-r border-slate-200 bg-white p-5 md:flex md:flex-col dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-8 flex items-center gap-3 px-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white"><Bell size={20} /></div>
          <div><h1 className="text-lg font-bold">Renewy</h1><p className="text-xs text-slate-500">Renewal tracker</p></div>
        </div>
        <nav className="space-y-1">
          {nav.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold ${isActive ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300' : 'text-slate-500 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800'}`
            }>
              <Icon size={19} />{label}
            </NavLink>
          ))}
        </nav>
        <button className="btn-secondary mt-auto" onClick={() => updateSettings({ ...settings, theme: settings.theme === 'dark' ? 'light' : 'dark' })}>
          {settings.theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />} Toggle theme
        </button>
      </aside>

      <main className="md:ml-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur md:px-8 dark:border-slate-800 dark:bg-slate-950/90">
          <h2 className="font-bold">{nav.find(x => x.to === location.pathname)?.label || 'Renewy'}</h2>
          <button className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 md:hidden dark:hover:bg-slate-800"
            onClick={() => updateSettings({ ...settings, theme: settings.theme === 'dark' ? 'light' : 'dark' })}>
            {settings.theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
          </button>
        </header>
        <div className="mx-auto max-w-7xl p-4 md:p-8">
          <Routes>
            <Route path="/" element={<Dashboard subscriptions={subscriptions} categories={categories} refresh={refresh} />} />
            <Route path="/subscriptions" element={<Subscriptions subscriptions={subscriptions} categories={categories} options={options} refresh={refresh} />} />
            <Route path="/categories" element={<Categories categories={categories} options={options} refresh={refresh} />} />
            <Route path="/settings" element={<SettingsPage settings={settings} updateSettings={updateSettings} refresh={refresh} />} />
          </Routes>
        </div>
      </main>

      <nav className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-4 border-t border-slate-200 bg-white px-2 pb-[env(safe-area-inset-bottom)] md:hidden dark:border-slate-800 dark:bg-slate-900">
        {nav.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) =>
            `flex flex-col items-center gap-1 py-2.5 text-[10px] font-semibold ${isActive ? 'text-indigo-600' : 'text-slate-500'}`
          }>
            <Icon size={20} /><span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
