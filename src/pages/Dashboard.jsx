import { AlertTriangle, CalendarClock, IndianRupee, TrendingUp } from 'lucide-react'
import { daysUntil, formatCurrency } from '../utils/dateUtils'
import * as storage from '../services/storageService'
import { addBillingCycle, toISODate } from '../utils/dateUtils'

export default function Dashboard({ subscriptions, categories, refresh }) {
  const active = subscriptions.filter(s => s.status === 'Active')
  const upcoming = active.filter(s => {
    const days = daysUntil(s.next_due_date)
    return days >= 0 && days <= 7
  }).sort((a, b) => a.next_due_date.localeCompare(b.next_due_date))
  const dueTomorrow = active.filter(s => daysUntil(s.next_due_date) === 1)
  const monthly = active.reduce((sum, s) => {
    if (s.currency === 'USD') return sum + Number(s.amount) * 83
    return sum + (s.billing_cycle === 'Monthly' ? Number(s.amount) : s.billing_cycle === 'Yearly' ? Number(s.amount) / 12 : s.billing_cycle === 'Quarterly' ? Number(s.amount) / 3 : s.billing_cycle === 'Half-Yearly' ? Number(s.amount) / 6 : 0)
  }, 0)
  const yearly = monthly * 12
  const cards = [
    { label: 'Monthly spend', value: formatCurrency(monthly, 'INR'), icon: IndianRupee, color: 'bg-indigo-50 text-indigo-600' },
    { label: 'Yearly spend', value: formatCurrency(yearly, 'INR'), icon: TrendingUp, color: 'bg-emerald-50 text-emerald-600' },
    { label: 'Upcoming 7 days', value: upcoming.length, icon: CalendarClock, color: 'bg-sky-50 text-sky-600' },
    { label: 'Due tomorrow', value: dueTomorrow.length, icon: AlertTriangle, color: 'bg-rose-50 text-rose-600' },
  ]

  const markPaid = async (subscription) => {
    const next = addBillingCycle(subscription.next_due_date, subscription)
    await storage.saveSubscription({
      ...subscription,
      next_due_date: next ? toISODate(next) : subscription.next_due_date,
      status: next ? 'Active' : 'Expired',
    })
    await refresh()
  }

  return (
    <div className="space-y-6">
      {dueTomorrow.length > 0 && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 shrink-0" size={20} />
          <div><p className="font-bold">{dueTomorrow.length} renewal{dueTomorrow.length > 1 ? 's' : ''} due tomorrow</p><p className="text-sm opacity-80">{dueTomorrow.map(s => s.title).join(', ')}</p></div>
        </div>
      )}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="card p-4 md:p-5">
            <div className={`mb-3 flex h-9 w-9 items-center justify-center rounded-xl ${color}`}><Icon size={18} /></div>
            <p className="text-xs font-medium text-slate-500">{label}</p><p className="mt-1 text-xl font-bold md:text-2xl">{value}</p>
          </div>
        ))}
      </div>
      <section className="card overflow-hidden">
        <div className="border-b border-slate-100 px-4 py-4 dark:border-slate-800"><h3 className="font-bold">Upcoming renewals</h3></div>
        {upcoming.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No renewals in the next 7 days.</div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {upcoming.map(subscription => {
              const category = categories.find(c => c.id === subscription.category_id)
              const days = daysUntil(subscription.next_due_date)
              return (
                <div key={subscription.id} className="flex items-center gap-3 px-4 py-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white" style={{ background: category?.color || '#6366F1' }}>{subscription.title.charAt(0).toUpperCase()}</div>
                  <div className="min-w-0 flex-1"><p className="truncate font-semibold">{subscription.title}</p><p className="text-xs text-slate-500">{category?.name || 'Uncategorized'} · {days === 0 ? 'Due today' : days === 1 ? 'Due tomorrow' : `In ${days} days`}</p></div>
                  <div className="text-right"><p className="font-bold">{formatCurrency(subscription.amount, subscription.currency)}</p><button className="mt-1 text-xs font-bold text-indigo-600" onClick={() => markPaid(subscription)}>Mark paid</button></div>
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
