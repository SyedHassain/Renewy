import { supabase, isSupabaseConfigured } from './supabaseClient'

const KEYS = { categories: 'renewy.categories', options: 'renewy.options', subscriptions: 'renewy.subscriptions', settings: 'renewy.settings' }

const defaultCategories = [
  { id: 'cat-hosting', name: 'Domains & Hosting', icon: 'globe', color: '#0EA5E9', is_default: true },
  { id: 'cat-ott', name: 'OTT & Entertainment', icon: 'tv', color: '#EC4899', is_default: true },
  { id: 'cat-apps', name: 'Mobile Apps & Software', icon: 'smartphone', color: '#8B5CF6', is_default: true },
  { id: 'cat-ai', name: 'AI & Productivity Tools', icon: 'sparkles', color: '#F59E0B', is_default: true },
  { id: 'cat-emi', name: 'Loan EMIs & Standing Instructions', icon: 'landmark', color: '#EF4444', is_default: true },
  { id: 'cat-free', name: 'Free / Complimentary Subscriptions', icon: 'gift', color: '#10B981', is_default: true },
]

const defaultOptions = [
  { id: 'opt-netflix', category_id: 'cat-ott', name: 'Netflix', is_default: true },
  { id: 'opt-youtube', category_id: 'cat-ott', name: 'YouTube Premium', is_default: true },
  { id: 'opt-godaddy', category_id: 'cat-hosting', name: 'GoDaddy', is_default: true },
  { id: 'opt-chatgpt', category_id: 'cat-ai', name: 'ChatGPT', is_default: true },
]

function localGet(key, fallback) {
  try {
    const value = localStorage.getItem(key)
    return value ? JSON.parse(value) : fallback
  } catch {
    return fallback
  }
}

function localSet(key, value) {
  localStorage.setItem(key, JSON.stringify(value))
  return value
}

export function initializeStorage() {
  if (!localStorage.getItem(KEYS.categories)) localSet(KEYS.categories, defaultCategories)
  if (!localStorage.getItem(KEYS.options)) localSet(KEYS.options, defaultOptions)
  if (!localStorage.getItem(KEYS.subscriptions)) {
    const today = new Date()
    const inDays = (days) => {
      const d = new Date(today)
      d.setDate(d.getDate() + days)
      d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
      return d.toISOString().slice(0, 10)
    }
    localSet(KEYS.subscriptions, [
      { id: 'sub-netflix', title: 'Netflix 4K', category_id: 'cat-ott', sub_option_id: 'opt-netflix', provider_name: 'Netflix', plan_type: 'Paid', renewal_mode: 'Auto-Debit', billing_cycle: 'Monthly', custom_cycle_days: 30, amount: 649, currency: 'INR', payment_source: 'HDFC Credit Card', start_date: inDays(-30), next_due_date: inDays(2), status: 'Active', remind_days_before: 2, enable_evening_alarm: true, evening_alarm_time: '20:00', notes: 'Family account' },
      { id: 'sub-chatgpt', title: 'ChatGPT Plus', category_id: 'cat-ai', sub_option_id: 'opt-chatgpt', provider_name: 'OpenAI', plan_type: 'Paid', renewal_mode: 'Manual Renewal', billing_cycle: 'Monthly', custom_cycle_days: 30, amount: 20, currency: 'USD', payment_source: 'ICICI UPI', start_date: inDays(-30), next_due_date: inDays(18), status: 'Active', remind_days_before: 1, enable_evening_alarm: true, evening_alarm_time: '20:00', notes: '' },
      { id: 'sub-domain', title: 'example.com Domain', category_id: 'cat-hosting', sub_option_id: 'opt-godaddy', provider_name: 'GoDaddy', plan_type: 'Paid', renewal_mode: 'Manual Renewal', billing_cycle: 'Yearly', custom_cycle_days: 365, amount: 1200, currency: 'INR', payment_source: 'SBI Debit Card', start_date: inDays(-330), next_due_date: inDays(1), status: 'Active', remind_days_before: 2, enable_evening_alarm: true, evening_alarm_time: '20:00', notes: 'Renew before registrar hold period' },
    ])
  }
  if (!localStorage.getItem(KEYS.settings)) localSet(KEYS.settings, { eveningAlarmTime: '20:00', currency: 'INR', theme: 'light' })
}

async function supabaseEnabled() {
  if (!isSupabaseConfigured || !supabase) return false
  const { data } = await supabase.auth.getSession()
  return Boolean(data.session)
}

export async function getCategories() {
  if (await supabaseEnabled()) {
    const { data, error } = await supabase.from('categories').select('*').order('name')
    if (error) throw error
    return data
  }
  return localGet(KEYS.categories, defaultCategories)
}

