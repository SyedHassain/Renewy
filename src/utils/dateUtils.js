export function toISODate(date = new Date()) {
  const d = new Date(date)
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 10)
}

export function parseDate(value) {
  if (!value) return null
  const date = new Date(`${value}T12:00:00`)
  return Number.isNaN(date.getTime()) ? null : date
}

export function addDays(date, days) {
  const result = typeof date === 'string' ? parseDate(date) : new Date(date)
  result.setDate(result.getDate() + Number(days || 0))
  return result
}

export function addBillingCycle(date, subscription) {
  const result = typeof date === 'string' ? parseDate(date) : new Date(date)
  switch (subscription.billing_cycle) {
    case 'Monthly': result.setMonth(result.getMonth() + 1); break
    case 'Quarterly': result.setMonth(result.getMonth() + 3); break
    case 'Half-Yearly': result.setMonth(result.getMonth() + 6); break
    case 'Yearly': result.setFullYear(result.getFullYear() + 1); break
    case 'Custom': result.setDate(result.getDate() + Number(subscription.custom_cycle_days || 30)); break
    default: return null
  }
  return result
}

export function daysUntil(value) {
  const target = parseDate(value)
  if (!target) return null
  const today = parseDate(toISODate())
  return Math.ceil((target - today) / 86400000)
}

export function formatCurrency(amount, currency = 'INR') {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency', currency, maximumFractionDigits: 0,
  }).format(Number(amount || 0))
}
