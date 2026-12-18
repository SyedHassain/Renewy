import { daysUntil, parseDate } from '../utils/dateUtils'

export async function requestNotificationPermission() {
  if (typeof window !== 'undefined' && window.Capacitor?.isNativePlatform) {
    try {
      const { LocalNotifications } = await import('@capacitor/local-notifications')
      const result = await LocalNotifications.requestPermissions()
      return result.display === 'granted'
    } catch {
      return false
    }
  }
  if (!('Notification' in window)) return false
  if (Notification.permission === 'granted') return true
  if (Notification.permission === 'denied') return false
  return (await Notification.requestPermission()) === 'granted'
}

export async function scheduleSubscriptionNotifications(subscriptions, eveningTime = '20:00') {
  let isNative = false
  try {
    const capacitor = await import('@capacitor/core')
    isNative = capacitor.Capacitor?.isNativePlatform?.() || false
  } catch { isNative = false }

  if (isNative) {
    try {
      const { LocalNotifications } = await import('@capacitor/local-notifications')
      await LocalNotifications.cancel({ notifications: subscriptions.map((s, i) => ({ id: 100000 + i * 10 })) })
      const notifications = []
      subscriptions.filter(s => s.status === 'Active').forEach((subscription, i) => {
        const due = parseDate(subscription.next_due_date)
        if (!due) return
        const days = daysUntil(subscription.next_due_date)
        if (days < 0) return
        const morning = new Date(due)
        morning.setDate(morning.getDate() - Math.min(subscription.remind_days_before || 2, 2))
        morning.setHours(9, 0, 0, 0)
        if (morning.getTime() > Date.now()) {
          notifications.push({
            id: 100000 + i * 10,
            title: `Renewal reminder: ${subscription.title}`,
            body: `Due in ${subscription.remind_days_before || 2} day(s)`,
            schedule: { at: morning },
          })
        }
        if (subscription.enable_evening_alarm !== false) {
          const evening = new Date(due)
          evening.setDate(evening.getDate() - 1)
          const [hour, minute] = (subscription.evening_alarm_time || eveningTime).split(':').map(Number)
          evening.setHours(hour ?? 20, minute ?? 0, 0, 0)
          if (evening.getTime() > Date.now()) {
            notifications.push({
              id: 100001 + i * 10,
              title: `Due tomorrow: ${subscription.title}`,
              body: `${subscription.currency === 'USD' ? '$' : '₹'}${subscription.amount} is due tomorrow`,
              schedule: { at: evening },
            })
          }
        }
      })
      if (notifications.length) await LocalNotifications.schedule({ notifications })
      return
    } catch (error) {
      console.warn('Native notifications unavailable:', error)
    }
  }

  if ('Notification' in window && Notification.permission === 'granted') {
    subscriptions.filter(s => s.status === 'Active').forEach(subscription => {
      const days = daysUntil(subscription.next_due_date)
      if (days === 1) {
        new Notification(`Due tomorrow: ${subscription.title}`, {
          body: 'Open Renewy to mark it paid or renewed.',
        })
      } else if (days === 2) {
        new Notification(`Renewal in 2 days: ${subscription.title}`, {
          body: `Amount: ${subscription.currency === 'USD' ? '$' : '₹'}${subscription.amount}`,
        })
      }
    })
  }
}