export async function saveCategory(category) {
  if (await supabaseEnabled()) {
    const payload = { ...category, user_id: (await supabase.auth.getUser()).data.user?.id }
    const id = payload.id
    delete payload.id
    const query = id
      ? supabase.from('categories').update(payload).eq('id', id).select().single()
      : supabase.from('categories').insert(payload).select().single()
    const { data, error } = await query
    if (error) throw error
    return data
  }
  const items = localGet(KEYS.categories, [])
  const saved = { ...category, id: category.id || crypto.randomUUID(), is_default: false }
  localSet(KEYS.categories, category.id ? items.map(x => x.id === category.id ? saved : x) : [...items, saved])
  return saved
}

export async function deleteCategory(id) {
  if (await supabaseEnabled()) {
    const { error } = await supabase.from('categories').delete().eq('id', id)
    if (error) throw error
  } else {
    localSet(KEYS.categories, localGet(KEYS.categories, []).filter(x => x.id !== id))
  }
}

export async function getOptions(categoryId) {
  if (await supabaseEnabled()) {
    let query = supabase.from('sub_options').select('*')
    if (categoryId) query = query.eq('category_id', categoryId)
    const { data, error } = await query.order('name')
    if (error) throw error
    return data
  }
  const items = localGet(KEYS.options, [])
  return categoryId ? items.filter(x => x.category_id === categoryId) : items
}

export async function saveOption(option) {
  if (await supabaseEnabled()) {
    const { data: user } = await supabase.auth.getUser()
    const payload = { ...option, user_id: user.user?.id }
    const id = payload.id
    delete payload.id
    const query = id
      ? supabase.from('sub_options').update(payload).eq('id', id).select().single()
      : supabase.from('sub_options').insert(payload).select().single()
    const { data, error } = await query
    if (error) throw error
    return data
  }
  const items = localGet(KEYS.options, [])
  const saved = { ...option, id: option.id || crypto.randomUUID(), is_default: false }
  localSet(KEYS.options, option.id ? items.map(x => x.id === option.id ? saved : x) : [...items, saved])
  return saved
}

export async function deleteOption(id) {
  if (await supabaseEnabled()) {
    const { error } = await supabase.from('sub_options').delete().eq('id', id)
    if (error) throw error
  } else {
    localSet(KEYS.options, localGet(KEYS.options, []).filter(x => x.id !== id))
  }
}

export async function getSubscriptions() {
  if (await supabaseEnabled()) {
    const { data, error } = await supabase.from('subscriptions').select('*').order('next_due_date')
    if (error) throw error
    return data
  }
  return localGet(KEYS.subscriptions, [])
}

export async function saveSubscription(subscription) {
  if (await supabaseEnabled()) {
    const { data: user } = await supabase.auth.getUser()
    const payload = { ...subscription, user_id: user.user?.id }
    const id = payload.id
    delete payload.id
    const query = id
      ? supabase.from('subscriptions').update(payload).eq('id', id).select().single()
      : supabase.from('subscriptions').insert(payload).select().single()
    const { data, error } = await query
    if (error) throw error
    return data
  }
  const items = localGet(KEYS.subscriptions, [])
  const saved = { ...subscription, id: subscription.id || crypto.randomUUID(), updated_at: new Date().toISOString() }
  localSet(KEYS.subscriptions, subscription.id ? items.map(x => x.id === subscription.id ? saved : x) : [...items, saved])
  return saved
}

export async function deleteSubscription(id) {
  if (await supabaseEnabled()) {
    const { error } = await supabase.from('subscriptions').delete().eq('id', id)
    if (error) throw error
  } else {
    localSet(KEYS.subscriptions, localGet(KEYS.subscriptions, []).filter(x => x.id !== id))
  }
}

export function getSettings() { return localGet(KEYS.settings, { eveningAlarmTime: '20:00', currency: 'INR', theme: 'light' }) }
export function saveSettings(settings) { localSet(KEYS.settings, settings) }

export function exportBackup() {
  const data = {
    categories: localGet(KEYS.categories, []),
    options: localGet(KEYS.options, []),
    subscriptions: localGet(KEYS.subscriptions, []),
    settings: getSettings(),
  }
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `renewy-backup-${new Date().toISOString().slice(0, 10)}.json`
  link.click()
  URL.revokeObjectURL(url)
}

export function importBackup(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result))
        if (!Array.isArray(data.categories) || !Array.isArray(data.subscriptions)) throw new Error('Invalid Renewy backup')
        localSet(KEYS.categories, data.categories)
        localSet(KEYS.options, data.options || [])
        localSet(KEYS.subscriptions, data.subscriptions)
        if (data.settings) saveSettings(data.settings)
        resolve(data)
      } catch (error) { reject(error) }
    }
    reader.onerror = () => reject(reader.error)
    reader.readAsText(file)
  })
}
