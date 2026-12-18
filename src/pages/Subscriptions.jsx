import { useMemo, useState } from 'react'
import { Edit3, Plus, Search, Trash2, Pause, X } from 'lucide-react'
import * as storage from '../services/storageService'
import { addBillingCycle, formatCurrency, toISODate } from '../utils/dateUtils'

const empty = {
  title: '', category_id: '', sub_option_id: '', provider_name: '', plan_type: 'Paid',
  renewal_mode: 'Manual Renewal', billing_cycle: 'Monthly', custom_cycle_days: 30,
  amount: 0, currency: 'INR', payment_source: '', start_date: toISODate(),
  next_due_date: toISODate(), status: 'Active', remind_days_before: 2,
  enable_evening_alarm: true, evening_alarm_time: '20:00', notes: '',
}

export default function Subscriptions({ subscriptions, categories, options, refresh }) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [status, setStatus] = useState('')
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(empty)

  const filtered = useMemo(() => subscriptions.filter(s =>
    (!query || s.title.toLowerCase().includes(query.toLowerCase())) &&
    (!category || s.category_id === category) && (!status || s.status === status)
  ), [subscriptions, query, category, status])

  const openNew = () => { setForm({ ...empty, category_id: categories[0]?.id || '', start_date: toISODate(), next_due_date: toISODate() }); setEditing('new') }
  const openEdit = (item) => { setForm({ ...empty, ...item }); setEditing(item.id) }
  const submit = async (event) => {
    event.preventDefault()
    await storage.saveSubscription(form)
    setEditing(null); await refresh()
  }
  const remove = async (id) => {
    if (!window.confirm('Delete this subscription?')) return
    await storage.deleteSubscription(id); await refresh()
  }
  const markPaid = async (item) => {
    const next = addBillingCycle(item.next_due_date, item)
    await storage.saveSubscription({ ...item, next_due_date: next ? toISODate(next) : item.next_due_date, status: next ? 'Active' : 'Expired' })
    await refresh()
  }
  const setPaused = async (item) => {
    await storage.saveSubscription({ ...item, status: item.status === 'Paused' ? 'Active' : 'Paused' }); await refresh()
  }
  const availableOptions = options.filter(o => o.category_id === form.category_id)

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div><h1 className="text-xl font-bold">Subscriptions</h1><p className="text-sm text-slate-500">{subscriptions.length} records</p></div>
        <button className="btn-primary" onClick={openNew}><Plus size={18} /> <span className="hidden sm:inline">Add subscription</span></button>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="relative sm:col-span-1"><Search className="absolute left-3 top-3 text-slate-400" size={17} /><input className="input pl-9" placeholder="Search..." value={query} onChange={e => setQuery(e.target.value)} /></div>
        <select className="input" value={category} onChange={e => setCategory(e.target.value)}><option value="">All categories</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <select className="input" value={status} onChange={e => setStatus(e.target.value)}><option value="">All statuses</option>{['Active','Paused','Cancelled','Expired'].map(s => <option key={s}>{s}</option>)}</select>
      </div>
      <div className="card overflow-hidden">
        {filtered.length === 0 ? <div className="p-10 text-center text-sm text-slate-500">No subscriptions match these filters.</div> :
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.map(item => {
              const cat = categories.find(c => c.id === item.category_id)
              return (
                <div key={item.id} className="px-4 py-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white" style={{ background: cat?.color || '#6366F1' }}>{item.title.charAt(0).toUpperCase()}</div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2"><p className="font-bold">{item.title}</p><span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${item.status === 'Active' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{item.status}</span></div>
                      <p className="mt-1 text-xs text-slate-500">{cat?.name || 'Uncategorized'} · {item.billing_cycle} · Due {item.next_due_date}</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {item.billing_cycle !== 'One-Time' && item.status === 'Active' && <button className="btn-secondary px-3 py-1.5" onClick={() => markPaid(item)}>Mark paid</button>}
                        <button className="btn-secondary px-3 py-1.5" onClick={() => setPaused(item)}><Pause size={14}/>{item.status === 'Paused' ? 'Resume' : 'Pause'}</button>
                        <button className="btn-secondary px-3 py-1.5" onClick={() => openEdit(item)}><Edit3 size={14}/>Edit</button>
                        <button className="rounded-lg p-2 text-rose-500 hover:bg-rose-50" onClick={() => remove(item.id)}><Trash2 size={16}/></button>
                      </div>
                    </div>
                    <div className="text-right"><p className="font-bold">{formatCurrency(item.amount, item.currency)}</p><p className="mt-1 text-xs text-slate-500">{item.plan_type}</p></div>
                  </div>
                </div>
              )
            })}
          </div>
        }
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 md:items-center md:p-4">
          <form onSubmit={submit} className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-white p-5 shadow-xl md:rounded-2xl dark:bg-slate-900">
            <div className="mb-5 flex items-center justify-between"><h2 className="text-lg font-bold">{editing === 'new' ? 'Add subscription' : 'Edit subscription'}</h2><button type="button" className="p-2" onClick={() => setEditing(null)}><X size={20}/></button></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Name / Title"><input className="input" required value={form.title} onChange={e => setForm({...form,title:e.target.value})}/></Field>
              <Field label="Category"><select className="input" value={form.category_id} onChange={e => setForm({...form,category_id:e.target.value,sub_option_id:''})}>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
              <Field label="Sub-option / Provider"><select className="input" value={form.sub_option_id} onChange={e => setForm({...form,sub_option_id:e.target.value})}><option value="">Custom / not listed</option>{availableOptions.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}</select></Field>
              <Field label="Provider name"><input className="input" value={form.provider_name} onChange={e => setForm({...form,provider_name:e.target.value})}/></Field>
              <Field label="Plan type"><select className="input" value={form.plan_type} onChange={e => setForm({...form,plan_type:e.target.value})}>{['Paid','Free','Complimentary','Trial'].map(x => <option key={x}>{x}</option>)}</select></Field>
              <Field label="Renewal mode"><select className="input" value={form.renewal_mode} onChange={e => setForm({...form,renewal_mode:e.target.value})}>{['Auto-Debit','Standing Instruction (SI)','Manual Renewal'].map(x => <option key={x}>{x}</option>)}</select></Field>
              <Field label="Billing cycle"><select className="input" value={form.billing_cycle} onChange={e => setForm({...form,billing_cycle:e.target.value})}>{['Monthly','Quarterly','Half-Yearly','Yearly','One-Time','Custom'].map(x => <option key={x}>{x}</option>)}</select></Field>
              {form.billing_cycle === 'Custom' && <Field label="Custom cycle (days)"><input type="number" min="1" className="input" value={form.custom_cycle_days} onChange={e => setForm({...form,custom_cycle_days:Number(e.target.value)})}/></Field>}
              <Field label="Amount"><input type="number" min="0" step="0.01" className="input" value={form.amount} onChange={e => setForm({...form,amount:Number(e.target.value)})}/></Field>
              <Field label="Currency"><select className="input" value={form.currency} onChange={e => setForm({...form,currency:e.target.value})}><option>INR</option><option>USD</option></select></Field>
              <Field label="Payment source"><input className="input" value={form.payment_source} onChange={e => setForm({...form,payment_source:e.target.value})}/></Field>
              <Field label="Start date"><input type="date" className="input" value={form.start_date} onChange={e => setForm({...form,start_date:e.target.value})}/></Field>
              <Field label="Next due / end date"><input type="date" required className="input" value={form.next_due_date} onChange={e => setForm({...form,next_due_date:e.target.value})}/></Field>
              <Field label="Status"><select className="input" value={form.status} onChange={e => setForm({...form,status:e.target.value})}>{['Active','Cancelled','Paused','Expired'].map(x => <option key={x}>{x}</option>)}</select></Field>
              <Field label="Early reminder (days)"><input type="number" min="0" max="30" className="input" value={form.remind_days_before} onChange={e => setForm({...form,remind_days_before:Number(e.target.value)})}/></Field>
              <Field label="Evening alarm time"><input type="time" className="input" value={form.evening_alarm_time} onChange={e => setForm({...form,evening_alarm_time:e.target.value})}/></Field>
              <Field label="Due-eve alarm"><label className="flex h-[42px] items-center gap-2 text-sm"><input type="checkbox" checked={form.enable_evening_alarm} onChange={e => setForm({...form,enable_evening_alarm:e.target.checked})}/> Enable alarm</label></Field>
              <div className="sm:col-span-2"><Field label="Notes / credentials hint"><textarea className="input min-h-20" value={form.notes} onChange={e => setForm({...form,notes:e.target.value})}/></Field></div>
            </div>
            <div className="mt-6 flex justify-end gap-3"><button type="button" className="btn-secondary" onClick={() => setEditing(null)}>Cancel</button><button className="btn-primary" type="submit">Save</button></div>
          </form>
        </div>
      )}
    </div>
  )
}

function Field({ label, children }) { return <div><label className="label">{label}</label>{children}</div> }
