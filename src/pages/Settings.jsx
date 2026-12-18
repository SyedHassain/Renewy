import { useRef, useState } from 'react'
import { Bell, Database, Download, Upload, CheckCircle2 } from 'lucide-react'
import { isSupabaseConfigured } from '../services/supabaseClient'
import { exportBackup, importBackup } from '../services/storageService'
import { requestNotificationPermission } from '../services/notificationService'

export default function SettingsPage({ settings, updateSettings, refresh }) {
  const fileRef = useRef()
  const [notice, setNotice] = useState('')

  const enableNotifications = async () => {
    const granted = await requestNotificationPermission()
    setNotice(granted ? 'Notifications enabled.' : 'Notification permission was not granted.')
  }
  const restore = async (event) => {
    try {
      await importBackup(event.target.files[0])
      await refresh()
      setNotice('Backup restored successfully.')
    } catch (error) { setNotice(error.message) }
    event.target.value = ''
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {notice && <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700"><CheckCircle2 size={17}/>{notice}</div>}
      <section className="card p-5">
        <div className="mb-4 flex items-center gap-3"><div className="rounded-xl bg-indigo-50 p-2 text-indigo-600"><Bell size={19}/></div><div><h2 className="font-bold">Notifications</h2><p className="text-xs text-slate-500">Configure reminders and alerts</p></div></div>
        <div className="grid gap-4 sm:grid-cols-2"><div><label className="label">Default evening alarm</label><input type="time" className="input" value={settings.eveningAlarmTime} onChange={e => updateSettings({...settings, eveningAlarmTime:e.target.value})}/></div><div className="flex items-end"><button className="btn-primary w-full" onClick={enableNotifications}>Enable notifications</button></div></div>
      </section>
      <section className="card p-5">
        <div className="mb-4 flex items-center gap-3"><div className="rounded-xl bg-sky-50 p-2 text-sky-600"><Database size={19}/></div><div><h2 className="font-bold">Data & backup</h2><p className="text-xs text-slate-500">JSON portable backup</p></div></div>
        <div className="mb-4 rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-950"><span className="font-semibold">Storage:</span> {isSupabaseConfigured ? 'Supabase configured (local fallback active until signed in)' : 'Browser localStorage'} </div>
        <div className="flex flex-wrap gap-3"><button className="btn-secondary" onClick={exportBackup}><Download size={17}/>Export JSON</button><button className="btn-secondary" onClick={() => fileRef.current.click()}><Upload size={17}/>Import JSON</button><input ref={fileRef} type="file" accept=".json,application/json" className="hidden" onChange={restore}/></div>
      </section>
      <section className="card p-5">
        <h2 className="font-bold">Display</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2"><div><label className="label">Preferred currency</label><select className="input" value={settings.currency} onChange={e => updateSettings({...settings,currency:e.target.value})}><option>INR</option><option>USD</option></select></div><div><label className="label">Theme</label><select className="input" value={settings.theme} onChange={e => updateSettings({...settings,theme:e.target.value})}><option value="light">Light</option><option value="dark">Dark</option></select></div></div>
      </section>
    </div>
  )
}
