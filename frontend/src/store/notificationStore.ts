import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

export interface AppNotification {
  id: string
  title: string
  message: string
  tone: 'info' | 'success' | 'warning'
  link?: string
  read: boolean
  createdAt: string
}

const STORAGE_KEY = 'kossan_cmms_notifications_v1'

function makeSeedNotifications(): AppNotification[] {
  return [
    {
      id: 'notif-1',
      title: 'Asset Operation Pending Approval',
      message: 'AOP-2026-0001 (Transfer) for AST-OVN-001 requires your review.',
      tone: 'warning',
      link: '/assets/operations',
      read: false,
      createdAt: '2026-12-10T06:00:00.000Z',
    },
    {
      id: 'notif-2',
      title: 'Statutory Certificate Expiring Soon',
      message: 'DOSH Pressure Vessel Certificate for AST-UTL-002 expires in 14 days.',
      tone: 'warning',
      link: '/assets/ast-utl-002',
      read: false,
      createdAt: '2026-12-10T05:30:00.000Z',
    },
  ]
}

function hydrate(): AppNotification[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return makeSeedNotifications()
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as AppNotification[]) : makeSeedNotifications()
  } catch {
    return makeSeedNotifications()
  }
}

interface NotificationContextValue {
  notifications: AppNotification[]
  unreadCount: number
  pushNotification: (input: Omit<AppNotification, 'id' | 'read' | 'createdAt'>) => void
  markRead: (id: string) => void
  markAllRead: () => void
}

const NotificationContext = createContext<NotificationContextValue | null>(null)

export function NotificationProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState<AppNotification[]>(hydrate)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(notifications))
    } catch {
      // ignore
    }
  }, [notifications])

  const pushNotification = useCallback(
    (input: Omit<AppNotification, 'id' | 'read' | 'createdAt'>) => {
      const item: AppNotification = {
        ...input,
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        read: false,
        createdAt: new Date().toISOString(),
      }
      setNotifications((prev) => [item, ...prev].slice(0, 50))
    },
    [],
  )

  const markRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)))
  }, [])

  const markAllRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
  }, [])

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications],
  )

  const value = useMemo(
    () => ({ notifications, unreadCount, pushNotification, markRead, markAllRead }),
    [notifications, unreadCount, pushNotification, markRead, markAllRead],
  )

  return createElement(NotificationContext.Provider, { value }, children)
}

export function useNotifications() {
  const ctx = useContext(NotificationContext)
  if (!ctx) throw new Error('useNotifications must be used inside NotificationProvider')
  return ctx
}
